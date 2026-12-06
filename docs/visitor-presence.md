# Visitor presence for launch

A "who is here" cluster in a corner of hmmwv.ai, plus a private visit log for the owner. This adapts the general spec ([visitor-presence-general.md](visitor-presence-general.md)) to this site. Where the two disagree, this file wins. Anything not mentioned here follows the general spec as written: cookie signing, rate caps, field validation, activity allowlist, crawler table, summary rules, and the acceptance tests.

## What changes for hmmwv.ai

| Topic | General spec | hmmwv.ai |
| --- | --- | --- |
| Server | Next.js API routes in the site | Same: `app/api/presence/` in the site, which is one Next.js app with prebuilt reference pages. |
| Route | `/api/presence` | `/api/presence/` (the site sets `trailingSlash: true`, so the client calls the slashed URL) |
| Live storage | Redis optional | Upstash Redis required in production. The in-memory map is for local dev only. |
| Log files | `data/visits.json`, `data/visit-summary.md` in the repo | Not in the repo. The repo is public, and `data/` is site content. Files are written to `visits/` (gitignored) by a local script that reads Redis. |
| Marks | Circles with a color from the id | Squares (people) and a triangle (You), in site colors. Crawlers keep the favicon. |
| Display names | `calm zebra` style | Radio callsigns: NATO letter plus two digits, e.g. `Bravo 27`, derived from the id |
| Crawlers | Detected from heartbeats | Heartbeats only come from browsers that run JavaScript, so most crawlers never show up. See Crawlers below. |

## Hosting

The site is one Next.js app on Vercel: reference pages stay prebuilt, and presence runs as two dynamic route handlers beside them (`app/api/presence/route.ts`, `app/api/cron/weekly/route.ts`). The browser only talks to `hmmwv.ai`, so the `presence` cookie is first-party and `credentials: 'same-origin'` works.

- Not on the owner's other private Vercel project. Its functions can read that project's own secrets, and a public, anonymous endpoint should not share them.
- The route must not redirect. Test that `POST https://hmmwv.ai/api/presence/` returns 200 with `Set-Cookie` and no 3xx (general spec, Identity).
- Geo: `x-vercel-ip-city` and `x-vercel-ip-country` come straight from Vercel's edge. Check on a preview deploy that they are filled in.
- `GET /api/cron/weekly/` is protected with `CRON_SECRET` as in the general spec.

Environment, on the site's Vercel project (server side only; never `NEXT_PUBLIC_`):

| Name | Launch |
| --- | --- |
| `PRESENCE_SECRET` | Set |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Set |
| `CRON_SECRET` | Set |

## Visit log

- Production writes rows to Redis only (`RPUSH visits:{YYYY-MM-DD}`, 10-day expiry). Nothing is written to disk on the server.
- `scripts/pull_visits.mts` reads the last 10 days from Redis with the owner's token and writes `visits/visits.json` and `visits/visit-summary.md` in the formats the general spec describes. Run it by hand: `node scripts/pull_visits.mts` (Node 23.6 or later runs TypeScript directly).
- Add `visits/` to `.gitignore`. Hashed ids and cities must never reach the public repo.
- The weekly route returns `{ storage, summary }` and rewrites nothing on disk (production has no writable disk). `file` is `null`.
- Local dev without Redis: the dev server keeps the live list in memory and writes `visits/` directly, so the files can be checked without Redis.

## Widget

Mounted once in `app/layout.tsx`, as a client component outside `<main>`, fixed to the bottom-right corner. It must not move page content or cover the footer wordmark credit.

Hidden under `/manuals/` (manual pages, parts plates and procedures), where it would sit over parts tables and plates. Heartbeats still run there, so people reading manuals still count and still appear in the cluster on other pages. Only the cluster is not rendered.

Look, from `app/globals.css` tokens:

- Container: `--card` background, 1px `--line` hairline border, no radius, no shadow.
- A person is a 20px square in `--olive` with one initial in `--paper`, Geist Mono 11px uppercase. Vary people by shade, not hue: mix `--olive` with `--ink` or `--muted` by an amount derived from the id (3 or 4 steps).
- You: a vermilion triangle (`--hot` fill, `clip-path: var(--tri)`), no initial.
- A crawler: its favicon at 16px inside a 20px hairline square, grayscale like the rest of the site's art. If the favicon fails, an empty hairline square.
- Overflow: `+{n}` in Geist Mono, `--muted`.
- Card: hairline-ruled rows, labels in Geist Mono uppercase 11px (`--muted`), values in Inter Tight. Focus ring is the site's (`2px solid var(--hot)`).
- Copy: no em dashes. Keep the general spec's sentences (`using macOS`, `in Safari`, `from 🇺🇸 Austin, United States`, `on /manuals/`, `Direct`, `2m ago`). The callsign replaces the generated name; the current browser is always `You`.

