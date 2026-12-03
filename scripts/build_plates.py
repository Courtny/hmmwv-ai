"""Build the interactive plates of a parts manual (RPSTL) from its reviewed diagrams.

Each illustration plate with a traced SVG and reviewed callouts becomes a diagram the work
package page shows beside its parts list: tapping a callout finds the item's rows in the list,
and a row finds its callout. The key names come from the parts list (the capture's figure key).

Reads:  data/manuals/<tm>.json          (scripts/import_manual.py)
        diagrams/<tm>/<id>.json         (reviewed callouts, scripts/tm_diagrams.py)
        assets/diagrams/<tm>-<id>-*.svg (emitted traces)
Writes: data/manuals/<tm>-plates.json

Usage:  .venv/bin/python scripts/build_plates.py tm-9-2815-237-34p
        .venv/bin/python scripts/build_plates.py tm-9-2320-280-24p-1 --max-missing 0.25

--max-missing F publishes a plate whose detected callouts are all confirmed but which misses up to
F of its key (used for the figure/item RPSTLs, whose plates were not reviewed one by one); the
items without a callout are listed in the plate's notes.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from build_procedures import diagram  # noqa: E402
from tmdiagrams.capture import manual_number  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("tm")
    ap.add_argument("--max-missing", type=float, default=0.0)
    a = ap.parse_args()
    tm = a.tm
    data = json.loads((ROOT / "data" / "manuals" / f"{tm}.json").read_text())
    credit = f"US Army technical manual {manual_number(tm)}"
    plates, skipped = [], []
    # A manual that is not all parts list prints its plates in one appendix (TB 13&P: Appendix E).
    parts_figs = None if data.get("layout") == "parts" else {
        b["id"] for s in data["sections"] if s["kind"] == "appendix" and s["id"] == "E" for b in s["blocks"] if b["t"] == "fig"}
    for p in sorted((ROOT / "diagrams" / tm).glob("*.json")):
        reviewed = json.loads(p.read_text())
        fid = reviewed["id"]
        if parts_figs is not None and fid not in parts_figs:
            continue
        unsure = [r for r in reviewed["rings"] if r.get("confidence", 0) < 0.95]
        missing = reviewed.get("missing") or []
        if unsure or len(missing) > a.max_missing * len(reviewed["key"]):
            skipped.append(f"{fid} (review not finished)")
            continue
        d = diagram(tm, fid, reviewed, data["figures"].get(fid, {}), credit)
        if not d:
            skipped.append(f"{fid} (no emitted trace)")
            continue
        # Keep every key entry, also items the plate names only in a bracket, so the list matches.
        labels = {str(c["n"]): c.get("label") for c in reviewed["key"]}
        d["parts"] = [{"n": n, "name": labels[n] or f"Item {n}"} for n in labels]
        d["notes"] = list(reviewed.get("review_notes") or [])
        if missing:
            items = ", ".join(missing)
            d["notes"].append(f"No callout was found on the plate for item{'s' if len(missing) > 1 else ''} {items}.")
        plates.append(d)
    out = ROOT / "data" / "manuals" / f"{tm}-plates.json"
    out.write_text(json.dumps({"manual": tm, "plates": plates}, indent=1) + "\n")
    print(f"{len(plates)} plates -> {out.relative_to(ROOT)}")
    for s in skipped:
        print("  skipped", s)


if __name__ == "__main__":
    main()
