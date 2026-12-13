#!/usr/bin/env python3
"""Split paragraphs whose boxed headings an older import missed, in an imported manual.

  python3 scripts/split_boxed_headings.py --id tm-9-2320-387-24-1 [--dry-run]

Some manuals print each troubleshooting paragraph heading in a ruled box. The PDF text layer
reads the box sides as "1", "I" or "|" ("1 2-45. DCA TROUBLESHOOTING | I"), so the importer
took the heading for a table row and ran the paragraph into the one before it (2-45 DCA
troubleshooting sat inside 2-44 Winch system tests). scripts/import_manual.py now reads these
headings (boxed_heading); this script applies the same split to data/manuals/<tm>.json when
the capture is not at hand, so the manual need not be re-imported. Re-importing from the
capture gives the same sections. Running it twice changes nothing.

Text stays as captured. The heading block becomes the section title; body text the text
layer ran onto the heading line stays as a paragraph.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from import_manual import boxed_heading, sentence_case, slugify  # noqa: E402


def heading_of(block: dict) -> tuple[str, str, str] | None:
    if block["t"] == "rows" and len(block["rows"]) == 1:
        return boxed_heading(" | ".join(block["rows"][0]))
    if block["t"] == "p":
        return boxed_heading(block["text"])
    return None


def printed_range(u: dict) -> list[str] | None:
    printed = [x["printed"] for x in u["blocks"] if x["t"] == "page" and x["printed"]]
    printed = [x for x in printed if re.match(r"^[A-Z\d]+-[\d.]+$", x)]
    return [printed[0], printed[-1]] if printed else None


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--id", required=True)
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    path = ROOT / "data" / "manuals" / f"{a.id}.json"
    d = json.loads(path.read_text())
    units = d["sections"]
    ids = {u.get("id") for u in units if u["kind"] == "para"}
    out: list[dict] = []
    changes = []
    for i, u in enumerate(units):
        if u["kind"] != "para":
            out.append(u)
            continue
        cur = u
        out.append(cur)
        blocks, cur["blocks"] = u["blocks"], []
        page = None
        for j, b in enumerate(blocks):
            if b["t"] == "page":
                page = b
            h = heading_of(b)
            if h and h[0] != cur["id"] and h[0].split("-")[0] == cur["id"].split("-")[0]:
                pid, title, rest = h
                # The page marker and running head ("TM 9-2320-387-24-1") printed above the heading go with it;
                # a heading lower on a page opens its section with that page's marker, as the importer does.
                k = len(cur["blocks"])
                while k and cur["blocks"][k - 1]["t"] == "p" and len(cur["blocks"][k - 1]["text"]) < 40 and len(cur["blocks"]) - k < 2:
                    k -= 1
                if k and cur["blocks"][k - 1]["t"] == "page":
                    carry = cur["blocks"][k - 1:]
                    del cur["blocks"][k - 1:]
                else:
                    carry = [dict(page)] if page else []
                nxt = units[i + 1] if i + 1 < len(units) else None
                if pid in ids:
                    # The paragraph's own section starts on a later page: its first page goes in front of it.
                    if not (nxt and nxt.get("id") == pid):
                        cur["blocks"] += carry + [b]
                        continue
                    nxt["blocks"][:0] = carry + ([{"t": "p", "text": rest}] if rest else []) + blocks[j + 1:]
                    changes.append(f"{u['id']}: page(s) moved to the start of {pid}")
                    cur = None
                    break
                nice = sentence_case(title)
                cur = {"blocks": carry + ([{"t": "p", "text": rest}] if rest else []), "pages": [],
                       "slug": f"{pid}-{slugify(nice)}"[:80].rstrip("-"), "kind": "para", "id": pid,
                       "chapter": u["chapter"], "section": u["section"], "title": nice, "printed": None,
                       "code": None}
                ids.add(pid)
                out.append(cur)
                changes.append(f"{u['id']}: split off {pid} {nice}")
                continue
            cur["blocks"].append(b)
    for u in out:
        if u["kind"] == "para":
            u["pages"] = [x["pdf"] for x in u["blocks"] if x["t"] == "page"]
            u["printed"] = printed_range(u)
    print("\n".join(changes) or "nothing to split")
    if changes and not a.dry_run:
        d["sections"] = out
        path.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
