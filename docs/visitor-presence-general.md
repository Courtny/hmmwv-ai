# Visitor presence and visit log

Build a small “who is here” indicator and a durable visit log the site owner can read in the repo. Match the behavior below. Do not use a pixel spritesheet, game characters, or any custom illustration set. People are plain marks. Known crawlers use the referring site’s favicon.

This is a private owner tool on a personal site, not analytics for visitors. Do not add a consent banner, a public dashboard, or a third-party analytics script.

## Outcome

- A corner cluster shows who is on the site right now. It disappears when nobody is present.
- One browser stays one person across scrolls, clicks, and heartbeats.
- Opening the cluster does not create a person and does not count as a visit.
- Each new session, and each later page on that session, is appended to a log.
- The log is readable as `data/visit-summary.md` and structured as `data/visits.json`.
- Production can share that list across server instances with Upstash Redis. Without Redis, the live list is in memory and the log is the files.

## Identity

The browser must not choose or replace an id.

- Cookie name: `presence`
- Value: `{uuid}.{hmac}` where the uuid is the visitor id and the hmac is the first 32 hex chars of HMAC-SHA256 over that uuid
- Flags: `HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000`, plus `Secure` in production
- Signing key: `PRESENCE_SECRET` when set. If it is missing, still sign with one stable non-empty fallback that is the same on every instance. Never skip the cookie because the env var is missing. Skipping it makes every heartbeat a new person.
- A cookie is valid only when the uuid matches `^[0-9a-f-]{36}$` and the signature matches. Anything else is a new id.
- On every response for a request that had no valid cookie, set the cookie for the id you just minted.
- The stored log never keeps the raw uuid. It stores the first 16 hex chars of SHA-256 of `{signing key}:{uuid}`.

Client rules that keep the cookie from splitting one person into many:

- `fetch` uses `credentials: 'same-origin'`.
- Heartbeats are serialized. The next request starts only after the previous response has finished, so the browser has stored `Set-Cookie`.
- Post to the route that does not redirect. A redirect before the cookie is set will mint a second person. If the host forces trailing slashes, call the slashed URL. Otherwise call the unslashed URL.
- Widget interaction is not a visit. Do not send a heartbeat when the pointer enters the cluster, and ignore that kind of report on the server if an old client still sends it.

Also cap brand-new identities: at most 10 fresh ids per IP per minute. A request over the cap still receives its cookie and the current list, and it does not write a visitor. Once the cookie sticks, that browser counts as one fresh id, so normal visitors never hit the cap. If the IP cannot be parsed, allow the request. If Redis is down, allow the request.

At most 30 heartbeats a minute for one known id. Over that, return 429 and still set the cookie when the request was fresh.

## Live presence

A visitor expires 60 seconds after the last heartbeat.

Fields stored for someone currently here:

| Field | Source |
| --- | --- |
| `id` | Signed cookie. Never from the client body. |
| `city`, `country`, `countryCode` | Platform geo headers (`x-vercel-ip-city`, `x-vercel-ip-country` on Vercel). Sanitize the city to letters, numbers, spaces, `.`, `'`, `-`, max 80 chars. |
| `os`, `browser` | User-Agent. OS: iOS, Android, macOS, Windows, Linux, or Unknown. Browser: Edge, Electron, Firefox, Chrome, Safari, or Browser. |
| `service` | A known crawler, or null for a person. See below. |
| `path` | Client report, validated. Must be a same-origin path: starts with `/`, no `//`, no `..`, only `A-Za-z0-9/_-`, max 160 chars after the leading slash. Strip query and hash. |
| `referrer` | Hostname only, from the client. Lowercase. Reject anything that is not a hostname. Treat `localhost`, `127.0.0.1`, this site’s own host, and `*.vercel.app` as no referrer. |
| `visits` | 1 on the first save. Increment only when the previous sighting is missing or more than 30 minutes old. |
| `activity` | Allowlisted string from the client. Anything else becomes `Pageview`. |
| `activityAt` | When the current activity started. Repeat heartbeats with the same activity do not move it. |
| `seenAt` | This heartbeat. |

Allowed activities:

