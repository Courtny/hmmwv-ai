#!/usr/bin/env python3
"""Print the plates of a figure/item RPSTL that build_plates.py --max-missing would publish.

  .venv/bin/python scripts/tm_diagrams.py emit work/captures/<tm> --force \\
      --ids $(.venv/bin/python scripts/rpstl_plate_ids.py <tm> 0.25)
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
tm, limit = sys.argv[1], float(sys.argv[2])
for p in sorted((ROOT / "diagrams" / tm).glob("*.json")):
    r = json.loads(p.read_text())
    rings = [x for x in r["rings"] if x.get("n")]
    if not rings or any(x.get("confidence", 0) < 0.95 for x in r["rings"]):
        continue
    if len(r.get("missing") or []) <= limit * len(r["key"]) and not r.get("svg_problems"):
        print(r["id"])
