#!/usr/bin/env python3
import json, os, re, shutil, fitz
import os; PDF = os.environ["TM_PDF"]; OUT = os.environ.get("TM_OUT","out"); DPI = 300
doc = fitz.open(PDF)
M = json.load(open(f"{OUT}/manifest.json")); json.dump(M, open(f"{OUT}/manifest_before_adjudication.json", "w"), indent=1)
ACT = {e["pdf_page"]: e for e in json.load(open("adj/figure_actions.json"))["pages"]}
by = {}
for m in M: by.setdefault(m["pdf_page"], []).append(m)

def position(rc, W, H):
    return f"{'top' if rc.y0 < H/3 else 'middle' if rc.y0 < 2*H/3 else 'bottom'}-{'left' if rc.x0 < W/3 else 'right' if rc.x0 > W/2 else 'centre'}"

CALLOUT = r"\d{1,3}(\.\d{1,2})?|[A-Z]"      # no brackets: "(2)" is a step number in the text
BRACKET = r"\d{1,3},?|thru|THRU|and|AND|,"          # parts plate box "10 thru 28": keep whole
DIMENSION = r"\bmm\)|\bin\.\s*\(|^\d+\.\d+ IN\.|^\(\d+(\.\d+)?( MM\)?| mm\))?$"   # dimension text on a drawing: keep whole
LEGEND = r"PART OF ITEM|USED ON|\bITEM\b"            # plate footnotes: their digits are not callouts

def text_lines(page):
    lines = {}
    for w in page.get_text("words"):
        lines.setdefault((w[5], w[6]), []).append(w)
    return list(lines.values())

def bracket_line(line):
    t = [w[4].strip() for w in line]
    return all(re.fullmatch(BRACKET, x) for x in t) and any(x.lower() in ("thru", "and") for x in t)

def render(pno, rc, path, drop=(), limit=None):
    scratch = fitz.open(PDF); sp = scratch[pno]
    for xr in drop:                      # pictures that belong to other figures on the page
        try: sp.delete_image(xr)
        except Exception: pass
    rc = fitz.Rect(rc)
    for line in text_lines(sp):
        text = " ".join(w[4] for w in line)
        legend = re.search(LEGEND, text); whole = bracket_line(line) or re.search(DIMENSION, text)
        for w in line:
            wr = fitz.Rect(w[:4]); inside = (wr & rc).get_area() > 0.5 * wr.get_area()
            if inside and not legend and (whole or re.fullmatch(CALLOUT, w[4].strip())): continue
            sp.add_redact_annot(wr, fill=(1, 1, 1))
    sp.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE, graphics=fitz.PDF_REDACT_LINE_ART_NONE)
    W, H = sp.rect.width, sp.rect.height
    clip = fitz.Rect(max(0, rc.x0-3), max(0, rc.y0-3), min(W, rc.x1+3), min(H, rc.y1+3))
    if limit: clip &= fitz.Rect(limit)  # stop short of the panel dividers
    cp = sp.get_pixmap(dpi=DPI, clip=clip, colorspace=fitz.csGRAY); cp.save(path); scratch.close()
    return [cp.width, cp.height]

final = []
changed_pages = set(ACT)
for m in M:
    if m["pdf_page"] not in changed_pages: final.append(m)
