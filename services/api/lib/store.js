import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { files } from "./summary.js";

/**
 * Live presence and the visit log. Upstash Redis when both env vars are set (production);
 * otherwise a process-local map that also writes visits/ (local development only).
 */

export const LIVE_MS = 60000;
const DAY = 86400000;
const LAST_TTL = 10 * 86400; // seconds: long enough for repeat-visit counting

const dayKey = (t) => `visits:${new Date(t).toISOString().slice(0, 10)}`;

/** The visits/ folder at the repository root (gitignored). */
export const visitsDir = () =>
  process.env.VISITS_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../visits");

export async function writeVisitFiles(rows, now = Date.now()) {
  const out = files(rows, now);
  const dir = visitsDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "visits.json"), out.json);
  await writeFile(path.join(dir, "visit-summary.md"), out.md);
  return { dir, summary: out.summary };
}

function redisStore(url, token) {
  const call = async (commands) => {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
    });
    if (!res.ok) throw new Error(`Redis ${res.status}`);
    return (await res.json()).map((r) => { if (r.error) throw new Error(r.error); return r.result; });
  };
  const parse = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
  return {
    kind: "redis",
    async count(key) {
      const [n] = await call([["INCR", key], ["EXPIRE", key, "60"]]);
      return n;
    },
    async last(id) {
      const [v] = await call([["GET", `presence:last:${id}`]]);
      return parse(v);
    },
    async save(v) {
      await call([
        ["SET", `presence:visitor:${v.id}`, JSON.stringify(v), "EX", String(LIVE_MS / 1000)],
        ["SET", `presence:last:${v.id}`, JSON.stringify({ visits: v.visits, seenAt: v.seenAt, path: v.path, activity: v.activity, activityAt: v.activityAt }), "EX", String(LAST_TTL)],
        ["ZADD", "presence:active", String(v.seenAt), v.id],
      ]);
    },
    async list(now) {
      const [, ids] = await call([
        ["ZREMRANGEBYSCORE", "presence:active", "-inf", String(now - LIVE_MS)],
        ["ZREVRANGE", "presence:active", "0", "-1"],
      ]);
      if (!ids.length) return [];
      const [values] = await call([["MGET", ...ids.map((id) => `presence:visitor:${id}`)]]);
      return values.map(parse).filter((v) => v && v.seenAt > now - LIVE_MS);
    },
    async append(row) {
      const key = dayKey(row.t);
      await call([["RPUSH", key, JSON.stringify(row)], ["EXPIRE", key, String(10 * 86400)]]);
    },
    async rows(since, now = Date.now()) {
      const keys = [];
      for (let t = since; t <= now + DAY; t += DAY) keys.push(dayKey(t));
      const lists = await call([...new Set(keys)].map((k) => ["LRANGE", k, "0", "-1"]));
      return lists.flat().map(parse).filter((r) => r && r.t > since);
    },
  };
}

function memoryStore() {
  const live = new Map();
  const last = new Map();
  const counters = new Map();
  const buffer = [];
  let writing = Promise.resolve();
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
    async save(v) {
      live.set(v.id, v);
      last.set(v.id, { visits: v.visits, seenAt: v.seenAt, path: v.path, activity: v.activity, activityAt: v.activityAt });
    },
    async list(now) {
      for (const [id, v] of live) if (v.seenAt <= now - LIVE_MS) live.delete(id);
      return [...live.values()].sort((a, b) => b.seenAt - a.seenAt);
    },
    async append(row) {
      buffer.push(row);
      if (buffer.length > 2000) buffer.splice(0, buffer.length - 2000);
      if (process.env.VERCEL) return; // no writable disk in production
      // Serialized so two heartbeats cannot clobber each other; a failed write never breaks presence.
      writing = writing.then(() => writeVisitFiles(buffer)).catch(() => {});
      await writing;
    },
    async rows(since) { return buffer.filter((r) => r.t > since); },
  };
}

let store;
export function getStore() {
  if (store) return store;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  store = url && token ? redisStore(url, token) : memoryStore();
  return store;
}

/** For tests: start from an empty memory store. */
export function resetStore() { store = undefined; }
