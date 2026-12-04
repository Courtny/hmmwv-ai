#!/usr/bin/env python3
"""Read each "INITIAL SETUP" box of a manual column by column.

  .venv/bin/python scripts/build_setup.py            # every manual in data/manuals
  .venv/bin/python scripts/build_setup.py --id <tm>  # one manual

The box is printed in two columns of underlined groups (Tools, Materials/Parts, Manual
References, ...). The page text capture reads straight across both, which mixes them up. This
reads the boxes from the PDF with their positions and writes data/manuals/<tm>-setup.json,
keyed by PDF page. lib/manualRepairs.ts swaps a box in for the captured lines only when both
hold exactly the same words. Words are kept as printed.
"""
from __future__ import annotations

import json
import sys
import re
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
SUB = "\u2003"  # marks an item listed under the one above
HEAD = re.compile(r"^INITIAL SETUP:?\)?$")  # one page prints a stray bracket


def lines_between(page, top: float, bottom: float, skip):
    """Visual lines of each column between two heights: [(y, x, text, bold)]."""
    middle = page.rect.width / 2 - 8
    spans = []
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            if line["bbox"] == skip:
                continue
            for s in line["spans"]:
                x, y = s["bbox"][0], s["origin"][1]
                if s["text"].strip() and top < s["bbox"][1] < bottom:
                    spans.append((int(x >= middle), y, x, s["text"], "Bold" in s["font"]))
    cols = [[], []]
    # Gather each line by height first, then order its pieces left to right: words set apart on one
    # line can sit a fraction of a point higher or lower than each other.
    for col, y, x, text, bold in sorted(spans, key=lambda s: (s[0], s[1])):
        found = cols[col]
        if found and y - found[-1][0] < 4:
            found[-1][1].append((x, text, bold))
        else:
            found.append((y, [(x, text, bold)]))
    result = []
    for found in cols:
        result.append([])
        for y, parts in found:
            parts.sort()
            text = " ".join(" ".join(t for _, t, _ in parts).split())
            result[-1].append((y, parts[0][0], text, all(b for _, _, b in parts)))
    return result


def unspace(s: str) -> str:
    """Rejoin the one word the text layer letter-spaced in these boxes."""
    return s.replace("C ondition", "Condition")


def groups(lines):
    """Underlined headings with their items; indented or run-on lines join the item above."""
    out = []
    for _, x, text, bold in lines:
        if bold:
            out.append({"title": text, "lines": []})
        else:
            if not out:
                out.append({"title": None, "lines": []})
            out[-1]["lines"].append((x, text))
    result = []
    for g in out:
        base = min((x for x, _ in g["lines"]), default=0)
        items: list[str] = []
        kit = False  # after "... consisting of:" each indented line is a part of the kit
        for x, text in g["lines"]:
            open_bracket = bool(items) and items[-1].count("(") > items[-1].count(")")
            run_on = items and (open_bracket or items[-1].endswith(",") or (not items[-1].endswith(".") and (text[:1].islower() or text[:1] == "(")))
            if kit and x > base + 4 and text[:1].isupper():
                items.append(SUB + text)
            elif items and (x > base + 4 or run_on):
                items[-1] += " " + text
            else:
                items.append(text)
                kit = text.endswith("consisting of:")
        result.append({"title": g["title"] and unspace(g["title"]), "items": items})
    return result


def horizontal_rules(page, width: float):
    """Heights of the rules at least this wide, whether drawn alone or inside a larger path."""
    for drawing in page.get_drawings():
        for item in drawing["items"]:
            if item[0] == "l":
                a, b = item[1], item[2]
                if abs(a.y - b.y) < 1 and abs(a.x - b.x) > width:
                    yield a.y
            elif item[0] == "re" and item[1].height < 2 and item[1].width > width:
                yield item[1].y0


def read_page(page):
    head = next((l for b in page.get_text("dict")["blocks"] for l in b.get("lines", [])
                 if HEAD.match("".join(s["text"] for s in l["spans"]).strip())), None)
    if head is None:
        return None
    # The right column can start level with the heading, a point or two higher.
    top = head["bbox"][1] - 6
    # The box closes with a rule across the page.
    rules = sorted(horizontal_rules(page, page.rect.width * 0.7))
    bottom = next((y for y in rules if y > top + 10), None)
    if bottom is None:
        return None
    cols = [groups(c) for c in lines_between(page, top, bottom, head["bbox"])]
    return {"heading": "".join(s["text"] for s in head["spans"]).strip(), "columns": cols} if any(cols) else None


def main() -> None:
    only = sys.argv[sys.argv.index("--id") + 1] if "--id" in sys.argv else None
    for path in sorted((ROOT / "data/manuals").glob("*.json")):
        if path.stem.endswith(("-plates", "-procedures", "-setup", "-lookup")) or (only and path.stem != only):
            continue
        manual = json.loads(path.read_text())
        doc = pymupdf.open(ROOT / "public" / manual["pdf"]["file"])
        boxes = {}
        for i, page in enumerate(doc, 1):
            box = read_page(page) if "INITIAL SETUP" in page.get_text() else None
            if box:
                boxes[str(i)] = box
        out = path.with_name(f"{path.stem}-setup.json")
        out.write_text(json.dumps(boxes, ensure_ascii=False, indent=1) + "\n")
        print(f"{path.stem}: {len(boxes)} setup boxes -> {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
