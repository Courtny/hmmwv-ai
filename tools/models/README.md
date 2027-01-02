# 3D models

Python source for the assemblies on `/models/`. Each one is an illustration drawn over the parts plates: every printed item is there, in the right place and order, but most sizes are estimated.

```bash
pip install build123d
python3 tools/models/build.py                       # all of them, with an overlap check
python3 tools/models/build.py geared-hub            # one
python3 tools/models/build.py geared-hub --step /tmp/cad   # also STEP and GLB for other programs
node tools/models/posters.mjs http://localhost:3000 # still pictures, needs playwright and a running site
```

## Adding one
1. Copy a file in `assemblies/`. `build()` returns the pieces, keyed by printed item number plus a letter when an item has several pieces (`3a`, `3b`). Use `158:4` for item 4 of a second figure.
2. Fill in `SPEC`: names and notes in plain words, `steps` from the maintenance manual, and `moves` as `[step, x, y, z]` in millimetres, or a list of those.
3. Build. Part numbers come from `data/manuals`; if an item lists several, set `pn` to the one you drew.
4. Add the JSON to `lib/models.ts`, then make its poster.

Put printed sizes and estimates in `basis`, so readers know which is which.

## Part numbers that depend on the truck

Many items are printed once per truck or per assembly. Pick the `pn` that matches the page's `fits` line, and keep the whole page to one truck. When one part number is printed twice with different quantities, add `use="..."` with words from the right row. When the list disagrees with itself, say so in the item's `note`.
