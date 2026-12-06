import { readId, newId, cookieFor, hashId } from "./identity.ts";
import { cleanPath, cleanReferrer, cleanActivity, isWidgetLook, geo, clientIp } from "./request.ts";
import { os, browser, service } from "./agent.ts";
import { getStore, writeVisitFiles, type Store, type Visitor } from "./store.ts";
import { summarize } from "./summary.ts";

const SESSION_MS = 30 * 60000;
const FRESH_PER_MINUTE = 10;
const BEATS_PER_MINUTE = 30;

function reply(status: number, body: unknown, setCookie?: string | null) {
  const headers: Record<string, string> = { "Content-Type": "application/json", "Cache-Control": "no-store" };
  if (setCookie) headers["Set-Cookie"] = setCookie;
  return new Response(JSON.stringify(body), { status, headers });
}

/** Rate counters fail open: if Redis is down the request is allowed. */
async function over(store: Store, key: string, limit: number) {
  try { return (await store.count(key)) > limit; } catch { return false; }
}

/** GET and POST /api/presence/ */
export async function presence(request: Request): Promise<Response> {
  const now = Date.now();
  const store = getStore();
  const known = readId(request.headers.get("cookie"));
  const id = known || newId();
  const cookie = known ? null : cookieFor(id);
  const listed = async () => reply(200, { visitors: (await store.list(now)).map(view), selfId: id }, cookie);

  try {
    if (request.method === "GET") return await listed();
    if (request.method !== "POST") return reply(405, { error: "Method not allowed" }, cookie);

    const text = await request.text();
    if (text.length > 2000) return reply(400, { error: "Body too large" }, cookie);
    let body: { path?: unknown; referrer?: unknown; activity?: unknown };
    try { body = JSON.parse(text); } catch { return reply(400, { error: "Invalid JSON" }, cookie); }
    const path = cleanPath(body && body.path);
    if (!path) return reply(400, { error: "Invalid path" }, cookie);

    // Opening the cluster is not a visit.
    if (isWidgetLook(body.activity)) return await listed();

    const minute = Math.floor(now / 60000);
    if (!known) {
      const ip = clientIp(request.headers);
      if (ip && await over(store, `presence:fresh:${ip}:${minute}`, FRESH_PER_MINUTE)) return await listed();
    } else if (await over(store, `presence:beat:${id}:${minute}`, BEATS_PER_MINUTE)) {
      return reply(429, { error: "Too many heartbeats" }, cookie);
    }

    const ua = request.headers.get("user-agent") || "";
    const svc = service(ua);
    const activity = cleanActivity(body.activity);
    const prev = await store.last(id);
    const newSession = !prev || now - prev.seenAt > SESSION_MS;
    const sameActivity = prev && !newSession && prev.path === path && prev.activity === activity;
    const visitor: Visitor = {
      id,
      ...geo(request.headers),
      os: os(ua),
      browser: browser(ua),
      service: svc,
      path,
      referrer: cleanReferrer(body.referrer),
      visits: !prev ? 1 : newSession ? prev.visits + 1 : prev.visits,
      activity,
      activityAt: sameActivity && prev ? prev.activityAt : now,
      seenAt: now,
    };
    await store.save(visitor);
    if (newSession || !prev || prev.path !== path) {
      await store.append({
        t: now, who: hashId(id), path, referrer: visitor.referrer, city: visitor.city, country: visitor.country,
        service: svc ? svc.name : null, os: visitor.os, browser: visitor.browser,
      });
    }
    return await listed();
  } catch {
    // Storage is down: the browser still gets its cookie, and keeps its last list.
    return reply(503, { error: "Presence unavailable" }, cookie);
  }
}

/** What the widget needs about each visitor. */
const view = (v: Visitor) => ({
  id: v.id, city: v.city, country: v.country, countryCode: v.countryCode, os: v.os, browser: v.browser,
  service: v.service, path: v.path, referrer: v.referrer, visits: v.visits, activity: v.activity,
  activityAt: v.activityAt, seenAt: v.seenAt,
});

/** GET /api/cron/weekly/: rebuild the 7-day summary. */
export async function weekly(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  const production = Boolean(process.env.VERCEL) || process.env.NODE_ENV === "production";
  const allowed = secret ? auth === `Bearer ${secret}` : !production && !auth;
  if (!allowed) return reply(401, { error: "Unauthorized" });
  const store = getStore();
  const now = Date.now();
  const rows = await store.rows(now - 10 * 86400000, now);
  // Production has no writable disk: the owner pulls the files with scripts/pull_visits.mjs.
  const file = store.kind === "memory" && !process.env.VERCEL ? (await writeVisitFiles(rows, now)).dir : null;
  return reply(200, { storage: store.kind, file, summary: summarize(rows, now) });
}
