import { glossary, entryPath } from "@/lib/glossary";
import { coldWinter, COLD_WINTER_PATH } from "@/lib/archivePhotos";
import { variants, tables, groups, photos, seriesFor } from "@/lib/data";
import { abs, tableTitle } from "@/lib/seo";
import { manuals, manualPath, sectionPath, pdfUrl } from "@/lib/manuals";
import { models, modelPath } from "@/lib/models";
import { proceduresFor, procedurePath } from "@/lib/procedures";

export const dynamic = "force-static";

/** llms.txt (llmstxt.org): a plain map of the site for answer engines and AI crawlers. */
export function GET() {
  const lines = [
    "# hmmwv.ai",
    "",
    "> Reference for the Humvee (HMMWV, High Mobility Multipurpose Wheeled Vehicle): every factory variant with engine, transmission, dimensions and performance, plus credited photos and spec tables. Table values are kept exactly as printed.",
    "",
    `The site covers ${variants.length} variants, ${photos.length} photos and ${tables.length} tables. Each variant page joins Table 1 (variants), Table 3 (engine), Table 8 (dimensions) and Table 9 (performance) by series. Photo credits belong to the rights holders named on each photo page.`,
    "",
    "## Variants",
    "",
    ...groups.flatMap((g) => [
      `### ${g}`,
      "",
      ...variants.filter((v) => v.group === g).map((v) => `- [${v.designation}](${abs(`/variants/${v.slug}/`)}): ${v.description}. ${v.year}, ${v.engine}, ${v.transmission}.${seriesFor(v) ? "" : " No series data in Tables 3 or 9."}`),
      "",
    ]),
    "## Tables",
    "",
    ...tables.map((t) => `- [${tableTitle(t)}](${abs(`/tables/${t.key}/`)})${t.intro ? `: ${t.intro}` : ""}`),
    "",
    "## Glossary",
    "",
    ...Object.entries(glossary).map(([id, e]) => `- [${e.title}](${abs(entryPath(id))}): ${e.intro}`),
    "",
    "## 3D models",
    "",
    "Illustrative exploded views, not to scale. Part names, numbers and quantities are the printed ones.",
    "",
    ...models.map((m) => `- [${m.title}](${abs(modelPath(m))}): ${m.lede}`),
    "",
    "## Technical manuals",
    "",
    ...manuals.flatMap((m) => [
      `### ${m.number}: ${m.title}, ${m.subject} (${m.date})`,
      "",
      `${m.summary} Text is transcribed as printed. [Original PDF](${abs(pdfUrl(m))}).`,
      "",
      `- [${m.number} contents](${abs(manualPath(m))})`,
      ...proceduresFor(m.id).filter((p) => !p.draft).map((p) => `- [Procedure: ${p.title}, ${p.section} (para. ${p.para})](${abs(procedurePath(p))}): ${p.steps.length} steps with ${p.diagrams.length === 1 ? "an interactive parts diagram" : `${p.diagrams.length} interactive parts diagrams`}`),
      ...m.data.sections.map((s) => `- [${s.kind === "para" || s.kind === "wp" ? `${s.id} ${s.title}` : s.title}](${abs(sectionPath(m, s))})`),
      "",
    ]),
    "## Optional",
    "",
    `- [Full text of the technical manuals](${abs("/llms-full.txt")}): every section as plain text, with figure callout keys and tables`,
    `- [All photos](${abs("/photos/")}): ${photos.length} images with printed captions and credits`,
    `- [Cold Winter '87](${abs(COLD_WINTER_PATH)}): ${coldWinter.length} public domain National Archives photos of Marine HMMWVs in Norway, 1987`,
    `- [Sitemap](${abs("/sitemap.xml")})`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
