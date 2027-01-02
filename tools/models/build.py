#!/usr/bin/env python3
"""Build the 3D assemblies. Usage: python3 tools/models/build.py [slug ...] [--step DIR] [--no-check]
For each tools/models/assemblies/<slug>.py this writes
  public/models/<slug>.json   triangles for the viewer: each part whole, cut in half, and the cut face
  data/models/<slug>.json     names, part numbers, steps and moves for the page
Part numbers, TM names and quantities are read from data/manuals, never typed in. A part number that is not in
the printed list for its item stops the build. --step also writes STEP and GLB files for other programs."""
import base64, importlib.util, json, pathlib, re, sys
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from cad import *

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parent.parent
MANUALS = {}


def manual(tm):
    if tm not in MANUALS:
        MANUALS[tm] = json.loads((ROOT / f"data/manuals/{tm}.json").read_text())
    return MANUALS[tm]


def printed(tm, fig, item, pn, use=None):
    """The printed row for an item. `use` picks the row whose text holds it, when one part number is printed twice."""
    m = manual(tm)
    s = next(s for s in m["sections"] if s["id"] == fig)
    rows = [r["cells"] for b in s["blocks"] if b["t"] == "tbl" for r in m["tables"][b["key"]]["rows"] if "cells" in r]
    hit = [r for r in rows if r[0] == str(item)]
    if not hit:
        raise SystemExit(f"{tm} figure {fig} has no item {item}")
    if pn:
        hit = [r for r in hit if r[4].replace(" ", "") == pn.replace(" ", "")]
        if not hit:
            raise SystemExit(f"{tm} figure {fig} item {item}: {pn} is not printed there")
    elif len({r[4] for r in hit}) > 1:
        raise SystemExit(f"{tm} figure {fig} item {item}: choose pn from {[(r[4], r[5][:60]) for r in hit]}")
    hit = [r for r in hit if use in r[5]] if use else hit
    if not hit:
        raise SystemExit(f"{tm} figure {fig} item {item}: no row says {use!r}")
    r = hit[0]
    tmname = re.split(r"\s+UOC:", r[5])[0].strip(" .")
    return dict(pn=r[4], nsn=r[2], tm=tmname, qty=r[6]), s["slug"]


def items(key, spec):
    """Part key -> (figure, item, suffix). '158:4b' is item 4 of figure 158, piece b."""
    fig, _, k = key.rpartition(":")
    m = re.match(r"(\d+)(.*)$", k)
    return fig or spec["figure"], int(m[1]), m[2]


def stages(m):
    """A move is [step, x, y, z] or a list of them; the viewer adds them up."""
    return m if isinstance(m[0], list) else [m]


def faces(shape, cut=None):
    P, N, CP, CN = [], [], [], []
    for f in shape.faces():
        v, t = f.tessellate(.25, .36)
        if not t:
            continue
        v, t = np.array([(a.X, a.Y, a.Z) for a in v]), np.array(t)
        fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
        n = np.zeros_like(v)
        for k in range(3):
            np.add.at(n, t[:, k], fn)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        cap = cut and f.geom_type == GeomType.PLANE and np.all(np.abs(v[:, cut[0]] - cut[2]) < 1e-3)
        (CP if cap else P).append(v[t].reshape(-1, 3))
        (CN if cap else N).append(n[t].reshape(-1, 3))
    return P, N, CP, CN


def pack(p, n, scale):
    if not p:
        return None
    q = np.round(np.concatenate([np.concatenate(p) * scale, np.concatenate(n) * 30000], 1)).astype("<i2")
    u, ix = np.unique(q, axis=0, return_inverse=True)
    ix = ix.reshape(-1)
    return dict(v=base64.b64encode(u.tobytes()).decode(),
                i=base64.b64encode(ix.astype("<u4" if len(u) > 65535 else "<u2").tobytes()).decode(), n=len(u))


def inter(a, b):
    r = a.intersect(b)
    return [] if r is None else list(r.solids() if hasattr(r, "solids") else ShapeList(r).solids())


def check(parts, allow):
    bad = [k for k, s in parts.items() if not s.solids() or any(not x.is_valid or x.volume <= 0 for x in s.solids())]
    if bad:
        print("  INVALID", bad)
    bb = {k: [(x, x.bounding_box()) for x in s.solids()] for k, s in parts.items()}
    K = [k for k in parts if not k.startswith("ctx:")]
    hit = lambda A, B: not any(getattr(A.min, d) > getattr(B.max, d) or getattr(B.min, d) > getattr(A.max, d) for d in "XYZ")
    for i, a in enumerate(K):
        for b in K[i + 1:]:
            if (a, b) in allow or (b, a) in allow:
                continue
            v = 0
            for s, A in bb[a]:
                for t, B in bb[b]:
                    if hit(A, B):
                        try:
                            v += sum(q.volume for q in inter(s, t))
                        except Exception as e:
                            print("  check failed", a, b, e)
            if v > 20:
                print(f"  overlap {a} / {b}: {v:.0f} mm3")


