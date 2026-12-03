#!/usr/bin/env python3
"""Import an older "figure / item" repair parts list (TM 9-2320-280-24P-1 and -2) straight from its PDF.

These books print one plate per figure (a single raster image) followed by fixed-width parts list pages:
item, SMR code, NSN, CAGEC, part number, description with UOC, quantity. There is no capture step: the text
layer is parsed by column position, each plate is cut out of its page, and the result is written in the same
"parts" layout that scripts/import_manual.py writes (data/manuals/<id>.json, public/manuals/<id>/).

    .venv/bin/python scripts/import_rpstl_figures.py --pdf PDF --id tm-9-2320-280-24p-1 --pdf-name NAME.pdf

Table values stay as printed. Dot leaders after a description are print filler and are dropped, as is the
"*" change marker beside an item number. Do not hand-edit the output; re-run this script.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from pathlib import Path

import cv2
import numpy as np
import pymupdf

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_manual import render_cover, slugify  # noqa: E402

pymupdf.TOOLS.mupdf_display_errors(False)

COLUMNS = ["Item no", "SMR code", "NSN", "CAGEC", "Part number", "Description and usable on codes (UOC)", "Qty"]
# x0 ranges (points) of the printed columns
X_ITEM, X_SMR, X_NSN, X_CAGE, X_PN, X_DESC, X_QTY = 28, 62, 98, 183, 219, 321, 548
FOOT = re.compile(r"^\d+[A-Z]?-\d+$")
ACRONYMS = {"CTIS", "HMMWV", "NBC", "PTO", "ABS", "GPS", "MRC", "TOW", "RPSTL", "AC", "DC", "LCD", "LED", "UOC", "CAGEC", "II", "III", "IV"}


def sentence(s: str) -> str:
    """Sentence case for headings printed in capitals; keeps acronyms, tokens with digits and vowelless words."""
    out = []
    for i, w in enumerate(s.split()):
        core = re.sub(r"[^A-Za-z0-9]", "", w)
        if core in ACRONYMS or any(c.isdigit() for c in core) or (len(core) > 1 and not re.search(r"[AEIOUY]", core)):
            out.append(w)
        else:
            out.append(w.capitalize() if i == 0 else w.lower())
    return " ".join(out)


STD_HEAD = [41, 77, 119, 203, 269, 413, 551]  # x0 of the column numbers (1) to (7) on a standard page


def page_fit(page: pymupdf.Page) -> tuple[float, float, float]:
    """Some pages are scanned a little smaller: fit x = a * standard + b from the (1) to (7) heads. Returns a, b, y of QTY."""
    found = {}
    qty_y = 74.0
    for x0, y0, x1, y1, t, *_ in page.get_text("words"):
        if y0 < 70 and re.fullmatch(r"\(\d\)", t) and t[1] in "1234567":
            found[int(t[1]) - 1] = x0
        if t == "QTY" and y0 < 100:
            qty_y = y0
    if len(found) < 5:
        return 1.0, 0.0, qty_y
    xs = np.array([STD_HEAD[i] for i in found])
    ys = np.array([found[i] for i in found])
    a, b = np.polyfit(xs, ys, 1)
    return float(a), float(b), qty_y


def lines_of(page: pymupdf.Page, fit=(1.0, 0.0, 74.0)) -> list[dict]:
    """Words grouped into lines by baseline; each line: y and words [(x0, x1, text)] left to right.
    x is mapped back to the standard page so the column limits below hold on every page."""
    rows: dict[int, list] = {}
    keys: list[int] = []
    a, b, _ = fit
    for x0, y0, x1, y1, t, *_ in page.get_text("words"):
        x0, x1 = (x0 - b) / a, (x1 - b) / a
        k = next((k for k in keys if abs(k - y0) <= 3), None)
        if k is None:
            k = round(y0)
            keys.append(k)
            rows[k] = []
        rows[k].append((x0, x1, t))
    return [{"y": k, "words": sorted(rows[k])} for k in sorted(rows)]


def col(words, lo, hi):
    return [t for x0, _, t in words if lo <= x0 < hi]


def first_foot_ok(ws):
    return len(ws) == 1


def is_list_page(text: str) -> bool:
    return "ITEM" in text and "(UOC)" in text


def clean_desc(parts: list[str]) -> str:
    s = " ".join(p for p in parts if p)
    s = re.sub(r"\s*\.{2,}\s*$", "", s)
    return re.sub(r"\s{2,}", " ", s).strip()


class Fig:
    def __init__(self, label: str, group: str, sub: str, title: str):
        self.label, self.group, self.sub, self.title = label, group, sub, title
        self.rows: list[dict] = []
        self.plates: list[int] = []
        self.pages: dict[int, str | None] = {}
        self.ended = False


def parse_figures(doc: pymupdf.Document, first: int, last: int):
    figs: list[Fig] = []
    warn: list[str] = []
    cur: Fig | None = None
    pending: list[int] = []
    group = sub = last_head = ""
    group_names: dict[str, str] = {}
    header: dict | None = None  # label + title parts, waiting for its first row
    row: dict | None = None

    def flush():
        nonlocal row
        if row and cur is not None:
            desc = clean_desc(row["desc"])
            if row["uoc"]:
                desc = (desc + " " + " ".join(row["uoc"])).strip()
            cur.rows.append({"cells": [row["item"], row["smr"], row["nsn"], row["cagec"], row["pn"], desc, row["qty"]],
                             "source_id": f"p{row['page']:03d}-tbl01", "page": row["page"]})
        row = None

    for pno in range(first, last + 1):
        page = doc[pno]
        text = page.get_text()
        if not is_list_page(text):
            big = [i for i in page.get_image_info() if (i["bbox"][2] - i["bbox"][0]) * (i["bbox"][3] - i["bbox"][1]) > 60000]
            if big and len(text.strip()) < 700:
                (cur.plates if cur is not None and not cur.ended else pending).append(pno)
            continue
        foot = None
        touched: list[Fig] = [cur] if cur is not None else []
        fit = page_fit(page)
        qty_y = fit[2]
        for ln in lines_of(page, fit):
            ws, y = ln["words"], ln["y"]
            txt = " ".join(t for _, _, t in ws)
            if y <= qty_y + 3:
                continue  # running head and column headings
            if FOOT.match(txt.strip()) and first_foot_ok(ws):
                foot = txt.strip()
                continue
            if y > page.rect.height * 0.871 and not txt.startswith("END OF FIGURE") or re.match(r"^(ITEM SMR PART|NO CODE NSN|\(1\) \(2\))", txt):
                continue
            toks = [(x0, t) for x0, _, t in ws]
            smr_t = [t for x0, t in toks if X_ITEM + 20 <= x0 < X_NSN and re.fullmatch(r"[A-Z][A-Z0-9]{4}", t)]
            raw_item = "".join(t for x0, t in toks if X_ITEM <= x0 < X_SMR + 4 and t not in smr_t).lstrip("*")
            if smr_t and (raw_item == "" or re.fullmatch(r"\d+[A-Z]?|KIT", raw_item)):
                item = raw_item  # "" for a kit component or alternate printed without an item number
            else:
                item = None
            first_x = ws[0][0]
            if item is not None:
                flush()
                if header is not None:  # first row of a new figure
                    cur = Fig(header["label"], group, sub, " ".join(header["title"]).strip())
                    cur.plates, pending = pending, []
                    figs.append(cur)
                    touched.append(cur)
                    header = None
                if cur is None:
                    warn.append(f"p{pno + 1}: row before any figure")
                    continue
                left = [(x0, t) for x0, t in toks if x0 >= X_ITEM and (x0, t) != (0, "")]
                rest = [(x0, t) for x0, t in left if t not in smr_t and not (x0 < X_SMR + 4 and (t.lstrip("*") == raw_item or t == "*"))]
                nsn = cagec = ""
                if rest and re.fullmatch(r"\d{13}", rest[0][1]):
                    nsn, rest = rest[0][1], rest[1:]
                if rest and re.fullmatch(r"[0-9A-Z]{5}", rest[0][1]) and rest[0][0] < X_DESC - 40:
                    cagec, rest = rest[0][1], rest[1:]
                qty = ""
                if rest and rest[-1][0] >= X_QTY - 40 and re.fullmatch(r"\d+|REF|V", rest[-1][1]):
                    qty, rest = rest[-1][1], rest[:-1]
                pn = " ".join(t for x0, t in rest if x0 < X_DESC - 18)
                desc = " ".join(t for x0, t in rest if x0 >= X_DESC - 18)
                row = {"item": item, "smr": " ".join(smr_t), "nsn": nsn, "cagec": cagec, "pn": pn,
                       "desc": [desc], "uoc": [], "qty": qty, "page": pno, "inuoc": False}
                continue
            if txt.strip() == "DELETED":
                continue
            if txt.startswith("END OF FIGURE"):
                flush()
                if cur is not None:
                    cur.ended = True
                continue
            if txt.startswith("GROUP ") and first_x > 250:
                flush()
                g = txt[6:].strip()
                if re.match(r"^\d{4}\b", g):  # later pages print only the subgroup after GROUP
                    sub, last_head = g, "sub"
                    group = f"{g[:2]} {group_names.get(g[:2], '')}".strip()
                else:
                    gm = re.match(r"^(\d{2})\s+(.*)$", g)
                    if gm:
                        group_names[gm.group(1)] = gm.group(2)
                    group, sub, last_head = g, "", "group"
                continue
            if re.match(r"^\d{4}\s", txt) and first_x > 250 and header is None and row is None:
                sub, last_head = txt, "sub"
                continue
            m = re.match(r"^FIG\.\s+(\S+)\s*(.*)$", txt)
            if m and first_x > 250:
                flush()
                header = {"label": m.group(1), "title": [m.group(2)]}
                continue
            if header is not None and first_x >= 300:
                header["title"].append(txt)
                continue
            if header is None and row is None and first_x >= 300 and last_head:
                if last_head == "group":
                    group += " " + txt
                else:
                    sub += " " + txt
                continue
            if row is not None and first_x >= X_PN - 6:
                if first_x < 250:  # part number or CAGEC text that wrapped under its row
                    row["pn"] += "".join(t for x0, _, t in ws if X_PN - 6 <= x0 < 300)
                    ws = [w for w in ws if w[0] >= 300]
                    txt = " ".join(t for _, _, t in ws)
                    if not txt:
                        continue
                if row["inuoc"] or re.match(r"^U[O0]C:", txt):
                    row["inuoc"] = True
                    row["uoc"].append(txt)
                else:
                    row["desc"].append(txt)
                continue
            warn.append(f"p{pno + 1}: unplaced line {txt[:70]!r}")
        for f in touched:
            f.pages[pno] = foot
    return figs, warn



NSN_RE = re.compile(r"^\d{4}-\d{2}-\d{3}-\d{4}$")


def parse_indexes(doc: pymupdf.Document, pages: list[int]):
    """Section IV cross reference indexes: NSN (two columns per page, left then right) and part number."""
    nsn: list[dict] = []
    pnr: list[dict] = []
    for pno in pages:
        page = doc[pno]
        text = page.get_text()
        words = page.get_text("words")
        head = {t: x0 for x0, y0, x1, y1, t, *_ in words if y0 < 140}
        if "NATIONAL STOCK NUMBER INDEX" in text:
            stocks = sorted(x0 for x0, y0, x1, y1, t, *_ in words if t == "STOCK" and y0 < 140)
            mid = (stocks[1] - 5) if len(stocks) > 1 else 10000
            for lo, hi in ((0, mid), (mid, 10000)):
                ws = [w for w in words if lo <= w[0] < hi]
                rows: dict[int, list] = {}
                for x0, y0, x1, y1, t, *_ in ws:
                    k = next((k for k in rows if abs(k - y0) <= 3), None)
                    rows.setdefault(round(y0) if k is None else k, []).append((x0, t))
                for k in sorted(rows):
                    toks = [t for _, t in sorted(rows[k])]
                    if len(toks) == 3 and NSN_RE.match(toks[0]):
                        nsn.append({"cells": toks, "source_id": f"p{pno:03d}-tbl01", "page": pno})
        elif "PART NUMBER INDEX" in text:
            xs = {t: x0 for x0, y0, x1, y1, t, *_ in words if y0 < 140 and t in ("CAGE", "PART", "STOCK", "FIGURE", "ITEM")}
            if len(xs) < 5:
                continue
            b = [xs["CAGE"] - 8, xs["PART"] - 8, xs["STOCK"] - 8, xs["FIGURE"] - 8, xs["ITEM"] - 12, 10000]
            rows = {}
            for x0, y0, x1, y1, t, *_ in words:
                if y0 < 125 or y0 > 700:
                    continue
                k = next((k for k in rows if abs(k - y0) <= 3), None)
                rows.setdefault(round(y0) if k is None else k, []).append((x0, t))
            for k in sorted(rows):
                cells = [" ".join(t for x0, t in sorted(rows[k]) if b[i] <= x0 < b[i + 1]) for i in range(5)]
                if not any(cells):
                    continue
                if not cells[0] and not cells[2] and not cells[3] and not cells[4] and cells[1] and pnr:
                    pnr[-1]["cells"][1] += cells[1]  # part number wrapped under its row
                    continue
                if re.match(r"^(SECTION|CROSS|PART NUMBER|CAGE|TM ?9)", cells[0] + " " + cells[1]) or "I-" in cells[1][:2]:
                    continue
                if cells[3] or cells[4]:
                    pnr.append({"cells": cells, "source_id": f"p{pno:03d}-tbl01", "page": pno})
    return nsn, pnr


def plate_image(page: pymupdf.Page) -> np.ndarray:
    big = max(page.get_image_info(), key=lambda i: (i["bbox"][2] - i["bbox"][0]) * (i["bbox"][3] - i["bbox"][1]))
    r = pymupdf.Rect(big["bbox"])
    dpi = min(260, max(100, big["width"] / (r.width / 72)))
    pix = page.get_pixmap(clip=r, dpi=dpi, colorspace=pymupdf.csGRAY, alpha=False)
    return np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width)


def para_blocks(page: pymupdf.Page) -> list[str]:
    out = []
    for x0, y0, x1, y1, t, *_ in page.get_text("blocks", sort=True):
        s = re.sub(r"\s+", " ", t).strip()
        if not s or y0 < 45 and re.match(r"^(SECTION [IV]+\.?\s*)?(TM ?9-2320-280-24P\S*( C0\d)?)?$", s):
            continue
        if y0 > 735 and len(s) < 12:
            continue
        out.append(s)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pdf", required=True)
    ap.add_argument("--id", required=True)
    ap.add_argument("--pdf-name", required=True)
    ap.add_argument("--dry", action="store_true", help="parse and report only")
    a = ap.parse_args()
    tm = a.id
    pdf = Path(a.pdf).expanduser()
    doc = pymupdf.open(pdf)
    n = len(doc)

    lst = [i for i in range(n) if is_list_page(doc[i].get_text())]
    first_list, last_list = lst[0], lst[-1]
    # plates sit before their list; start at the first plate page ahead of the first list page
    start = first_list
    while start > 0 and not is_list_page(doc[start - 1].get_text()) and doc[start - 1].get_image_info() and "Section II" in doc[start - 1].get_text():
        start -= 1
    figs, warn = parse_figures(doc, start, last_list)
    print(f"{len(figs)} figures, {sum(len(f.rows) for f in figs)} rows, {sum(len(f.plates) for f in figs)} plates, {len(warn)} warnings")
    for w in warn[:40]:
        print("  warn", w)
    no_plate = [f.label for f in figs if not f.plates]
    print("figures without a plate:", no_plate[:30], len(no_plate))
    empty = [f.label for f in figs if not f.rows]
    print("figures without rows:", empty[:30])
    labels = [f.label for f in figs]
    dup = {l for l in labels if labels.count(l) > 1}
    print("duplicate labels:", sorted(dup)[:20])
    if a.dry:
        return

    pub = ROOT / "public" / "manuals" / tm
    for sub_ in ("images", "thumbs", "tables"):
        if (pub / sub_).exists():
            shutil.rmtree(pub / sub_)
        (pub / sub_).mkdir(parents=True, exist_ok=True)
    for old in pub.glob("*.pdf"):
        old.unlink()
    shutil.copyfile(pdf, pub / a.pdf_name)
    cover = render_cover(pdf, pub)

    figures: dict[str, dict] = {}
    tables: dict[str, dict] = {}
    sections: list[dict] = []
    seen: dict[str, int] = {}

    def block_page(pno: int, printed: str | None):
        return {"t": "page", "pdf": pno, "printed": printed}

    def write_plate(pno: int, caption: str, alt: str, printed: str | None) -> str:
        fid = f"p{pno:03d}-img01"
        img = plate_image(doc[pno])
        h, w = img.shape
        cv2.imwrite(str(pub / "images" / f"{fid}.webp"), img, [cv2.IMWRITE_WEBP_QUALITY, 80])
        tw = 520
        th = max(1, round(h * tw / w))
        cv2.imwrite(str(pub / "thumbs" / f"{fid}.webp"), cv2.resize(img, (tw, th), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 75])
        figures[fid] = {"id": fid, "kind": "parts plate", "page": pno, "printed_page": printed, "caption": caption, "alt": alt,
                        "callouts": [], "width": w, "height": h, "needs_review": False,
                        "image": f"manuals/{tm}/images/{fid}.webp", "thumb": f"manuals/{tm}/thumbs/{fid}.webp", "paragraph": None}
        return fid

    # Front matter: cover text and Section I
    front_pages = [0]
    intro = [i for i in range(1, start) if re.search(r"SECTION I\b(?!I)", doc[i].get_text()[:200])]
    if intro:
        front_pages += list(range(intro[0], start))
    blocks = []
    for pno in front_pages:
        blocks.append(block_page(pno, None))
        for s in para_blocks(doc[pno]):
            blocks.append({"t": "p", "text": s})
    sections.append({"blocks": blocks, "pages": front_pages, "slug": "front-matter", "kind": "front", "id": None, "chapter": None,
                     "section": None, "title": "Front matter", "printed": None, "code": None})

    for f in figs:
        gm = re.match(r"^(\d+)\s+(.*)$", f.group)
        chapter = f"Group {gm.group(1)}. {sentence(gm.group(2))}" if gm else (sentence(f.group) or None)
        sm = re.match(r"^(\d{4})\s+(.*)$", f.sub)
        code = sm.group(1) if sm else None
        sect = f"{sm.group(1)} {sentence(sm.group(2))}" if sm else None
        title = sentence(f.title)
        slug = f"fig-{f.label.lower()}-{slugify(title)}"[:80].rstrip("-")
        k = seen.get(slug, 0)
        seen[slug] = k + 1
        if k:
            slug = f"{slug}-{k + 1}"
        blocks, pages = [], []
        foots = [v for _, v in sorted(f.pages.items()) if v]
        for i, pno in enumerate(f.plates):
            cap = f"Figure {f.label}. {title}" + (f" (sheet {i + 1} of {len(f.plates)})" if len(f.plates) > 1 else "")
            fid = write_plate(pno, cap, f"Parts plate for figure {f.label}: {title}.", None)
            blocks += [block_page(pno, None), {"t": "fig", "id": fid}]
            pages.append(pno)
        key = f"fig-{f.label}-parts"
        group_row = {"group": f"GROUP {f.group} {f.sub} FIG. {f.label} {f.title}".replace("  ", " "), "source_id": f"p{min(f.pages):03d}-tbl01" if f.pages else None, "page": min(f.pages) if f.pages else None}
        tables[key] = {"key": key, "title": title, "columns": COLUMNS, "rows": [group_row] + f.rows,
                       "pages": sorted(f.pages), "source_ids": [f"p{p:03d}-tbl01" for p in sorted(f.pages)], "crops": []}
        for i, (pno, foot) in enumerate(sorted(f.pages.items())):
            blocks.append(block_page(pno, foot))
            if i == 0:
                blocks.append({"t": "tbl", "id": f"p{pno:03d}-tbl01", "key": key})
            pages.append(pno)
        printed = [foots[0], foots[-1]] if foots else None
        sections.append({"blocks": blocks, "pages": pages, "slug": slug, "kind": "wp", "id": f.label, "label": f"Figure {f.label}",
                         "chapter": chapter, "section": sect, "title": f"Figure {f.label}. {title}", "printed": printed, "code": code})

    # Section IV cross reference indexes (Volume 2)
    idx_pages = [i for i in range(last_list + 1, n) if "CROSS REFERENCE INDEXES" in doc[i].get_text()]
    if idx_pages:
        nsn_rows, pn_rows = parse_indexes(doc, idx_pages)
        specs = [("nsn-index", "National stock number index", "NSN", ["Stock number", "Figure no", "Item no"], nsn_rows, "NATIONAL STOCK NUMBER INDEX"),
                 ("part-number-index", "Part number index", "PN", ["CAGE", "Part number", "Stock number", "Figure no", "Item no"], pn_rows, "PART NUMBER INDEX")]
        for key, title, sid, cols, rows, marker in specs:
            pgs = sorted({r["page"] for r in rows})
            tables[key] = {"key": key, "title": title, "columns": cols, "rows": rows, "pages": pgs,
                           "source_ids": [f"p{p:03d}-tbl01" for p in pgs], "crops": []}
            blocks = []
            for i, pno in enumerate(pgs):
                blocks.append(block_page(pno, None))
                if i == 0:
                    blocks.append({"t": "tbl", "id": f"p{pno:03d}-tbl01", "key": key})
            sections.append({"blocks": blocks, "pages": pgs, "slug": slugify(title), "kind": "wp", "id": sid, "label": title,
                             "chapter": "Cross reference indexes", "section": None, "title": title, "printed": None, "code": None})

    # Authentication page and forms: keep the signature page text only
    back_blocks, back_pages = [], []
    for pno in range(last_list + 1, n):
        t = doc[pno].get_text()
        if "By Order of the Secretary" in t:
            back_pages.append(pno)
            back_blocks.append(block_page(pno, None))
            back_blocks += [{"t": "p", "text": s} for s in para_blocks(doc[pno])]
    if back_blocks:
        sections.append({"blocks": back_blocks, "pages": back_pages, "slug": "forms-and-back-matter", "kind": "back", "id": None,
                         "chapter": None, "section": None, "title": "Authentication", "printed": None, "code": None})

    out = {"id": tm,
           "source": "Generated by scripts/import_rpstl_figures.py from the PDF text layer and plates. Do not hand-edit.",
           "pdf": {"file": f"manuals/{tm}/{a.pdf_name}", "bytes": (pub / a.pdf_name).stat().st_size, "pages": n},
           "cover": cover, "layout": "parts", "toc": {}, "sections": sections, "figures": figures, "tables": tables}
    dest = ROOT / "data" / "manuals" / f"{tm}.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"{dest.relative_to(ROOT)}: {len(sections)} sections, {len(figures)} figures, {len(tables)} tables, {dest.stat().st_size // 1000} kB")


if __name__ == "__main__":
    main()