- `Pageview`
- `Max scroll {n}%` where `n` is 0–100
- `Clicked {label}` where the label is 1–40 characters from `A-Za-z0-9 .,'’:+#-`

Reject, and do not save, any activity matching `Looked at {name} in the facepile`. Inspecting the widget is not a visit.

A log row is written only when the visitor is new, the previous sighting is older than 30 minutes, or the path changed. Updating scroll or click activity on the same page does not add a row.

### API

`GET` and `POST /api/presence`. `Cache-Control: no-store`. Dynamic, never statically cached.

Both return:

```json
{ "visitors": [], "selfId": "uuid" }
```

`POST` body, max 2000 bytes:

```json
{ "path": "/", "referrer": "example.com", "activity": "Pageview" }
```

Invalid JSON or an invalid path is 400. The cookie is still set.

Live storage:

- Redis, when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are both set: `SET presence:visitor:{id}` with a 60s TTL, `ZADD presence:active` scored by `seenAt`, and drop ids older than 60s.
- Otherwise a process-local map, pruned the same way.

List order is most recently seen first.

### Client

On mount, send `Pageview`. Then:

- Every 20 seconds, send the current activity again so the person does not expire.
- On scroll, when the max depth increases by 25 points, send `Max scroll {n}%`.
- On click of a real link outside the widget, send `Clicked {link text}` trimmed to 40 characters.
- Ignore clicks inside the widget.

Render nothing until the first successful response. A failed heartbeat leaves the last list in place.

Show at most 5 people, then `+{n}` for the rest. The current browser is the one whose `id` equals `selfId`, labeled `You`.

### Card

The mark is a small circle. For a person, fill it with a color derived from the id and put one initial in it. For a known service, show that service’s favicon (`https://www.google.com/s2/favicons?domain={host}&sz=32`). If the favicon fails, use a plain circle. Do not ship a spritesheet.

The card under the pointer or keyboard focus says:

- Person: `You` or a stable display name, then ` ({n}x repeat viewer)` only when `visits` is greater than 1. Then `using {os}` and `in {browser}` when the browser is more specific than `Browser`.
- Service: `{name}` plus ` ({org})` when there is an org, then `{action} on {path}`.
- Place, when known: `from {flag} {city}, {country}`. The flag comes from the country code. Omit the line when the place is unknown.
- For a person: `on {path}`, then the referrer hostname with its favicon, or `Direct`.
- The activity sentence.
- Relative time from `activityAt`: `just now` under 5 seconds, `{n}s ago` under a minute, otherwise `{n}m ago`.

Display names are optional flavor, not identity. If you use them, derive them only from the id so the same person keeps the same name: one of `calm bright quiet bold swift wild keen soft` plus one of `zebra fox otter heron lynx moth hare crane`. The current user is always `You`, not the generated name.

The cluster sits in a corner and does not move page content. It works with keyboard focus. Escape or leaving the cluster closes the card.

### Crawlers

Classify from the User-Agent on the server. A match becomes `service` and is not counted as a person in the summary.

| Test | Name | Org | Favicon host | Action |
| --- | --- | --- | --- | --- |
| ChatGPT-User, GPTBot, OAI-SearchBot | ChatGPT | OpenAI | chatgpt.com | reading for someone |
| ClaudeBot, Claude-User, Anthropic | Claude | Anthropic | claude.ai | reading for someone |
| PerplexityBot | Perplexity | | perplexity.ai | reading for someone |
| Amazonbot | Amazon Search | | amazon.com | crawling for search |
| meta-externalagent, Meta-WebIndexer, FacebookBot | Meta Web Indexer | | meta.com | indexing for AI search |
| facebookexternalhit, Facebot | Facebook | Meta | facebook.com | reading for someone |
| Twitterbot | X | | x.com | reading for someone |
| Slackbot | Slack | | slack.com | reading for someone |
| LinkedInBot | LinkedIn | | linkedin.com | reading for someone |
| WhatsApp | WhatsApp | | whatsapp.com | reading for someone |
| Discordbot | Discord | | discord.com | reading for someone |
| Googlebot, Google-Extended, Storebot-Google | Google | | google.com | crawling for search |
| bingbot | Bing | Microsoft | bing.com | crawling for search |
| Applebot | Apple | | apple.com | crawling for search |
| curl, wget, python-requests, Go-http-client, libwww-perl, HTTPClient, axios, node-fetch, undici | curl | | none | fetching |

