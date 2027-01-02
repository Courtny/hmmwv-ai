"use client";
import { useEffect, useSyncExternalStore } from "react";

/**
 * Saving manuals on the phone. scripts/offline.mjs lists the files of each set after a build;
 * this downloads them into Cache Storage, and public/sw.js serves them without signal.
 *
 * One cache per saved set, "hmmwv:<set>:<version>:<build>", holding the set's file list under MARK
 * (finished) or PART (still downloading, or stopped), so what is saved is read from the caches
 * themselves. Scripts, styles and fonts sit in "hmmwv:assets:<build>", kept as long as any set was
 * saved from that build.
 */
export type SetInfo = { version: string; bytes: number; pages: number };
type FileRow = [url: string, bytes: number, hash: string];
type Index = { build: string; assets: FileRow[]; assetBytes: number; sets: Record<string, SetInfo> };
type SetList = SetInfo & { id: string; build: string; files: FileRow[] };

export type Saved = { version: string; bytes: number; done: boolean };
export type Job = { id: string; done: number; total: number };
type State = { ready: boolean; supported: boolean; online: boolean; index: Index | null; saved: Record<string, Saved>; job: Job | null; queue: string[]; error: { id: string; text: string } | null };

const MARK = "/offline/saved", PART = "/offline/part", SAVE = { "x-offline-save": "1" };
const LANES = 6;
export const CORE = "core";

const START: State = { ready: false, supported: true, online: true, index: null, saved: {}, job: null, queue: [], error: null };
let state = START;
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };

class Stopped extends Error {}
let stop: AbortController | null = null;

const nameOf = (l: { id: string; version: string; build: string }) => `hmmwv:${l.id}:${l.version}:${l.build}`;
const listIn = async (c: Cache) => { const r = (await c.match(MARK)) ?? (await c.match(PART)); return r ? ((await r.json()) as SetList) : null; };
const cachesFor = async (id: string) => (await caches.keys()).filter((k) => k.startsWith(`hmmwv:${id}:`));

async function readSaved() {
  const saved: Record<string, Saved> = {};
  for (const name of await caches.keys()) {
    const [app, id, version] = name.split(":");
    if (app !== "hmmwv" || id === "assets") continue;
    const c = await caches.open(name), list = await listIn(c);
    if (!list) continue;
    const done = !!(await c.match(MARK));
    // While an update is half way, the finished older copy is the one that counts.
    if (!saved[id] || done) saved[id] = { version, bytes: list.bytes, done };
  }
  set({ saved });
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { headers: SAVE, cache: "no-cache" });
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return r.json();
}

/** Figures in WebP are small already; pages, drawings and scripts shrink to a sixth when packed. */
const packs = (url: string) => "CompressionStream" in window && "DecompressionStream" in window && /(\/|\.(svg|js|css))$/.test(url);

async function download(c: Cache, [url, bytes]: FileRow, signal: AbortSignal) {
  for (let go = 1; ; go++) {
    try {
      const r = await fetch(url, { headers: SAVE, cache: "no-cache", signal });
      const type = r.headers.get("content-type") ?? "application/octet-stream";
      // A sign-in page from public Wi-Fi also answers 200.
      if (!r.ok || r.redirected || (!url.endsWith("/") && type.startsWith("text/html"))) throw new Error(`${url} ${r.status}`);
      const body = await r.blob();
      if (/\.webp$/.test(url) && body.size !== bytes) throw new Error(`${url} changed`);
      const pack = packs(url);
      const out = pack ? await new Response(body.stream().pipeThrough(new CompressionStream("gzip"))).blob() : body;
      await c.put(url, new Response(out, { headers: { "content-type": type, ...(pack && { "x-packed": "1" }) } }));
      return;
    } catch (e) {
      if (signal.aborted) throw new Stopped();
      if ((e as Error).name === "QuotaExceededError" || go === 3) throw e;
      await new Promise((ok) => setTimeout(ok, 800 * go));
    }
  }
}

/** Download what is missing from `c`, a few at a time. */
async function fill(c: Cache, files: FileRow[], signal: AbortSignal, tick: (bytes: number) => void) {
  const have = new Set((await c.keys()).map((r) => decodeURI(new URL(r.url).pathname)));
  const left = files.filter((f) => { if (!have.has(f[0])) return true; tick(f[1]); return false; });
  const lane = async () => { for (let f = left.shift(); f; f = left.shift()) { await download(c, f, signal); tick(f[1]); } };
  // Wait for every lane, so nothing is still writing when a stopped download is tidied up.
  const ends = await Promise.allSettled(Array.from({ length: LANES }, lane));
  const bad = ends.find((r) => r.status === "rejected"); if (bad) throw bad.reason;
}

/** Drop shared files no saved set was built with. */
async function prune() {
  const names = await caches.keys(), builds = new Set(names.filter((n) => !n.startsWith("hmmwv:assets:")).map((n) => n.split(":")[3]));
  await Promise.all(names.filter((n) => n.startsWith("hmmwv:assets:") && !builds.has(n.split(":")[2])).map((n) => caches.delete(n)));
}

