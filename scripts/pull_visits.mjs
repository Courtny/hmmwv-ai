/**
 * Pull the last 10 days of visits from the presence service's Redis and write
 * visits/visits.json and visits/visit-summary.md (gitignored: never commit them).
 *   node scripts/pull_visits.mjs
 * Needs UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, from the environment or
 * services/api/.env.local (e.g. after `vercel env pull` in services/api).
 */
import { readFileSync, existsSync } from "node:fs";
import { getStore, writeVisitFiles } from "../services/api/lib/store.js";

const envFile = new URL("../services/api/.env.local", import.meta.url);
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split("\n")) {
    const m = /^\s*(UPSTASH_REDIS_REST_URL|UPSTASH_REDIS_REST_TOKEN)\s*=\s*"?([^"\n]*)"?\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
  console.error("Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or put them in services/api/.env.local).");
  process.exit(1);
}

const store = getStore();
const now = Date.now();
const rows = await store.rows(now - 10 * 86400000, now);
const { dir, summary } = await writeVisitFiles(rows, now);
console.log(`${rows.length} rows, ${summary.views} views and ${summary.people} people in the last 7 days. Wrote ${dir}/visits.json and visit-summary.md`);
