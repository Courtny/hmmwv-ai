# To-do

- TB 9-2320-335-13&P: 43 figures are still flagged in the capture's review.md (`review.md` in the capture folder, which is not in the repository): unnamed or low-confidence callouts, and a few crops with a stray rule or a corner of the next panel (p026-img03, p033-img01, p113-img01, p329-img02). Its 46 Appendix E plates are not traced yet (no interactive plates, no procedures).

## Follow-ups
- Troubleshooting pages were checked against the TM 9-2320-280-20-1 PDF (wires, trouble codes, test charts). Once that manual is imported, turn M998_SOURCE in lib/wires.ts into links. M1151/M1152/M1165 wiring is unchecked. Nobody has walked the checks on a truck yet; update the line on the symptom pages when someone has.
- New manuals (captured Dec 2026, captures in ~/Documents/hmmwv-captures/): TM 9-2320-387-10, TM 9-2320-280-10, their -10-HR hand receipts and TM 9-2320-356-BD are imported. Open: 50 + 36 figures flagged needs_review in the 387-10 and 280-10 reviews; some section titles carry OCR slips ("Heater operation 1", "Ml 114"); hand receipts keep one row per printed line (merge per item if wanted).
- TM 55-2320-280-14 (transportability) is captured and built but not in the repo: its text carries no distribution statement, so confirm it is releasable before importing. Its paragraphs are flattened into one text run, so the importer makes a single section.
- Not captured yet (downloaded to ~/Documents/hmmwv-captures/): TM 9-2320-280-20-1/-2/-3, TM 9-2320-280-34, TM 9-2320-387-24-1 (1,000+ pages each, 40-85% of pages have a text layer; the -20-1 volume needs OCR for the rest).
- TM 9-2320-280-24P-1/-2 are imported with scripts/import_rpstl_figures.py (older figure/item RPSTL layout, read straight from the PDF). Plates are traced with clickable callouts where detection found at least three quarters of the key (scripts/make_rpstl_capture.py, then tm_diagrams.py prep/ingest/emit and build_plates.py --max-missing 0.25); the rest are plain scans and none were reviewed by hand, so a misread callout is possible. Open: Marine Corps SMR table in the front matter is flat text; kit contents sit inside the description cell; the "*" change marker beside item numbers is dropped; DA 2028 forms pages are omitted.
- Check the four draft procedures (noindex) and decide whether to publish them: fuel injection pump repair cleaning (2-32 b), fan drive repair cleaning (2-40 b), 2-20 b and 2-31 b inspection. Their steps name parts the matched figures only partly show.
- Para. 2-15 f (water crossover removal) has no procedure: the capture placed the wrong figure under it. 19 other subsections with steps have no traced figure near them, so they have no procedure (their steps stay on the manual pages).
- Most procedure titles are long printed paragraph names; consider shorter display names.
- Keep the TM capture somewhere permanent (the importer and the diagram tool read it; the unzipped copy used so far was temporary).
- After the next deploy, check the `/procedures/` redirects in vercel.json (they cannot be tested on the static preview).
- After the next deploy, submit the sitemap in Google Search Console and Bing Webmaster Tools, and request indexing for /manuals/.
- Shorten the 17 manual page titles over 70 characters (long printed paragraph names) if Search Console shows them truncated.
- 98 photo share images are under 600 px wide (scan resolution); consider a framed share card for those photos.
- Stitch the 10 spread photos.
- Chapter structure and timeline from the book's contents page.
- Replace the placeholder brand name.

## MCP server (planned)
Let people connect ChatGPT or Claude to the site's data by pasting one URL into the connector settings.

Phase 1: free, no account
- Public, read-only, no sign-in. Setup is pasting `https://hmmwv.ai/mcp` into Claude's custom connectors or ChatGPT's connector settings.
- Tools: `search` (manuals, procedures, variants), `get_page` (a manual section or procedure by ID), `lookup_part` (stock number, part number or CAGE code: matching manuals, figures and DLA data). Each takes an optional `variant` (e.g. `M1097A2`) so a saved vehicle can fill it in later without changing the tools.
- Every result returns its hmmwv.ai URL, and image credits with any image. Label DLA data as DLA's; keep printed values as printed.
- Data: TMs and DLA data only. Keep the scanned-book content and photos out (not ours to redistribute), apart from links.
- Hosting: run it apart from the static site in the second Vercel project `hmmwv-api` (`services/api/` in this repo, shared with visitor presence, see docs/visitor-presence.md), reading the same data/*.json at build time, so `output: "export"` stays. Rewrite `/mcp` on hmmwv.ai to it. Not on CANIS-88 (its functions can read the Discord and archive secrets). Rate-limit per IP and cache responses.
- Open source the server code.
- A "Use with Claude / ChatGPT" page with the URL, a copy button and where to paste it in each app.
- Later: list it in Claude's and ChatGPT's connector directories.

Phase 2: optional accounts (with the forum)
- Reuse the forum's Clerk login; nothing personal is worth signing in for before then. Anonymous access to the Phase 1 tools stays.
- Signed-in extras: saved vehicles (fill in `variant`), notes and maintenance logs, higher rate limits.
- A paid "supporter" tier could go here. Never paywall the reference data.

## Reviews
- Check the three hand-written procedures against the PDF: water crossover (para. 2-39, page 2-147) and fan drive disassembly and assembly (para. 2-40, pages 2-148 and 2-152). Steps were transcribed by the capture and three punctuation slips fixed by hand.
- Spot-check the 88 generated procedures, especially which figure each step is tied to in the long ones (2-32 fuel injection pump repair: 69, 61 and 95 steps). Step text is as captured, so notes printed mid-step ("NOT E If unable...") and merged sub-steps show up as printed.
- TM capture callout keys fixed in the reviewed callouts (`diagrams/tm-9-2815-237-34/`), not in the capture: swapped keys on p080 and p197, neighbouring figures' numbers on p044, p064 and p123, the p082 key that stops at 17. The capture itself still has them wrong.
- "INITIAL SETUP" boxes and other pipe rows on the manual pages come from the PDF text layer and were not checked; some cells run together. The 36 transcribed tables were checked during capture.
- Section II of chapter 2 ("Service upon receipt") has no heading in the capture, so para. 2-5 is listed under Section I.
- Para. 2-13.1 shows printed page "2" for its first page (the capture's page number reading).
- The 6 low-confidence photo caption pairings (`needs_review` in content.json).
- 2 photo ImageObjects without a credit (p160-img02, p160-img03).