async function saveSet(id: string, build: string, signal: AbortSignal, tick: (bytes: number) => void) {
  const list = await getJson<SetList>(`/offline/${id}.json`);
  if (list.build !== build) throw new Error("the site changed during the download");
  const name = nameOf(list), c = await caches.open(name);
  if (await c.match(MARK)) return;
  await c.put(PART, Response.json(list));
  // Figures that did not change move over from the older copy instead of downloading again.
  const want = new Map(list.files.map((f) => [f[0], f[2]]));
  for (const other of (await cachesFor(id)).filter((n) => n !== name)) {
    const o = await caches.open(other), had = await listIn(o);
    for (const [url, , hash] of had?.files ?? []) {
      if (url.endsWith("/") || want.get(url) !== hash) continue;
      const r = await o.match(url); if (!r) continue;
      await c.put(url, r); await o.delete(url);
    }
  }
  await fill(c, list.files, signal, tick);
  await c.put(MARK, Response.json(list)); await c.delete(PART);
  for (const other of (await cachesFor(id)).filter((n) => n !== name)) await caches.delete(other);
}

const freshIndex = async () => { const index = await getJson<Index>("/offline/index.json"); set({ index }); return index; };

async function run(id: string) {
  stop = new AbortController();
  const { signal } = stop;
  set({ job: { id, done: 0, total: 1 }, error: null });
  let lock: { release: () => Promise<void> } | undefined;
  try {
    const index = await freshIndex();
    const need = id === CORE ? [CORE] : [CORE, id];
    const todo: string[] = [];
    for (const s of need) if (!(state.saved[s]?.done && state.saved[s].version === index.sets[s].version)) todo.push(s);
    let total = todo.reduce((n, s) => n + index.sets[s].bytes, 0);
    const assets = await caches.open(`hmmwv:assets:${index.build}`);
    total += index.assetBytes;
    const room = await navigator.storage?.estimate?.().catch(() => undefined);
    const kept = (await cachesFor(id)).length > 0;
    if (!kept && room?.quota && room.quota - (room.usage ?? 0) < total * 1.1)
      throw Object.assign(new Error("full"), { name: "QuotaExceededError" });
    await navigator.serviceWorker.register("/sw.js");
    await navigator.storage?.persist?.().catch(() => false);
    lock = await (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<typeof lock> } }).wakeLock?.request("screen").catch(() => undefined);
    let done = 0, shown = 0;
    const tick = (n: number) => { done += n; if (Date.now() - shown > 200) { shown = Date.now(); set({ job: { id, done: Math.min(done, total), total } }); } };
    // Any set cache must exist before prune() looks, so shared files go in first and are pruned last.
    await fill(assets, index.assets, signal, tick);
    for (const s of todo) await saveSet(s, index.build, signal, tick);
    await prune();
  } catch (e) {
    if (!(e instanceof Stopped)) {
      const full = (e as Error).name === "QuotaExceededError";
      // Half a manual is no use on a full phone. Keep an older finished copy if there is one.
      if (full) for (const n of await cachesFor(id)) { const c = await caches.open(n); if (!(await c.match(MARK))) await caches.delete(n); }
      set({ error: { id, text: full ? "Not enough space on this device. Remove another manual or free up storage, then try again." : navigator.onLine ? "The download stopped. Try again and it picks up where it left off." : "Signal lost. Try again when you have signal and it picks up where it left off." } });
    }
  }
  await lock?.release().catch(() => {});
  stop = null;
  await readSaved();
  set({ job: null });
}

let busy = false;
/** Save or update a set, after any already waiting. */
export async function save(id: string) {
  if (state.job?.id === id || state.queue.includes(id)) return;
  set({ queue: [...state.queue, id], error: null });
  if (busy) return;
  busy = true;
  // Two tabs take turns.
  const work = async () => { while (state.queue.length) { const [next, ...queue] = state.queue; set({ queue }); await readSaved(); await run(next); } };
  try { await (navigator.locks ? navigator.locks.request("hmmwv-offline", work) : work()); } finally { busy = false; }
}
export const pause = (id: string) => (state.job?.id === id ? stop?.abort() : set({ queue: state.queue.filter((q) => q !== id) }));

export async function remove(id: string) {
  for (const n of await cachesFor(id)) await caches.delete(n);
  // The search index and shared files are only there for the manuals.
  const left = (await caches.keys()).filter((n) => n.startsWith("hmmwv:") && !/^hmmwv:(core|assets):/.test(n));
  if (!left.length) for (const n of await caches.keys()) if (n.startsWith("hmmwv:")) await caches.delete(n);
  await prune();
  set({ error: null });
  await readSaved();
}

/** Search results saved on this device, by Pagefind's result id. */
export async function savedResults() {
  const ids = new Set<string>();
  for (const n of await caches.keys()) {
    if (!n.startsWith("hmmwv:") || n.startsWith("hmmwv:assets:")) continue;
    const c = await caches.open(n), list = await listIn(c);
    // A half-finished download counts only for what has arrived, so ask the cache, not the list.
    const have = list && (await c.match(MARK)) ? list.files.map((f) => f[0]) : (await c.keys()).map((r) => new URL(r.url).pathname);
    for (const u of have) { const m = /\/pagefind\/fragment\/(.+)\.pf_fragment$/.exec(u); if (m) ids.add(m[1]); }
  }
  return ids;
}

let begun = false;
function begin() {
  if (begun) return;
  begun = true;
  const supported = "caches" in window && "serviceWorker" in navigator;
  const net = () => set({ online: navigator.onLine });
  window.addEventListener("online", () => { net(); void freshIndex().catch(() => {}); });
  window.addEventListener("offline", net);
  set({ supported, online: navigator.onLine });
  if (!supported) { set({ ready: true }); return; }
  void Promise.allSettled([readSaved(), freshIndex()]).then(() => set({ ready: true }));
}

export function useOffline() {
  useEffect(begin, []);
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => state, () => START);
}

export const megabytes = (n: number) => (n < 950_000 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${n < 9_950_000 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)} MB`);
