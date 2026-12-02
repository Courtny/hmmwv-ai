# Handoff for Claude Code: capture kit follow-ups

Context: the manual capture kit lives in `tools/capture-kit/` (see the "Manual capture kit" section of CLAUDE.md). This session added an unattended vectorize stage (commit 83e1474, unpushed along with 2b714f4 and b550ee4). The remaining items need your Mac, because the Claude cloud session only had a Linux VM with Python 3.10 and no macOS Vision.

## 1. Test ingest on the RPSTL traces (do first)
A two-figure test capture is at `~/Documents/rpstl-mini/tm-9-2815-237-34p/` (p016-img01 and p124-img01, each with a .png and a potrace-made .svg in `images/`, plus manifest.json and pages/).
- Run: `.venv/bin/python scripts/tm_diagrams.py prep ~/Documents/rpstl-mini --with-callouts`, put the two SVGs into the `out/` folder prep reports under `work/diagrams/tm-9-2815-237-34p/`, then `ingest ~/Documents/rpstl-mini` and `review`.
- Check: the SVGs pass ingest's checks (aspect ratio, two colours, white background). They are one white rect plus one black evenodd path, viewBox equals the PNG pixel size (p016 is 2026x2477, p124 is smaller).
- Expect: p016 has a bracket box "1 -> 2 thru 6" and `*a` footnote markers, p124 has a bracket "4 -> 5 thru 11" and 20 numbered callouts. See how the ring detector and OCR handle them. Fix `tm_diagrams.py` if the SVGs or those marks break it.
- Note: the repo uses Python 3.12 syntax (nested same-quote f-strings), so use the repo `.venv`.

## 2. Tidy up
- Delete `~/Documents/rpstl-mini/` once the test is done.
- `git push` the three unpushed commits on `tm-diagram-tool` (ask first).

## 3. Refresh the Project copy of the kit
The HMMWV.ai Project doc `capture-kit/kit.txt` is stale (no vectorize). Rebuild it from `tools/capture-kit/` and `project_write` it. Bundle format: first two lines are a title comment and the one-line unpack command, then each file as `=== FILE name ===` followed by its contents, files sorted by name (18 files including vectorize.py). Read the old Project doc first and keep its header lines.

## 4. Open items from the RPSTL run (only if asked)
- Printed folio detection fails on RPSTL (139 of 164 pages undetected), in `extract.py` `printed_page()`.
- `scripts/import_manual.py` expects numbered paragraphs, so it needs a parts-list layout (illustration plate plus parts table) for RPSTL manuals.
- 10 RPSTL figures are flagged needs_review (mostly `*a`/`*b` markers with no nomenclature).
