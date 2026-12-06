# Expansion plan: MCP, accounts and community

Where hmmwv.ai goes after visitor presence: an MCP server, accounts, and a community layer on the reference pages (discussions, change requests, member photos and side chat). Written 2026-12-06. The open decisions are listed at the end; until one is settled, the recommendation stands.

## Shape of the site

One Next.js app on Vercel (switched from a static export in PR #31).

| Part | How it runs | Data |
| --- | --- | --- |
| Reference pages: variants, manuals, photos, tables, glossary | Prebuilt at build time, served from the CDN | `data/*.json` |
| Visitor presence | `app/api/presence/` | Upstash Redis (short-lived) |
| MCP server | `app/mcp/` route | `data/*.json`, DLA lookup data; Redis for rate limits |
| Accounts | Clerk, with middleware only on the routes that need a user | Clerk holds identity; Postgres holds what users save |
| Community: discussions, change requests, member photos, side chat | Discussion pages server-rendered and cached, so search engines see current threads; panels on the reference pages load in the browser | Postgres; object storage for photos; a realtime channel for side chat |

Rules that carry over:
- Reference pages stay static. Only routes that need a user or live data are dynamic.
- The reference data is never behind a login or a paywall.
- Printed values stay as printed, credits sit beside images, and DLA data is labelled as DLA's.
- The scanned-book content stays out of the MCP server and any data export.

## Phases

### 0. Launch the one app (PR #31)
- Add Upstash to the Vercel project, set a budget, set `PRESENCE_SECRET` and `CRON_SECRET`, merge.
- Turn on Web Analytics.
- After deploy: run `scripts/test_presence.mjs` against hmmwv.ai, submit the sitemap (already on the to-do list).

### 1. Public MCP server (no accounts)
No new services: it reads the same data the pages use.
- `https://hmmwv.ai/mcp`, read-only, no sign-in. Tools as in docs/TODO.md: `search`, `get_page`, `lookup_part`, each with an optional `variant`.
- Every result carries its hmmwv.ai URL and image credits.
- Rate limit per IP with the presence Redis; cache responses.
- A "Use with Claude / ChatGPT" page: the URL, a copy button, where to paste it in each app.
- Done when: Claude and ChatGPT can each connect with the URL alone and answer a parts question with a link back.

### 2. Accounts
Needed before the community features, and the first point where the site stores anything personal.
- Clerk sign-in (email and Google to start). Profile page: callsign, mark, saved vehicles.
- **Callsigns, not names.** Every member is shown by a generated name in Army item-name style, never their real name:
  - Full form, noun first like a supply catalog entry: `WRENCH, TORQUE, HAND: BRAVO 27`, `OPERATOR, WHEELED VEHICLE: KILO 14`, `JACK, HYDRAULIC, BOTTLE: TANGO 61`. It shows on the member's profile card and under their posts, in Geist Mono uppercase like the site's labels.
  - Short form for threads, mentions, credits and the presence cluster: the first noun plus the callsign, `Wrench Bravo 27`.
  - The item name comes from a list of about 40 HMMWV tools, gear and operator roles (wrench, jack, tie-down, lamp, kit, operator, mechanic and so on). The callsign is a NATO phonetic word and two digits. That gives over 100,000 names.
  - The end is always a callsign, never an `M` number or anything shaped like a stock number, so a member is never confused with real equipment or parts on a manuals site.
  - Assigned at sign-up. The member can re-roll until they confirm it, then change it at most once every 90 days. There is no free-text name field, so nobody can type in a real name or an offensive one.
  - Unique by the short form (two item names can share a first noun, such as `WRENCH, TORQUE` and `WRENCH, IMPACT`), with a unique index in `profiles`, and generated again if taken.
  - The name, email and photo Clerk gets from Google or email sign-in stay private. They are never shown, never sent to the browser for other members, and never used as a fallback.
  - The avatar is the site's own mark: a green square with the name's initial, in one of the presence shades. No uploaded or Google profile photos.
  - Everywhere a member appears (threads, change requests, photo credits, side chat, the presence cluster) shows the short form. Signed-in visitors show their short form in the presence cluster instead of the derived anonymous one, and anonymous visitors keep theirs (`Bravo 27`).
  - Guidance on sign-up: "This name is how others see you. Don't put your real name or contact details in posts."
- Saved vehicles: a user picks their variant(s), optionally with a nickname. Variant and manual pages show "your vehicle" shortcuts.
- Postgres tables: `profiles` (Clerk user id, item name, callsign, changed at, mark shade; the short form is derived), `vehicles` (owner, designation, nickname).
- Privacy policy and terms pages, written before sign-in goes live. They also cover presence, Web Analytics, and the licence members grant for posts and photos.
- Account deletion that removes the user's rows.
- Done when: someone can sign up with Google, is shown only as `WRENCH, TORQUE, HAND: BRAVO 27` on their profile and `Wrench Bravo 27` in threads, saves an M1025, sees it on its variant page, and can delete their account.

### 3. Community on the reference pages
The community lives where the questions come up: on manual sections, procedures, figures, variants and parts. Each feature below is anchored to an existing page, and lands in this order.

**3a. Discussions on manuals and procedures**
- Every manual section, procedure, variant and parts plate gets a "Discussion" panel. Threads can point at a specific step, figure or parts-list row, so "step 12 of the fan drive removal" is a link.
- The same threads also appear in a forum index (`/community/`) by category: General, Maintenance and repair, Parts, Restoration and paint, Site feedback. Threads that are not about one page start there.
- Plain text with links. Public thread pages are server-rendered and cached, with their own titles, descriptions, canonical URLs and sitemap entries.
- Moderation from day one:
  - Report button and a moderator queue.
  - Lock, hide and delete for moderators.
  - Rate limits per user and IP.
  - New accounts' first posts held for review.
- Opt-in email when someone replies.
- Done when: a signed-in user can start a thread on a procedure step, another can reply, and both show on the procedure page and in `/community/`.

**3b. Change requests**
- "Suggest a change" on any manual section, procedure, figure, table, variant or glossary entry. A short form says what kind it is:
  - **Our copy is wrong:** the site's text, table, callout or figure differs from the printed page.
  - **The manual itself is wrong or out of date:** an error in the original, a superseded part number, a known field fix.
  - **Missing or broken:** a figure, link or part lookup.
  - **Other.**
- The form keeps the page, the exact spot and a quote of the current text, and accepts an optional photo or page scan as evidence.
- Requests go to a review queue with statuses (open, accepted, declined, done). Each request has a public page so others can confirm it. The submitter is told when it closes.
- Accepted requests never edit the generated data by hand:
  - Copy errors are fixed where the rules already put them: render-time repairs in `lib/manualRepairs.ts`, the reviewed callouts in `diagrams/`, or a re-run of the importer.
  - Errors in the manual itself stay as printed. They show as a **community note** beside the printed text, credited to the member's callsign, with its source.
- Done when: a member can flag a table cell, the owner accepts it as a community note, and the note shows beside the printed value.

**3c. Reference photos from members**
- Members upload their own photos and attach them to a variant, a manual figure, a procedure step or a part ("what this looks like on my M1038").
- Every upload:
  - Is resized and has its location data (EXIF GPS) and camera details stripped before it is stored.
  - Gets an ID and a credit line (the member's callsign), shown beside the image like every other image on the site.
  - Is held for review before it appears publicly.
- On upload the member confirms the photo is their own and grants the site a licence to show it. They can delete it later.
- Photos show in a "Member photos" strip on the page they are attached to, kept apart from the printed figures, and in grayscale in grids like the rest of the site.
- Done when: a member uploads a photo to a procedure step, the owner approves it, and it shows on that step with the member's credit.

**3d. Side chat**
- A live chat panel that slides out beside a manual or procedure, for quick back-and-forth while someone has the page open ("anyone done this without the puller?").
- One room per manual plus a site-wide room. Messages are kept for a limited time (for example 30 days), with no images. A good answer can be turned into a discussion thread with one click so it is not lost.
- Signed-in members post; anyone can read. Same report and mute tools as discussions.
- Comes last because live chat is the hardest to moderate. It may not be needed if discussions are lively.

### 4. MCP for signed-in users
- OAuth sign-in from Claude and ChatGPT, with Clerk as the authorization server. The `/.well-known/oauth-*` discovery routes live in the same app.
- Saved vehicles fill `variant` automatically.
- New tools: notes and maintenance logs per vehicle (read and add).
- Higher rate limits when signed in. Anonymous access keeps working.

### Later
- Owner directory and marketplace (the original Phase 2 and 3).
- 3D models on variant pages: renders first, interactive only if TurboSquid allows it.
- A supporter tier, never gating reference data.

## Open decisions

| Decision | Recommendation | Why |
| --- | --- | --- |
| Database | Supabase | One service covers all of it: Postgres, file storage for member photos, and realtime channels for side chat. It accepts Clerk sign-ins directly, and it was already the plan. Neon would need Vercel Blob for photos and a separate realtime service for chat. |
| Sign-in | Clerk | Already planned. Its sign-in screens can be styled to the site, and it can act as the MCP OAuth server for phase 4. Supabase Auth would mean one fewer service, but needs more work for MCP OAuth. |
| Community | Build it in the app | Discussions anchored to steps, figures and parts-list rows, and change requests tied to exact spots, are not something an off-the-shelf forum like Discourse can do. Building it also matches the site's look and keeps threads on hmmwv.ai for search engines. |
| Order | MCP, accounts, discussions, change requests, member photos, side chat | Each step needs the one before it, and moderation load grows with each. |
| Member photos | After discussions and change requests | Uploads bring storage cost, privacy (location data) and copyright questions. Review every upload at first. |
| Change requests | Fix copy errors; show manual errors as community notes | Keeps the printed-as-printed rule: the site never silently changes what the manual says. |
| Moderators | Owner only at launch | Add trusted members once traffic needs it. |

## Costs to watch

- **Vercel:** server routes count toward function usage. Discussion pages are cached, so most views do not run a function.
- **Upstash:** presence and MCP rate limits.
- **Clerk and Supabase:** both have free tiers sized for a small community. Check current limits when signing up. Member photos are the cost that grows: storage and bandwidth.
- **Email:** transactional email is free at low volume with most providers.
