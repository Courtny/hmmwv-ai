import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { files, type Row, type Summary } from "./summary.ts";
import type { Service } from "./agent.ts";

/**
 * Live presence and the visit log. Upstash Redis when both env vars are set (production);
 * otherwise a process-local map that also writes visits/ (local development only).
 */

export type Visitor = {
  id: string; city: string | null; country: string | null; countryCode: string | null; os: string; browser: string;
  service: Service | null; path: string; referrer: string | null; visits: number; activity: string; activityAt: number; seenAt: number;
};

export type Store = {
  kind: "redis" | "memory";
  /** Increment a per-minute counter and return the new count. */
  count(key: string): Promise<number>;
  /** The visitor's last sighting (kept 10 days), for repeat visits and the log. */
  last(id: string): Promise<Visitor | null>;
  save(v: Visitor): Promise<void>;
  /** Visitors seen in the last minute, most recent first. */
  list(now: number): Promise<Visitor[]>;
  append(row: Row): Promise<void>;
  rows(since: number, now?: number): Promise<Row[]>;
};

export const LIVE_MS = 60000;
const DAY = 86400000;
const KEEP_S = 10 * 86400;

const dayKey = (t: number) => `visits:${new Date(t).toISOString().slice(0, 10)}`;

/** The visits/ folder at the repository root (gitignored). */
export const visitsDir = () => process.env.VISITS_DIR || path.join(process.cwd(), "visits");

export async function writeVisitFiles(rows: Row[], now = Date.now()): Promise<{ dir: string; summary: Summary }> {
  const out = files(rows, now);
  const dir = visitsDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "visits.json"), out.json);
  await writeFile(path.join(dir, "visit-summary.md"), out.md);
  return { dir, summary: out.summary };
}

const parse = <T,>(s: unknown): T | null => { try { return typeof s === "string" ? JSON.parse(s) as T : null; } catch { return null; } };

function redisStore(url: string, token: string): Store {
  const call = async (commands: string[][]): Promise<unknown[]> => {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Redis ${res.status}`);
    return ((await res.json()) as { result?: unknown; error?: string }[]).map((r) => { if (r.error) throw new Error(r.error); return r.result; });
  };
  // About 6 commands per heartbeat: INCR, GET, SET, ZADD, ZREVRANGEBYSCORE, MGET.
  return {
    kind: "redis",
    async count(key) {
      const [n] = await call([["INCR", key]]) as number[];
      if (n === 1) await call([["EXPIRE", key, "60"]]);
      return n;
    },
    /** One key per visitor, kept 10 days: the live card and the last sighting. */
    async last(id) {
      const [v] = await call([["GET", `presence:visitor:${id}`]]);
      return parse<Visitor>(v);
    },
    async save(v) {
      await call([
        ["SET", `presence:visitor:${v.id}`, JSON.stringify(v), "EX", String(KEEP_S)],
        ["ZADD", "presence:active", String(v.seenAt), v.id],
      ]);
    },
    async list(now) {
      const since = String(now - LIVE_MS);
      const commands = [["ZREVRANGEBYSCORE", "presence:active", "+inf", `(${since}`]];
      // Expired ids are trimmed now and then; the score bound already leaves them out.
      if (Math.random() < 0.05) commands.push(["ZREMRANGEBYSCORE", "presence:active", "-inf", since]);
      const [ids] = await call(commands) as string[][];
      if (!ids.length) return [];
      const [values] = await call([["MGET", ...ids.map((id) => `presence:visitor:${id}`)]]) as unknown[][];
      return values.map((v) => parse<Visitor>(v)).filter((v): v is Visitor => !!v && v.seenAt > now - LIVE_MS);
    },
    async append(row) {
      const key = dayKey(row.t);
      await call([["RPUSH", key, JSON.stringify(row)], ["EXPIRE", key, String(KEEP_S)]]);
    },
    async rows(since, now = Date.now()) {
      const keys: string[] = [];
      for (let t = since; t <= now + DAY; t += DAY) keys.push(dayKey(t));
      const lists = await call([...new Set(keys)].map((k) => ["LRANGE", k, "0", "-1"])) as unknown[][];
      return lists.flat().map((r) => parse<Row>(r)).filter((r): r is Row => !!r && r.t > since);
    },
  };
}

function memoryStore(): Store {
  const live = new Map<string, Visitor>();
  const last = new Map<string, Visitor>();
  const counters = new Map<string, { n: number; until: number }>();
  const buffer: Row[] = [];
  let writing: Promise<unknown> = Promise.resolve();
  return {
    kind: "memory",
    async count(key) {
      const now = Date.now();
      for (const [k, c] of counters) if (c.until < now) counters.delete(k);
      const c = counters.get(key) || { n: 0, until: now + 60000 };
      c.n += 1; counters.set(key, c);
      return c.n;
    },
    async last(id) { return last.get(id) || null; },
    async save(v) { live.set(v.id, v); last.set(v.id, v); },
    async list(now) {
      for (const [id, v] of live) if (v.seenAt <= now - LIVE_MS) live.delete(id);
      return [...live.values()].sort((a, b) => b.seenAt - a.seenAt);
    },
    async append(row) {
      buffer.push(row);
      if (buffer.length > 2000) buffer.splice(0, buffer.length - 2000);
      if (process.env.VERCEL) return; // no writable disk in production
      // Serialized so two heartbeats cannot clobber each other; a failed write never breaks presence.
      writing = writing.then(() => writeVisitFiles(buffer)).catch(() => undefined);
      await writing;
    },
    async rows(since) { return buffer.filter((r) => r.t > since); },
  };
}

// One store per server process (kept on globalThis so dev reloads do not reset it).
const g = globalThis as { presenceStore?: Store };
export function getStore(): Store {
  if (g.presenceStore) return g.presenceStore;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  g.presenceStore = url && token ? redisStore(url, token) : memoryStore();
  return g.presenceStore;
}
