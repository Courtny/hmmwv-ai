#!/usr/bin/env python3
"""Look up every part of a parts list in DLA's public logistics data (PUB LOG).

  python3 scripts/build_lookup.py                      # tm-9-2815-237-34p
  python3 scripts/build_lookup.py --id <tm> --zips <dir>

Needs CAGE.zip, REFERENCE.zip, MANAGEMENT.zip and HISTORY.zip from the FLIS Electronic Reading
Room (https://www.dla.mil/Information-Operations/FLIS-Data-Electronic-Reading-Room/), by default
in ~/Documents/hmmwv-captures/publog/zips. They are published monthly, run to about 720 MB and stay
outside the repo. The server refuses command line downloads, so fetch them in a browser.

Writes data/manuals/<id>-lookup.json: only the numbers the manual prints, plus the replacements DLA
names for them. Codes are kept as DLA publishes them; lib/partLookup.ts words them for the page.
"""
from __future__ import annotations

import argparse
import csv
import io
import json
import re
import zipfile
from datetime import date, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZIPS = Path.home() / "Documents/hmmwv-captures/publog/zips"
# Management phrases that tell someone ordering the part something: "when exhausted use" (F),
# discontinued (V, Z), replaces (G), substitute for (7).
PHRASES = {"F", "V", "Z", "G", "7"}
NSN = re.compile(r"\b(\d{4})-(\d{2})-(\d{3})-(\d{4})\b")


def lines(zips: Path, archive: str, name: str):
    """Header and then the raw lines of one table, streamed out of its ZIP."""
    with zipfile.ZipFile(zips / archive).open(name) as raw:
        text = io.TextIOWrapper(raw, encoding="latin-1", newline="")
        head = next(csv.reader([text.readline()]))
        for line in text:
            yield head, line


def by_niin(zips: Path, archive: str, name: str, want: set[str]):
    """Rows of a table whose first column is a wanted NIIN."""
    for head, line in lines(zips, archive, name):
        if line[1:10] in want:
            yield dict(zip(head, next(csv.reader([line]))))


def day(s: str) -> date:
    return datetime.strptime(s, "%d-%b-%Y").date()