Callsigns: `Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu`, then two digits, both from the id. Flavor only, never identity.

Paths on this site are deep (`/manuals/tm-9-2320-280-24p-1/figure-12/`). In the card, show the path as is; in `visit-summary.md` Pages, group nothing and print the full path. The general spec's 160-character path cap covers every current URL.

## Crawlers

Pages are static HTML, and the heartbeat is client JavaScript. GPTBot, ClaudeBot, Googlebot fetch HTML and mostly do not run scripts, so they will rarely appear in the cluster or the log. Only agents that run a browser (some "reading for someone" fetches, Applebot, Bing at times) will show.

- Keep the crawler table: it labels the ones that do run scripts, and it keeps `curl` against the API out of the people count (acceptance test 6).
- For launch, do not treat crawler counts in `visit-summary.md` as complete. Label the section `Crawlers (script-running only)`.
- Full crawler counts (who reads `llms.txt`, the manuals, the sitemap) need request logs. Out of scope here; a later option is a Vercel log drain into the same Redis.

## Code

- `app/api/presence/route.ts` and `app/api/cron/weekly/route.ts` call `lib/presence/handlers.ts`. `lib/presence/store.ts` talks to Upstash over its REST pipeline (no client library), or keeps a memory map that writes `visits/` locally.
- `lib/Presence.tsx`: the widget, mounted in `app/layout.tsx`. Styles at the end of `app/globals.css`.
- `scripts/pull_visits.mts`: the owner's log pull. Reads the Upstash env vars from the environment or `.env.local` (`vercel env pull .env.local`).
- `scripts/test_presence.mjs`: acceptance tests 1 to 6 against a running site (`npm run dev` or `npm start`, default http://localhost:3000; or `BASE=https://hmmwv.ai CRON_SECRET=...`). Wait a minute between runs: the fresh-id cap is per IP per minute.

## Launch checklist

1. Add Upstash Redis to the site's Vercel project (Storage tab, which sets the two Redis variables), set a budget in Upstash, and set `PRESENCE_SECRET` and `CRON_SECRET`.
2. Deploy a preview and check the geo headers fill in city and country.
3. Run `BASE=<preview or https://hmmwv.ai> CRON_SECRET=... node scripts/test_presence.mjs` (acceptance tests 1 to 6).
4. Open the site in two browsers and confirm two marks, each sees itself as `You`, and one disappears about 60 seconds after its tab closes.
5. Confirm there is no 3xx on the presence route and that cookies survive a page change (one person, `visits` stays 1).
6. Run `node scripts/pull_visits.mts`, check both files in `visits/`, and confirm `git status` does not list them.
7. Call the weekly route with and without the bearer token (expect 200 and 401).
8. Load budget: each heartbeat is a handful of Redis commands, every 20 seconds per open tab. Check the Upstash plan's command limit against the launch traffic you expect, and set a spending cap.

## Decisions

- Hosting: route handlers in the site itself (one app), not a second project and not the owner's other private project.
- No privacy note or consent banner.
- The cluster is hidden under `/manuals/`; heartbeats still run there.
- Hidden tabs send no heartbeats, so a background tab drops out of the cluster after a minute and returns when shown. This keeps Redis use to about 6 commands per heartbeat for tabs people are looking at (free tier: 500K commands a month, roughly 6,000 three-minute visits).
- Vercel Web Analytics (`<Analytics />` in `app/layout.tsx`) runs beside presence for long-term stats: pages, referrers, countries, devices. It is the host's own analytics, not a third-party script, so the general spec's "no third-party analytics" rule stands. Turn it on in the Vercel dashboard (site project, Analytics tab). Hobby includes 50,000 events a month and pauses collection beyond that instead of charging.

## Open questions

- Geo headers through the rewrite (see Hosting). Test on a preview deploy first.

## Out of scope

Everything in the general spec's out-of-scope list, plus: server request logs and full crawler counts, and a public "live now" page.