log = []
for pg, e in sorted(ACT.items()):
    pno = pg - 1; W, H = doc[pno].rect.width, doc[pno].rect.height
    figs = {m["id"]: dict(m) for m in by.get(pg, [])}
    consumed = set(); newf = []; gone = {}
    for a in e["actions"]:
        op = a["op"]
        if op == "resize":
            figs[a["id"]]["bbox_pt"] = a["bbox_pt"]; figs[a["id"]].setdefault("notes", []).append("crop adjusted after audit adjudication: " + a.get("reason", ""))
        elif op == "exclude" and a["id"] not in figs:
            log.append(f"exclude {a['id']}: already left out by extraction (signature_pages)")
        elif op == "exclude":
            m = figs.pop(a["id"]); consumed.add(a["id"])
            r = fitz.Rect(m["bbox_pt"]); os.makedirs(f"{OUT}/excluded", exist_ok=True)
            if os.path.exists(f"{OUT}/{m['file']}"):  # gone already when build runs a second time
                shutil.copy(f"{OUT}/{m['file']}", f"{OUT}/excluded/{m['id']}-excluded.png")
            log.append(f"excluded {m['id']}: {a.get('reason','')}")
        elif op == "merge":
            ids = a["ids"]; base = figs[ids[0]]
            r = fitz.Rect(base["bbox_pt"])
            for i in ids[1:]:
                o = figs.pop(i); r |= fitz.Rect(o["bbox_pt"]); gone[i] = o.get("source_images", [])
                have = {(c["n"], c["label"]) for c in base["callouts"]}
                base["callouts"] += [c for c in o["callouts"] if (c["n"], c["label"]) not in have]
                base["notes"] += o.get("notes", [])
            base["source_images"] = base.get("source_images", []) + [x for i in ids[1:] for x in gone.get(i, [])]
            base["bbox_pt"] = [round(v, 1) for v in r]; base["notes"].append(f"merged {', '.join(ids)} after audit adjudication: {a.get('reason','')}")
            log.append(f"merged {ids}")
        elif op == "add":
            newf.append(dict(id=None, type="figure", pdf_page=pg, printed_page=(by[pg][0]["printed_page"] if pg in by else None), bbox_pt=a["bbox_pt"], page_pt=[W, H],
                             caption=a.get("caption") or None, caption_source="visual check", kind=a.get("kind"), alt=a.get("alt"),
                             callouts=[dict(n=str(c["n"]), label=c.get("label")) for c in a.get("callouts", [])], callout_confidence=0.8,
                             paragraph=None, subsection=None, figure_label=None, figure_title=None, source_images=[],
                             notes=["added after blind audit found a drawing the first extraction missed: " + a.get("reason", "")], confidence=0.8, needs_review=False))
            log.append(f"added on p{pg}")
    allf = list(figs.values()) + newf
    allf.sort(key=lambda m: (round(m["bbox_pt"][1] / 20), m["bbox_pt"][0]))
    # clear this page's old images, re-render all of its figures
    for old in by.get(pg, []):
        p = f"{OUT}/{old['file']}"
        if os.path.exists(p): os.remove(p)
    for k, m in enumerate(allf, 1):
        m["id"] = f"p{pg:03d}-img{k:02d}"; m["file"] = f"images/{m['id']}.png"
        m["size_px"] = render(pno, m["bbox_pt"], f"{OUT}/{m['file']}")
        rc = fitz.Rect(m["bbox_pt"]); m["position"] = position(rc, W, H); m["page_pt"] = [W, H]
        m["notes"] = list(dict.fromkeys(m.get("notes", [])))
        final.append(m)
final.sort(key=lambda m: (m["pdf_page"], m["id"]))

# Callout circles and their leaders are vector art that often lies outside the embedded picture.
# Grow each crop to take in the circles nearest to it, without crossing a panel divider.
def segment_hits(a, b, line):
    x0, y0, x1, y1 = line
    if y1 - y0 < 1:   # horizontal rule
        if (a[1] - y0) * (b[1] - y0) >= 0: return False
        x = a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]); return x0 <= x <= x1
    if (a[0] - x0) * (b[0] - x0) >= 0: return False
    y = a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0]); return y0 <= y <= y1

