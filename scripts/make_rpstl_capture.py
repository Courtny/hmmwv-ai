#!/usr/bin/env python3
"""Make a capture-style folder (manifest.json + PNG plates) from an RPSTL imported by
scripts/import_rpstl_figures.py, so scripts/tm_diagrams.py can find and trace the callouts.

  .venv/bin/python scripts/make_rpstl_capture.py tm-9-2320-280-24p-1

Writes work/captures/<tm>/ (git ignored). Each plate's key is its figure's parts list: item
number and the description as printed, without the usable on codes.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import cv2

ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    tm = sys.argv[1]
    data = json.loads((ROOT / "data" / "manuals" / f"{tm}.json").read_text())
    out = ROOT / "work" / "captures" / tm
    (out / "images").mkdir(parents=True, exist_ok=True)
    manifest = []
    for s in data["sections"]:
        if s["kind"] != "wp":
            continue
        key: list[dict] = []
        seen: set[str] = set()
        for b in s["blocks"]:
            if b["t"] != "tbl":
                continue
            for r in data["tables"][b["key"]]["rows"]:
                c = r.get("cells")
                if not c or len(c) < 7:
                    continue
                n = c[0].strip().lstrip("*")
                if not n or n in seen:
                    continue
                seen.add(n)
                label = re.split(r"\s+UOC:", c[5])[0].strip()
                key.append({"n": n, "label": label})
        for b in s["blocks"]:
            if b["t"] != "fig":
                continue
            f = data["figures"][b["id"]]
            img = cv2.imread(str(ROOT / "public" / f["image"]), cv2.IMREAD_UNCHANGED)
            if img is None:
                print("unreadable", b["id"])
                continue
            cv2.imwrite(str(out / "images" / f"{b['id']}.png"), img)
            manifest.append({
                "id": b["id"], "type": "figure", "file": f"images/{b['id']}.png", "pdf_page": f["page"],
                "printed_page": f.get("printed_page"), "kind": f["kind"], "caption": f["caption"], "alt": f["alt"],
                "callouts": key, "size_px": [img.shape[1], img.shape[0]], "needs_review": False,
            })
    (out / "manifest.json").write_text(json.dumps(manifest, indent=1))
    print(f"{len(manifest)} plates -> {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