def parts_rows(data: dict) -> list[dict]:
    out = []
    for t in data["tables"].values():
        cols = [c.lower() for c in t["columns"]]
        if cols[:5] != ["item no", "smr code", "nsn", "cagec", "part number"]:
            continue
        for r in t["rows"]:
            if c := r.get("cells"):
                out.append({"nsn": c[2], "cage": c[3], "pn": c[4]})
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--id", default="tm-9-2815-237-34p")
    ap.add_argument("--zips", type=Path, default=ZIPS)
    args = ap.parse_args()
    zips: Path = args.zips

    rows = parts_rows(json.loads((ROOT / f"data/manuals/{args.id}.json").read_text()))
    if not rows:
        raise SystemExit(f"No parts list rows in {args.id}")
    printed = {r["nsn"][4:] for r in rows if len(r["nsn"]) == 13}
    pairs = {(r["pn"], r["cage"]) for r in rows if r["pn"] and r["cage"]}
    today = date.today()

    print("Management phrases")
    phrases: dict[str, list] = {}
    replacements: set[str] = set()
    for p in by_niin(zips, "MANAGEMENT.zip", "V_FLIS_PHRASE.CSV", printed):
        if p["MOE"] != "DA" or p["PHRS_CD"] not in PHRASES:
            continue
        entry = [p["PHRS_CD"], p["PHRASE_STATEMENT"]]
        if entry not in phrases.setdefault(p["NIIN"], []):
            phrases[p["NIIN"]].append(entry)
        if p["PHRS_CD"] in ("F", "Z"):
            replacements |= {m[2] + m[3] + m[4] for m in NSN.finditer(p["PHRASE_STATEMENT"])}
    want = printed | replacements

    print("Army management data")
    army: dict[str, dict] = {}
    for m in by_niin(zips, "MANAGEMENT.zip", "V_FLIS_MANAGEMENT.CSV", want):
        if m["MOE"] != "DA" or day(m["EFFECTIVE_DATE"]) > today:
            continue
        n = m["NIIN"]
        if n not in army or day(m["EFFECTIVE_DATE"]) >= day(army[n]["effective"]):
            army[n] = {
                "aac": m["AAC"],
                "price": float(m["UNIT_PRICE"]) if m["UNIT_PRICE"].strip() else None,
                "unit": m["UI"],
                "effective": m["EFFECTIVE_DATE"],
            }

    print("Part numbers (the large one)")
    refs: dict[str, list] = {}
    loose: dict[tuple, list] = {}
    unlisted = {(r["pn"], r["cage"]) for r in rows if not r["nsn"]}
    for head, line in lines(zips, "REFERENCE.zip", "V_FLIS_PART.CSV"):
        mine = line[1:10] in want
        v = next(csv.reader([line]))
        pair = (v[1], v[2])
        if not mine and pair not in unlisted:
            continue
        x = dict(zip(head, v))
        entry = [x["PART_NUMBER"], x["CAGE_CODE"], x["RNCC"], x["RNVC"]]
        if mine and entry not in refs.setdefault(x["NIIN"], []):
            refs[x["NIIN"]].append(entry)
        if pair in unlisted and pair in pairs:
            hit = [x["NIIN"], x["RNCC"], x["RNVC"]]
            if hit not in loose.setdefault(pair, []):
                loose[pair].append(hit)

    print("Cancelled numbers")
    cancelled: dict[str, str] = {}
    for h in by_niin(zips, "HISTORY.zip", "V_ITEM_IDENTIFICATION_HISTORY.CSV", want):
        cancelled[h["NIIN"]] = h["NIIN_STATUS_CODE"]

    # Supply class of each replacement and possible match, to print its full stock number.
    classes = {m[2] + m[3] + m[4]: m[1] for ps in phrases.values() for p in ps for m in NSN.finditer(p[1])}
    classes |= {r["nsn"][4:]: r["nsn"][:4] for r in rows if len(r["nsn"]) == 13}
    unknown = {h[0] for hits in loose.values() for h in hits} - set(classes)
    for head, line in lines(zips, "HISTORY.zip", "P_HISTORY_PICK.CSV"):
        v = next(csv.reader([line]))
        if v[1] in unknown:
            classes[v[1]] = v[0]

    print("Companies")
    cages = {r["cage"] for r in rows if r["cage"]} | {e[1] for es in refs.values() for e in es}
    companies: dict[str, dict] = {}
    for head, line in lines(zips, "CAGE.zip", "P_CAGE.CSV"):
        code = line[1:6]
        if code in cages:
            x = dict(zip(head, next(csv.reader([line]))))
            companies[code] = {"name": x["COMPANY"], "city": x["CITY"], "state": x["STATE_PROVINCE"], "country": x["COUNTRY"], "status": x["CAGE_STATUS"]}

    published = zipfile.ZipFile(zips / "REFERENCE.zip").getinfo("V_FLIS_PART.CSV").date_time
    items = {}
    for n in sorted(want):
        item = {}
        if n in army:
            item["army"] = army[n]
        if n in refs:
            item["refs"] = sorted(refs[n])
        if n in phrases:
            item["phrases"] = sorted(phrases[n])
        if n in cancelled:
            item["cancelled"] = cancelled[n]
        if item:
            items[n] = {**({"fsc": classes[n]} if n in classes else {}), **item}
    out = {
        "manual": args.id,
        "source": "Generated by scripts/build_lookup.py from DLA PUB LOG. Do not hand-edit.",
        "published": f"{published[0]:04d}-{published[1]:02d}-{published[2]:02d}",
        "items": items,
        # Rows printed without a stock number that DLA lists under one, keyed "<part number>|<CAGE>".
        "possible": {f"{pn}|{cage}": [[classes.get(h[0], ""), *h] for h in sorted(hits)] for (pn, cage), hits in sorted(loose.items())},
        "companies": dict(sorted(companies.items())),
    }
    path = ROOT / f"data/manuals/{args.id}-lookup.json"
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    found = sum(n in items for n in printed)
    print(f"{path.relative_to(ROOT)}: {found} of {len(printed)} stock numbers found, "
          f"{len(replacements)} replacements, {len(out['possible'])} possible matches, {path.stat().st_size / 1e3:.0f} KB")


if __name__ == "__main__":
    main()
