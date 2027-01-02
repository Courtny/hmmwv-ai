/**
 * Troubleshooting flowcharts of TM 9-2320-387-24-1, chapter 2. The text layer reads a chart across
 * its boxes, so these pages are shown from data/manuals/<tm>-charts.json instead: the page scan,
 * and its text box by box. Three kinds of page:
 * - chart: one step per question box, with where YES and NO lead
 * - notes: the facing "Reference information" page, warnings, notes and test procedures
 * - scan: a diagram or decision tree. The scan, with the captured text folded away below it
 */
import type { Block, Manual, Section } from "./manuals";
import data from "@/data/manuals/tm-9-2320-387-24-1-charts.json";

export type ChartStep = {
  n: string; q: string; warn?: "WARNING" | "CAUTION";
  /** Where each answer leads. "NEXT": the next step on the page. */
  yes?: string; no?: string; then?: string;
  known?: string[]; problems?: string[]; tests?: string[]; reason?: string;
};
type Scan = { image: string; width: number; height: number };
export type ChartPage =
  | { kind: "chart"; scan: Scan; from?: string; steps: ChartStep[] }
  | { kind: "notes"; scan: Scan; notes: { k: string; t: string }[]; tests: { title: string | null; lines: string[] }[] }
  | { kind: "scan"; scan: Scan };
type ChartData = { printed: Record<string, string>; pages: Record<string, ChartPage> };

const byManual: Record<string, ChartData> = { "tm-9-2320-387-24-1": data as unknown as ChartData };

export const chartPage = (manual: string, pdf: number): ChartPage | undefined => byManual[manual]?.pages[pdf];

/** Swap the captured text of chart pages for the chart. Figures and transcribed tables stay. */
export function withCharts(sections: Section[], manual: string): Section[] {
  const charts = byManual[manual];
  if (!charts) return sections;
  // A page shared by two sections belongs to the one that starts on it.
  const owner = new Map<number, string>();
  for (const s of sections) for (const b of s.blocks) if (b.t === "page") owner.set(b.pdf, s.slug);
  return sections.map((s) => {
    const out: Block[] = [];
    let folded: Block[] = [], page: ChartPage | undefined, skip = false, lead: Block[] = [];
    const flush = () => {
      if (page?.kind === "scan" && folded.length) out.push({ t: "folded", blocks: folded });
      folded = [];
    };
    for (const b of s.blocks) {
      if (b.t === "page") {
        flush();
        page = charts.pages[b.pdf];
        skip = !!page && owner.get(b.pdf) !== s.slug;
        if (skip) continue;
        out.push({ ...b, printed: charts.printed[b.pdf] ?? b.printed });
        if (page) out.push({ t: "chart", pdf: b.pdf });
        // A facing page the capture left out.
        const facing = b.pdf + 1;
        if (page?.kind === "chart" && charts.pages[facing] && !owner.has(facing))
          out.push({ t: "page", pdf: facing, printed: charts.printed[facing] }, { t: "chart", pdf: facing });
        continue;
      }
      if (skip) continue;
      if (!page || b.t === "fig" || b.t === "tbl") { out.push(b); continue; }
      if (page.kind === "scan") (b.t === "note" && /^(WARNING|CAUTION)/.test(b.kind) ? out : folded).push(b);
    }
    flush();
    return { ...s, blocks: out.length ? out : s.blocks };
  });
}

/** Where "GO TO B, Page 2-174" leads: the page and, when the chart has it, the step. */
export function chartTarget(m: Manual, text: string, pdf: number): { section: Section; hash: string } | null {
  const charts = byManual[m.id];
  const g = text.match(/\b(?:GO|RETURN) TO (?:STEP )?(?:([A-Z]?\d{0,2})\b(?!-))?.*?(?:Page|PAGE) (\d-\d+(?:\.\d)?)/) ?? text.match(/\bGO TO (?:STEP )?([A-Z]\d)\b()/);
  if (!charts || !g) return null;
  const to = g[2] ? Number(Object.keys(charts.printed).find((k) => charts.printed[k] === g[2])) : pdf;
  const section = to && m.data.sections.findLast((s) => s.blocks.some((b) => b.t === "page" && b.pdf === to));
  if (!section) return null;
  const page = charts.pages[to];
  const step = page?.kind === "chart" && g[1] ? page.steps.find((x) => x.n === g[1] || x.n === `${g[1]}1`) : undefined;
  return { section, hash: step ? chartStepId(to, step.n) : `p${to}` };
}

export const chartStepId = (pdf: number, n: string) => `p${pdf}-${n}`;

/** A chart page as lines of plain text, for llms-full.txt. */
export function chartText(manual: string, pdf: number): string[] {
  const page = chartPage(manual, pdf);
  if (!page || page.kind === "scan") return [];
  if (page.kind === "notes")
    return [...page.notes.map((n) => (n.k === "p" ? n.t : `${n.k}: ${n.t}`)), ...page.tests.flatMap((t) => [...(t.title ? [t.title] : []), ...t.lines])];
  return page.steps.flatMap((s) => [
    `Step ${s.n}${s.warn ? ` (${s.warn} on the facing page)` : ""}: ${s.q}`,
    ...(["yes", "no", "then"] as const).flatMap((k) => (s[k] ? [`  ${k === "then" ? "Then" : k.toUpperCase()}: ${s[k] === "NEXT" ? "next step" : s[k]}`] : [])),
    ...(s.tests ? [`  Test options: ${s.tests.join(" ")}`] : []),
    ...(s.reason ? [`  Reason: ${s.reason}`] : []),
    ...(s.known?.length ? [`  Known: ${s.known.join("; ")}`] : []),
    ...(s.problems?.length ? [`  Possible problems: ${s.problems.join("; ")}`] : []),
  ]);
}
