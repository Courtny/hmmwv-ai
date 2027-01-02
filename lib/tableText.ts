/**
 * A printed table reaches the page text twice: once transcribed cell by cell, and once as the
 * text layer read it, line by line across the columns ("tread pattern in the valley be- gouge, or
 * crack that"). Where the section shows the transcribed table, the shredded copy goes.
 *
 * A line goes only when everything in it is in the table (or in a label of a figure) on that page:
 * every number, and every word, allowing for words broken at a line end. A line next to one that
 * went may differ by a few misread words, never by a number. Footnotes stay: the transcribed table
 * does not show them. So do warnings, and pages that read in whole sentences.
 */
import type { Block, Figure, ManualTable } from "./manuals";

const tokens = (s: string) => s.toLowerCase().replace(/[’']/g, "'").match(/[a-z0-9]+(?:[.,'/][a-z0-9]+)*-?/g) ?? [];

type Words = { all: Set<string>; joined: string; pairs: Set<string> };

const pairsOf = (s: string) => {
  const w = tokens(s.replace(/-/g, " "));
  return w.slice(1).map((x, i) => `${w[i]} ${x}`);
};

/** What one page of a table holds, for looking words up. */
function wordsOf(parts: (string | null | undefined)[]): Words {
  const text = parts.filter(Boolean).join(" ").replace(/-\s+/g, "-");
  const all = new Set<string>();
  for (const w of tokens(text.replace(/-/g, " "))) all.add(w);
  return { all, joined: ` ${[...all].join(" ")} `, pairs: new Set(pairsOf(text)) };
}

const HEAD = new Set(["cont'd", "contd", "cont", "table", "continued", "d"]);

/** "Table 2-2. Checks and Services (Cont'd) Location": the running title over a continued page. */
const RUNNING = /^Table \S+\.? .{0,90}\(Cont.{0,4}\)\.?(?: Location)?$/;

/** How many words of a line the table lacks; Infinity when it lacks a number. */
function missing(s: string, { all, joined, pairs }: Words) {
  if (RUNNING.test(s.trim())) return 0;
  // Letter-spaced words and item numbers: "e v i d e n t", "2 0".
  const line = s.replace(/(?<=^|\s)(?:\w ){2,}\w(?=\W|$)/g, (x) => x.replace(/ /g, ""))
    .replace(/(?<=^|\s)(\d) (\d)(?=\s|$)/g, (x, d: string, e: string) => (all.has(d + e) ? d + e : x));
  // A long line must also run in the table's order, not only share its vocabulary.
  const own = pairsOf(line);
  if (own.length > 11 && own.filter((x) => pairs.has(x)).length < own.length * 0.6) return Infinity;
  let n = 0;
  for (const t of tokens(line.replace(/-(?=\S)/g, " "))) {
    const w = t.replace(/-$/, "");
    if (all.has(w) || HEAD.has(w)) continue;
    if (/\d/.test(w)) return Infinity;
    // A word broken at the line end: its start keeps the hyphen, its tail stands alone.
    if (t.endsWith("-") ? w.length > 1 && joined.includes(` ${w}`) : w.length > 2 && joined.includes(`${w} `)) continue;
    n++;
  }
  return n;
}

export function withoutTableText(blocks: Block[], tables: Record<string, ManualTable>, figures: Record<string, Figure>) {
  // Tables this section shows in full: a continued table is listed at its first page.
  const shown = blocks.flatMap((b) => (b.t === "tbl" && b.key && tables[b.key]?.source_ids[0] === b.id ? [tables[b.key]] : []));
  if (!shown.length) return blocks;
  const byPage = new Map<number, Words | null>();
  const wordsOn = (page: number) => {
    if (!byPage.has(page)) {
      const here = shown.filter((t) => t.pages.includes(page));
      byPage.set(page, here.length ? wordsOf([
        ...here.flatMap((t) => [t.title, ...t.columns,
          ...t.rows.filter((r) => (r.page ?? page) === page).flatMap((r) => [r.group, ...(r.cells ?? [])])]),
        ...Object.values(figures).filter((f) => f.page === page).flatMap((f) => f.callouts.flatMap((c) => [c.n, c.label])),
      ]) : null);
    }
    return byPage.get(page)!;
  };
  // One entry per line, so that a line can look at its neighbours.
  type Line = { block: Block; text: string | null; page: number; drop: boolean };
  let page = 0;
  const lines = blocks.flatMap((b): Line[] => {
    if (b.t === "page") page = b.pdf;
    if (b.t === "rows") return b.rows.map((r) => ({ block: { t: "rows", rows: [r] }, text: r.join(" "), page, drop: false }));
    const text = b.t === "p" || b.t === "note" ? b.text : b.t === "step" ? `${b.n} ${b.text}` : null;
    return [{ block: b, text, page, drop: false }];
  });
  const lacks = lines.map((l) => { const w = l.text === null ? null : wordsOn(l.page); return w ? missing(l.text!, w) : Infinity; });
  // Pages whose text reads in whole sentences (troubleshooting lists) are left alone: most of the
  // repeated words must sit in scraps of a line.
  const scraps = new Map<number, number>();
  lines.forEach((l, i) => {
    if (lacks[i] > 0) return;
    const n = tokens(l.text!).length;
    scraps.set(l.page, (scraps.get(l.page) ?? 0) + (n > 16 && !/(?:\. ?){6}/.test(l.text!) ? -n : n));
  });
  // A warning keeps its box even where the table repeats it.
  const keep = (l: Line) => !((scraps.get(l.page) ?? 0) > 0) || (l.block.t === "note" && /^(WARNING|CAUTION|DANGER)/i.test(l.block.kind));
  lines.forEach((l, i) => { l.drop = lacks[i] === 0 && !keep(l); });
  const gone = (i: number, p: number) => lines[i]?.page === p && lines[i].drop;
  for (const step of [1, -1])
    for (let i = step > 0 ? 0 : lines.length - 1; lines[i]; i += step) {
      const l = lines[i], size = l.text?.split(/\s+/).length ?? 0;
      if (!l.drop && !keep(l) && lacks[i] <= 3 && lacks[i] <= size * 0.35 && (gone(i - 1, l.page) || gone(i + 1, l.page))) l.drop = true;
    }
  // Rows that stay go back together.
  const out: Block[] = [];
  let k = 0;
  for (const b of blocks) {
    const n = b.t === "rows" ? b.rows.length : 1;
    const kept = lines.slice(k, k + n).filter((l) => !l.drop);
    k += n;
    if (!kept.length) continue;
    out.push(b.t === "rows" ? { t: "rows", rows: kept.flatMap((l) => (l.block.t === "rows" ? l.block.rows : [])) } : b);
  }
  return out;
}
