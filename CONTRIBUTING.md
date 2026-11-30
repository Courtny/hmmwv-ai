# Contributing to hmmwv.ai

Thanks for helping. Corrections from people who know these trucks and manuals are especially welcome.

## Ways to help

| Contribution | Where to look |
| --- | --- |
| Report a wrong value, caption or step | [Open an issue](https://github.com/Courtny/hmmwv-ai/issues) with the page address, what it says, and the source page that shows the correct text |
| Fix how manual text displays | `lib/manualRepairs.ts` |
| Fix a diagram callout | `diagrams/<manual>/<figure>.json`, then rebuild (see below) |
| Add variant background or a glossary entry | `lib/about.ts`, `lib/glossary.ts` (list your sources) |
| Improve pages, layout or accessibility | `app/`, `lib/`, `app/globals.css` |

## Making a change

1. Fork the repository and create a branch from `main`.
2. Run `npm install`, then `npm run dev` and check your change in the browser.
3. Run `npm run build` and `npm run check`. The check should report 0 errors.
4. Open a pull request that says what changed, why, and how you checked it. Add a screenshot for visible changes.

Keep each pull request to one topic. For a large change, open an issue first.

## Licensing your contribution

By submitting a contribution, you agree that code and documentation are licensed under the [MIT License](LICENSE) and original background writing under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), as set out in [LICENSES.md](LICENSES.md). Submit only work that is yours to license that way.

## Content rules

These keep the site faithful to its sources.

- **Do not hand-edit generated data** in `data/`. Change the script that makes it, or repair the text when it is displayed.
- **Table values and manual text stay as printed**, typos included. Repairs happen at render time.
- **Every image keeps its ID and credit**, with the credit shown beside it. Image links use descriptive names (`lib/imageNames.ts`); source files keep their ID names.
- **Hand-written background needs sources.**
- **Only add material you have the right to share.** Say where it came from and what permits its use. See "Content and rights" in the [README](README.md).

## Style

- Grainy ivory ground, hairline-ruled cells, uppercase Inter Tight headings and Geist Mono labels.
- Vermilion shapes are triangles and military green shapes are squares. Color tokens are in `app/globals.css`, mirrored in `lib/og.tsx`.
- No em dashes in site copy, and do not refer to "the book" as a source.
- Check pages at both desktop and phone widths.

## Manuals and diagrams (optional setup)

Only needed if you import a manual or change traced diagrams. The pipeline is developed on macOS: the importer renders covers with `sips`, and callout reading uses macOS Vision.

```bash
python3 -m venv .venv
.venv/bin/pip install -r scripts/tmdiagrams/requirements.txt pymupdf pillow
brew install potrace
```

| Task | Guide or command |
| --- | --- |
| Capture a new manual from its PDF | [tools/capture-kit/README.md](tools/capture-kit/README.md) |
| Import a capture | `scripts/import_manual.py` (usage at the top of the file) |
| Rebuild "Initial Setup" boxes after an import | `.venv/bin/python scripts/build_setup.py` |
| Trace figures and review callouts | [scripts/tmdiagrams/README.md](scripts/tmdiagrams/README.md) |
| Rebuild procedures | `.venv/bin/python scripts/build_procedures.py <manual>` |
| Rebuild parts plates | `.venv/bin/python scripts/build_plates.py <manual>` |

`<manual>` is the folder name, for example `tm-9-2815-237-34`.

Capture work folders stay outside the repository. When reviewing callouts, edit the JSON in `diagrams/` and do not run `prep --force` over reviewed figures, which discards the edits.

## Working with an AI assistant

[CLAUDE.md](CLAUDE.md) holds the project notes and rules in a form coding assistants read. You are responsible for checking anything you submit, however you wrote it.