def grow(figs):
    pages = {}
    for m in figs:
        if m.get("type") != "table": pages.setdefault(m["pdf_page"], []).append(m)
    changed = 0
    for pg, ms in sorted(pages.items()):
        page = doc[pg - 1]; W, H = page.rect.width, page.rect.height
        D = page.get_drawings()
        rects = [d["rect"] for d in D]
        rules = [(r.x0, r.y0, r.x1, r.y1) for r in rects if min(r.width, r.height) < 1 and 150 < max(r.width, r.height)]
        circles = [d["rect"] for d in D if d["type"] == "s" and len(d["items"]) == 4 and all(i[0] == "c" for i in d["items"])
                   and 11 <= d["rect"].width <= 26 and 11 <= d["rect"].height <= 26]
        lines = text_lines(page)
        dec = [fitz.Rect(w[:4]) for l in lines for w in l if re.fullmatch(r"\d{1,3}\.\d{1,2}", w[4])
               or re.search(DIMENSION, " ".join(x[4] for x in l))]
        base = {id(m): fitz.Rect(m["bbox_pt"]) for m in ms}
        # a circle at the head of a line of text (clear of every picture) is a key in the text, not a callout
        def keyed(c):
            if any(c.intersects(r) for r in base.values()): return False
            row = [w for l in lines for w in l if w[0] >= c.x1 and w[1] < c.y1 and w[3] > c.y0]
            return any(w[0] - c.x1 < 30 and re.search(r"[A-Za-z]{3}", w[4]) for w in row) and any(re.search(r"[a-z]{3}|\u2013", w[4]) for w in row)
        circles = [c for c in circles if not keyed(c)]
        # a parts plate (one figure above a "Figure N." caption) prints bare numbers, not circles
        caps = [min(w[1] for w in l) for l in lines if re.match(r"Figure \d+\.", " ".join(w[4] for w in l)) and l[0][1] > H * 0.6]
        plate = len(ms) == 1 and caps and not circles
        extra = []
        if plate:
            o = base[id(ms[0])]
            top = max([y1 for x0, y0, x1, y1 in rules if x1 - x0 > 400 and y1 <= o.y0 + 4] or [60])
            band = fitz.Rect(0, top + 1, W, min(caps) - 2)
            for l in lines:
                if re.search(LEGEND, " ".join(w[4] for w in l)): continue
                extra += [fitz.Rect(w[:4]) for w in l if bracket_line(l) or re.fullmatch(r"\d{1,3}", w[4])]
            extra += [r for r in rects if r.width < 400 and r.height < 400]
            extra = [r for r in extra if r.y0 >= band.y0 and r.y1 <= band.y1 and r.x0 >= 36 and r.x1 <= W - 36]
        if not circles and not plate and not any(base[k].intersects(d) for k in base for d in dec): continue
        take = {id(m): [] for m in ms}
        for c in circles:
            p = ((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2); best = None
            for m in ms:
                r = base[id(m)]
                q = (min(max(p[0], r.x0), r.x1), min(max(p[1], r.y0), r.y1))
                d = ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5
                if d > 90 or any(segment_hits(p, q, l) for l in rules): continue
                key = (d, r.get_area())
                if best is None or key < best[0]: best = (key, m)
            if best: take[id(best[1])].append(c)
        for m in ms:
            r = fitz.Rect(base[id(m)])
            dims = [fitz.Rect(w[:4]) for l in lines if re.search(DIMENSION, " ".join(x[4] for x in l)) for w in l
                    if any(fitz.Rect(x[:4]).intersects(base[id(m)]) for x in l)]
            for c in take[id(m)] + extra + dims: r |= c
            grew = any(abs(u - v) >= 0.5 for u, v in zip(r, base[id(m)]))
            if not grew and not any(r.intersects(d) for d in dec): continue   # decimal callouts need a fresh render
            # clip limits: the nearest divider on each side of the original picture
            o = base[id(m)]; lim = fitz.Rect(0, 0, W, H); cx, cy = (o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2
            for x0, y0, x1, y1 in rules:
                if y1 - y0 < 1 and x0 <= cx <= x1:
                    if y0 <= o.y0 + 4: lim.y0 = max(lim.y0, y0 + 1)
                    if y0 >= o.y1 - 4: lim.y1 = min(lim.y1, y0 - 1)
                elif x1 - x0 < 1 and y0 <= cy <= y1:
                    if x0 <= o.x0 + 4: lim.x0 = max(lim.x0, x0 + 1)
                    if x0 >= o.x1 - 4: lim.x1 = min(lim.x1, x0 - 1)
            own = {s["xref"] for s in m.get("source_images", [])}
            others = {s["xref"] for n in ms if n is not m for s in n.get("source_images", [])} - own
            m["bbox_pt"] = [round(v, 1) for v in r]
            m["size_px"] = render(pg - 1, r, f"{OUT}/{m['file']}", drop=others if own else (), limit=lim)
            if grew: m.setdefault("notes", []).append("crop grown to include callout circles")
            changed += 1
    print("crops grown to include callouts:", changed)

grow(final)
# Optional adj/key_fixes.json: {"pNNN-imgKK": {"caption":..., "alt":..., "callouts":[{"n","label"}], "callout_confidence":0.9, "note":"..."}}
# keyed by the ids this script assigns. Use it after adjudication split a crop, so each figure lists only its own callouts.
if os.path.exists("adj/key_fixes.json"):
    KF = json.load(open("adj/key_fixes.json")); seen = set()
    for m in final:
        f = KF.get(m["id"])
        if not f: continue
        seen.add(m["id"])
        for k in ("caption", "alt", "callout_confidence"):
            if k in f: m[k] = f[k]
        if "callouts" in f: m["callouts"] = [dict(n=str(c["n"]), label=c.get("label")) for c in f["callouts"]]
        m.setdefault("notes", []).append("caption and key checked against the page after adjudication" + (": " + f["note"] if f.get("note") else ""))
    print("key fixes applied:", len(seen), "unmatched:", sorted(set(KF) - seen))
json.dump(final, open(f"{OUT}/manifest.json", "w"), indent=1)
print("\n".join(log)); print("figures now", len(final), "on", len({m['pdf_page'] for m in final}), "pages")
