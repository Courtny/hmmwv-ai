/**
 * Acceptance tests 1 to 6 from docs/visitor-presence-general.md, against a running server.
 *   node test.mjs                         local dev server (node dev.mjs) on http://localhost:3002
 *   BASE=https://hmmwv.ai API_BASE=https://hmmwv-api.vercel.app CRON_SECRET=... node test.mjs
 * The log checks call the weekly route, which lives on the service domain (API_BASE, default BASE).
 * The fresh-id cap counts per IP per minute, so wait a minute between runs.
 */
import assert from "node:assert/strict";

const BASE = (process.env.BASE || "http://localhost:3002").replace(/\/$/, "");
const URL_ = `${BASE}/api/presence/`;
const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";

async function post(body, { cookie, ua = BROWSER } = {}) {
  const res = await fetch(URL_, {
    method: "POST", redirect: "manual",
    headers: { "Content-Type": "application/json", "User-Agent": ua, ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
  assert.ok(res.status < 300 || res.status >= 400, `no redirect on the presence route (got ${res.status})`);
  const set = res.headers.get("set-cookie");
  return { status: res.status, set, cookie: set ? set.split(";")[0] : cookie, json: await res.json() };
}

async function views() {
  const res = await fetch(`${(process.env.API_BASE || BASE).replace(/\/$/, "")}/api/cron/weekly/`, {
    headers: process.env.CRON_SECRET ? { Authorization: `Bearer ${process.env.CRON_SECRET}` } : {},
  });
  if (res.status !== 200) return null;
  return (await res.json()).summary;
}

const self = (r) => r.json.visitors.filter((v) => v.id === r.json.selfId);
const ok = (n, what) => console.log(`ok ${n}  ${what}`);

const before = await views();

// 1. First POST with no cookie sets the cookie and lists one visitor who is self.
const first = await post({ path: "/", referrer: "", activity: "Pageview" });
assert.equal(first.status, 200);
assert.ok(first.set && first.set.startsWith("presence="), "Set-Cookie on a fresh request");
assert.equal(self(first).length, 1);
ok(1, "fresh POST sets the cookie and lists self");

// 2. Same cookie: same id, visits stays 1, still one entry for self.
const second = await post({ path: "/", activity: "Max scroll 25%" }, { cookie: first.cookie });
assert.equal(second.json.selfId, first.json.selfId);
assert.equal(second.set, null, "no new cookie for a known browser");
assert.equal(self(second).length, 1);
assert.equal(self(second)[0].visits, 1);
ok(2, "cookie keeps one person, visits 1");

// 3. Looking at the widget is not a visit and does not change the stored activity.
const count = second.json.visitors.length;
let look;
for (let i = 0; i < 5; i++) look = await post({ path: "/", activity: "Looked at calm fox in the facepile" }, { cookie: first.cookie });
assert.equal(look.json.visitors.length, count);
assert.equal(self(look)[0].activity, "Max scroll 25%");
ok(3, "facepile looks change nothing");

// 4. A second path adds one log row and no second person.
const moved = await post({ path: "/manuals/", activity: "Pageview" }, { cookie: first.cookie });
assert.equal(self(moved).length, 1);
assert.equal(moved.json.visitors.length, count);
const afterMove = await views();
if (before && afterMove) {
  assert.equal(afterMove.views - before.views, 2, "one row for /, one for /manuals/");
  ok(4, "new path adds one row, same person");
} else ok(4, "new path keeps one person (log not checked: weekly route not authorized)");

// 6. curl is a service, not a person.
const bot = await post({ path: "/", activity: "Pageview" }, { ua: "curl/8.0" });
const botSelf = self(bot)[0];
assert.ok(botSelf && botSelf.service && botSelf.service.name === "curl", "curl is a service");
const afterBot = await views();
if (afterMove && afterBot) assert.equal(afterBot.crawlers - afterMove.crawlers, 1);
ok(6, "curl counts as a crawler");

// 5. Past 10 fresh ids from one IP in a minute: no new person, cookie still set.
let last;
for (let i = 0; i < 11; i++) last = await post({ path: "/", activity: "Pageview" });
assert.ok(last.set, "cookie still set over the cap");
assert.equal(self(last).length, 0, "the 11th fresh id is not listed");
ok(5, "fresh-id cap holds");

console.log("all acceptance checks passed");
