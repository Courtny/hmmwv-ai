# hmmwv.ai

A free reference site for the Humvee (HMMWV): factory variants, specification tables, credited photographs, Army technical manuals and interactive parts diagrams.

**Live site: [hmmwv.ai](https://hmmwv.ai)**

## What is on it

- **Variants:** every factory variant with engine, transmission, dimensions and performance data.
- **Photos and tables:** each image with its ID and credit, and table values kept as printed.
- **Technical manuals:** three Army manuals, page by page, with figures, transcribed tables and the original PDFs.
- **Interactive diagrams:** procedure steps linked to callouts on traced drawings, and parts plates linked to parts lists.
- **Glossary:** hand-written background entries with their sources.

## Quick start

You need Node.js 20 or later and npm.

```bash
git clone https://github.com/Courtny/hmmwv-ai.git
cd hmmwv-ai
npm install
npm run dev
```

Then open <http://localhost:3000>. No environment variables, database or accounts are needed: without Redis settings, visitor presence keeps its list in memory.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run check` | Audits the built site (metadata, structured data, sitemap). Run after a build; it should report 0 errors. |
| `npm start` | Serves the production build on <http://localhost:3000> |

## How it is put together

Next.js (App Router) and TypeScript, deployed on Vercel. Reference pages are prebuilt at build time; a few server routes (visitor presence) run beside them.

| Path | Contents |
| --- | --- |
| `app/` | Pages and routes |
| `lib/` | Components, data loading and render-time repairs |
| `data/` | Content as JSON. Mostly generated; see [data/DATA-README.md](data/DATA-README.md) |
| `public/` | Images, table scans and manual PDFs |
| `assets/` | Fonts and traced diagram SVGs |
| `diagrams/` | Reviewed callout positions for each traced figure |
| `scripts/` | Build steps and the manual and diagram pipelines |
| `tools/capture-kit/` | Turns a manual PDF into importable data |

## Contributing

Fixes to text, tables, captions and diagram callouts are the most useful help, and many need no pipeline setup. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

- Found a mistake? [Open an issue](https://github.com/Courtny/hmmwv-ai/issues) with the page address and what the source says.
- Looking for something to do? See the [to-do list](docs/TODO.md).

## Content and rights

| What | Terms |
| --- | --- |
| Code and documentation | [MIT](LICENSE), copyright (c) 2026 Courtny Cotten |
| Original writing: glossary entries and variant background | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Photographs, manuals and material taken from them, fonts | Not covered by those licenses |

[LICENSES.md](LICENSES.md) says which files fall where.

- Photographs and captions belong to their rights holders, including AM General, the US Department of Defense and individual photographers. Keep each credit visible, and do not reuse the images elsewhere without permission.
- The technical manuals carry the distribution statement "Approved for public release; distribution is unlimited."
- Fonts in `assets/fonts` are under the SIL Open Font License, included beside them.

## Maintainer

Compiled and maintained by Courtny Heavy Industries. hmmwv.ai is an independent reference.