def build(path, step=None, checks=True):
    sp = importlib.util.spec_from_file_location(path.stem, path)
    mod = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(mod)
    S, parts = mod.SPEC, {k: Compound(children=list(s.solids())) for k, s in mod.build().items()}
    print(path.stem, len(parts), "pieces")
    lost = [k for k in S["moves"] if k not in parts]
    if lost:
        raise SystemExit(f"{path.stem}: moves for pieces that do not exist: {lost}")
    if checks:
        check(parts, {tuple(a) for a in S.get("allow", [])})
    axis, keep, pos = S["cut"] or ("y", 1, 0)         # e.g. ("y", -1, 0): keep the -Y side of y = 0. None: no cut view
    ax = "xyz".index(axis)
    lo, hi = [-3000.] * 3, [3000.] * 3
    (hi if keep < 0 else lo)[ax] = pos
    half = box(lo[0], hi[0], lo[1], hi[1], lo[2], hi[2])
    big = max(max(abs(c) for c in (*s.bounding_box().min, *s.bounding_box().max)) for s in parts.values())
    scale = int(min(50, 32000 / big))
    rows = []
    for k, s in parts.items():
        P, N, _, _ = faces(s)
        cs = [q for x in s.solids() for q in inter(x, half)] if S["cut"] else []
        H = faces(Compound(children=cs), (ax, keep, pos)) if cs else ([], [], [], [])
        rows.append(dict(k=k, whole=pack(P, N, scale), half=pack(H[0], H[1], scale), cap=pack(H[2], H[3], scale)))
    out = ROOT / f"public/models/{path.stem}.json"
    out.write_text('{"scale":%d,"parts":[\n' % scale + ",\n".join(json.dumps(r, separators=(",", ":")) for r in rows) + "\n]}\n")
    used, pieces = {}, []
    for k in parts:
        if k.startswith("ctx:"):                      # context only: always faint, no item, cannot be picked
            pieces.append(dict(k=k, n="", color="steel", ctx=True))
            continue
        fig, n, _ = items(k, S)
        ref = (fig, n)
        label = str(n) if fig == S["figure"] else f"{fig}/{n}"
        pieces.append(dict(k=k, n=label, **({"move": stages(S["moves"][k])} if S["moves"].get(k) else {}), color=S["colors"].get(k, S["colors"].get(label, "steel"))))
        used.setdefault(ref, label)
    info, figs = [], {}
    refs = set(used) | {(items(k, S)[0], items(k, S)[1]) for k in S["items"]}
    if S.get("layers"):                               # a map lists its parts in the order they are drawn
        seen = list(used)
        refs = seen + sorted(refs - set(seen))
    else:
        refs = sorted(refs, key=lambda r: (r[0] != S["figure"], r[0], r[1]))
    for ref in refs:
        label = str(ref[1]) if ref[0] == S["figure"] else f"{ref[0]}/{ref[1]}"
        it = S["items"].get(label.replace("/", ":"))
        if not it:
            raise SystemExit(f"{path.stem}: item {label} has no entry in items")
        row, slug = printed(S["manual"], ref[0], ref[1], it.get("pn"), it.get("use"))
        figs[ref[0]] = slug
        info.append(dict(n=label, name=it["name"], note=it.get("note", ""), torque=it.get("torque", ""), modeled=ref in used, **({"links": it["links"]} if it.get("links") else {}), **row))
    page = {k: S[k] for k in ("title", "short", "lede", "fits", "manual", "figure", "steps", "how", "basis", "view", "order") if k in S}
    if S.get("layers"):
        lab = lambda k: (lambda f, n, _: str(n) if f == S["figure"] else f"{f}/{n}")(*items(k, S))
        for L in S["layers"]:
            lost = [k for k in L["keys"] if k not in parts]
            if lost:
                raise SystemExit(f"{path.stem}: layer {L['label']} names pieces that do not exist: {lost}")
        page["layers"] = [dict(label=L["label"], note=L["note"], items=[lab(k) for k in L["keys"]]) for L in S["layers"]]
        page["howTitle"] = S.get("how_title", "")
        page["mainTags"] = [lab(k) for k in S.get("tags", [])]
    page.update(slug=path.stem, figures=[dict(id=f, slug=s) for f, s in figs.items()], cut=axis if S["cut"] else None, spin=S.get("spin"), conflicts=S.get("conflicts", []),
                ghost=S.get("ghost", []), parts=info, pieces=pieces)
    (ROOT / f"data/models/{path.stem}.json").write_text(json.dumps(page, indent=1, ensure_ascii=False) + "\n")
    print(f"  {out.stat().st_size / 1e6:.1f} MB, {len(info)} items")
    if step:
        d = pathlib.Path(step); d.mkdir(parents=True, exist_ok=True)
        ch = []
        for k, s in parts.items():
            s.label = k; ch.append(s)
        a = Compound(label=path.stem, children=ch)
        export_step(a, str(d / f"{path.stem}.step")); export_gltf(a, str(d / f"{path.stem}.glb"), binary=True, linear_deflection=.2, angular_deflection=.3)


if __name__ == "__main__":
    a = sys.argv[1:]
    step = a[a.index("--step") + 1] if "--step" in a else None
    names = [x for x in a if not x.startswith("--") and x != step]
    for p in sorted((HERE / "assemblies").glob("*.py")):
        if not names or p.stem in names:
            build(p, step, "--no-check" not in a)