Any other UA containing `bot`, `crawler`, `spider`, or `indexer` is `Generic Bot` / `crawling`. A UA containing `Microsoft` and neither `Edg/` nor `Chrome/` is `Undeclared automation` / `Microsoft Corporation` / `microsoft.com` / `automating`. Everyone else is a person (`service: null`).

## Visit log

A row:

```ts
{
  t: number         // unix ms
  who: string       // 16 hex chars, or unused when service is set
  path: string
  referrer: string | null
  city: string | null
  country: string | null
  service: string | null
  os: string
  browser: string
}
```

Write behavior:

- Keep the last 10 days and at most 400 rows in the files.
- Also keep a process memory buffer of the latest 2000 rows.
- Serialize file writes so two heartbeats cannot clobber each other.
- On Redis, `RPUSH visits:{YYYY-MM-DD}` with the JSON row and expire the key after 10 days.
- If the file write fails, still return the live list. Presence must work when the disk is read-only.

`data/visits.json`:

```json
{
  "updatedAt": "2026-12-05T17:25:03.053Z",
  "summary": {},
  "visits": []
}
```

`summary` is the rolling 7-day summary below. `visits` is the retained rows, oldest first.

`data/visit-summary.md` is the same summary as plain text, then a `## Recent` list of the latest 40 rows, newest first:

```text
Visits 2026-11-28 to 2026-12-05
19 page views
2 people
5 crawler views

Pages
  18  /
  1  /projects/1

Referrers
  none

Countries
  none

Crawlers
  5  curl

## Recent
- 2026-12-05 17:25  /  direct  unknown  person
```

Recent columns, separated by two spaces: UTC time `YYYY-MM-DD HH:mm`, path, referrer or `direct`, `city, country` or `unknown`, and `service` name or `person`.

Summary rules for the last 7 days:

- `views` is the number of rows.
- `people` is the number of distinct `who` values among rows with no service.
- `crawlers` is the number of rows that have a service.
- Top pages, referrers, countries, and crawlers are the 8 highest counts. Omit empty referrers and countries from those lists. The markdown prints `none` when a list is empty.

`GET /api/cron/weekly` rebuilds that summary from the last 7 days and rewrites both files. Authorize with `Authorization: Bearer ${CRON_SECRET}`. In production with no secret, reject. In local development with no secret, allow an empty authorization header. Return `{ storage, file, summary }`. This route is for the owner to refresh the files. It does not send email.

## Environment

| Name | Required | Use |
| --- | --- | --- |
| `PRESENCE_SECRET` | No | Overrides the fallback signing key. Set it in production when you want the signature to stay private. |
| `UPSTASH_REDIS_REST_URL` | No | Shared live list and log across instances. |
| `UPSTASH_REDIS_REST_TOKEN` | No | Pair with the URL. Either both or neither. |
| `CRON_SECRET` | Production | Protects the weekly summary route. |

Do not print these values. Do not put them in the client bundle.

## Acceptance

1. First `POST` with no cookie returns `Set-Cookie` and one visitor whose `id` equals `selfId`.
2. The next `POST` with that cookie returns the same `selfId`, `visits` stays 1, and the list still has one person.
3. Five requests whose activity is `Looked at calm fox in the facepile` do not increase the list and do not change the stored activity.
4. A second path on the same id adds one log row and does not add a second live person.
5. A request with no cookie after 10 fresh ids from the same IP in a minute does not add an 11th person, and it still sets a cookie.
6. A User-Agent of `curl/8.0` is one service named `curl`, not a person, and the summary counts it under crawlers.
7. With Redis unset, the markdown and JSON files update. With Redis set, a second instance sees the same live visitor.
8. The page shows circles or favicons. It does not request a sprite image.

## Out of scope

- Pixel sprites, character sheets, or generated illustrations
- Emailing the weekly summary
- A public analytics page
- Replacing the site’s existing product analytics, if it has any
