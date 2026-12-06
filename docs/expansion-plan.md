# Expansion plan: MCP, accounts and forum

Where hmmwv.ai goes after visitor presence. Written 2026-12-06. The open decisions are listed at the end; until one is settled, the recommendation stands.

## Shape of the site

One Next.js app on Vercel (switched from a static export in PR #31).

| Part | How it runs | Data |
| --- | --- | --- |
| Reference pages: variants, manuals, photos, tables, glossary | Prebuilt at build time, served from the CDN | `data/*.json` |
| Visitor presence | `app/api/presence/` | Upstash Redis (short-lived) |
| MCP server | `app/mcp/` route | `data/*.json`, DLA lookup data; Redis for rate limits |
| Accounts | Clerk, with middleware only on the routes that need a user | Clerk holds identity; Postgres holds what users save |
| Forum | Server-rendered pages, cached and refreshed when posts change, so search engines see current threads | Postgres; uploads in object storage |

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
Needed before the forum, and the first point where the site stores anything personal.
- Clerk sign-in (email and Google to start). Profile page: display name, avatar.
- Saved vehicles: a user picks their variant(s), optionally with a nickname. Variant and manual pages show "your vehicle" shortcuts.
- Postgres tables: `profiles` (Clerk user id, display name), `vehicles` (owner, designation, nickname).
- Privacy policy and terms pages, written before sign-in goes live. They also cover presence and Web Analytics.
- Account deletion that removes the user's rows.
- Done when: someone can sign up, save an M1025, see it on its variant page, and delete their account.

### 3. Forum
- Categories to start: General, Maintenance and repair, Parts, Restoration and paint, Buying and selling (rules only, no listings yet), Site feedback.
- Threads and replies in plain text with links. Image uploads come later, once moderation is proven.
- "Discuss" links from variant pages, manual sections and procedures. A thread can be tied to one of them and shows on its page.
- Public thread pages are server-rendered and cached, with their own titles, descriptions, canonical URLs and sitemap entries.
- Moderation from day one:
  - Report button and a moderator queue.
  - Lock, hide and delete for moderators.
  - Rate limits per user and IP.
  - New accounts' first posts held for review.
- Email notifications for replies, opt-in, through a transactional email service.
- Tables: `threads`, `posts`, `reports`, `subscriptions`.
- Done when: a signed-in user can start a thread from a procedure page, another can reply, and a report reaches the moderator queue.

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
| Database | Supabase (Postgres plus storage) | One service gives Postgres and file storage for forum images later. It accepts Clerk sign-ins directly, and it was already the plan. Neon plus Vercel Blob is the alternative. |
| Sign-in | Clerk | Already planned. Its sign-in screens can be styled to the site, and it can act as the MCP OAuth server for phase 4. Supabase Auth would mean one fewer service, but needs more work for MCP OAuth. |
| Forum | Build it in the app | It matches the site's look, sits on the same domain for search engines, and links straight into manuals and variants. Hosted Discourse is faster to launch, but it is a separate site with its own look and a monthly fee. |
| Order | MCP first, then accounts, then forum | MCP needs no new services and has no moderation burden. Accounts must exist before the forum. |
| Forum images | Later | Uploads bring storage cost, moderation and copyright questions. Links first. |
| Moderators | Owner only at launch | Add trusted members once traffic needs it. |

## Costs to watch

- **Vercel:** server routes count toward function usage. Forum pages are cached, so most views do not run a function.
- **Upstash:** presence and MCP rate limits.
- **Clerk and Supabase:** both have free tiers sized for a small community. Check current limits when signing up.
- **Email:** transactional email is free at low volume with most providers.
