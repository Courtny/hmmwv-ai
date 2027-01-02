/**
 * Display repairs to captured manual text. The data keeps the capture as it came; these run when
 * the manuals are loaded, so pages, summaries and llms-full.txt all read the same.
 */
import type { Block, Figure, Section, SetupBox } from "./manuals";

const NUMBER = /^\(?(\d{1,3}(\.\d{1,2})?|[A-Z])\)?$/;

const words = (b: Block) =>
  (b.t === "p" || b.t === "h" ? b.text : b.t === "rows" ? b.rows.map((r) => r.join(" ")).join(" ") : "").split(/\s+/).filter(Boolean);

/**
 * Callout numbers lettered inside a drawing, picked up from the PDF as body text. A block goes only
 * if every word in it is a callout of a figure on the same page.
 */
function withoutCalloutText(blocks: Block[], figures: Record<string, Figure>) {
  const keys = new Map<number, Set<string>>();
  for (const f of Object.values(figures)) {
    const set = keys.get(f.page) ?? new Set<string>();
    f.callouts.forEach((c) => set.add(String(c.n)));
    keys.set(f.page, set);
  }
  let page = 0;
  return blocks.filter((b) => {
    if (b.t === "page") page = b.pdf;
    if (b.t !== "p" && b.t !== "rows") return true;
    const on = keys.get(page), w = words(b);
    return !(on && w.length && w.every((x) => NUMBER.test(x) && on.has(x.replace(/[()]/g, ""))));
  });
}

/** A word as compared: bullets are laid out differently in the two readings. */
const plain = (w: string) => w.replace(/^•/, "");

/** Every word under a setup box's heading, counted. */
function tally(box: SetupBox) {
  const out = new Map<string, number>();
  const all = box.columns.flat().flatMap((g) => [g.title ?? "", ...g.items]);
  for (const w of all.join(" ").split(/\s+/).map(plain).filter(Boolean)) out.set(w, (out.get(w) ?? 0) + 1);
  return out;
}

/** Take these words out of the tally, all of them or none. */
function take(left: Map<string, number>, w: string[]) {
  const next = new Map(left);
  for (const x of w) {
    const n = next.get(x);
    if (!n) return false;
    next.set(x, n - 1);
  }
  for (const [k, v] of next) left.set(k, v);
  return true;
}

/** The capture drops a manual number printed alone in a box, taking it for the running header. */
const DROPPED = /^(TM|\d-\d{4}-\d{3}-\S+)$/;

/** A paragraph that runs from the box into the NOTE printed under it, cut where the note starts. */
function splitAtNote(b: Block): [Block, Block] | null {
  const m = b.t === "p" ? b.text.match(/^(.*?)\s+NOT ?E\s+(.+)$/) : null;
  return m ? [{ t: "p", text: m[1] }, { t: "note", kind: "NOTE", text: m[2] }] : null;
}

/**
 * Swap the lines of an "INITIAL SETUP" box, read straight across its two columns, for the box read
 * column by column from the PDF. Only when every captured line belongs to the box and nothing in it
 * is unaccounted for. Text captured on the heading's own line ("b. Inspection INITIAL SETUP")
 * stays, ahead of the box.
 */
function withSetupBoxes(blocks: Block[], boxes: Record<string, SetupBox>) {
  const out: Block[] = [];
  let page = 0;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.t === "page") page = b.pdf;
    const box = boxes[String(page)];
    const first = words(b);
    const at = first.findIndex((w, k) => w === "INITIAL" && first[k + 1]?.startsWith("SETUP"));
    if (box && at >= 0) {
      const left = tally(box);
      if (take(left, first.slice(at + 2).map(plain).filter(Boolean))) {
        let j = i + 1;
        let note: Block | null = null;
        while (j < blocks.length && !note) {
          const w = words(blocks[j]).map(plain).filter(Boolean);
          if (w.length && take(left, w)) { j++; continue; }
          const cut = splitAtNote(blocks[j]);
          if (cut && take(left, words(cut[0]).map(plain).filter(Boolean))) { note = cut[1]; j++; continue; }
          break;
        }
        if ([...left].every(([w, n]) => !n || DROPPED.test(w))) {
          if (at > 0) out.push({ t: "p", text: first.slice(0, at).join(" ") });
          out.push({ t: "setup", ...box });
          if (note) out.push(note);
          i = j - 1;
          continue;
        }
      }
    }
    out.push(b);
  }
  return out;
}

/** What a drawing leaves behind in the text: callout numbers, leader strokes read as "~", arrows. */
const MARK = /^(\d{1,2}(\.\d)?|~|➡|!)$/;
/** A label lettered on a drawing: capitals only. */
const LABEL = /^[A-Z][A-Z/-]*$/;
/** A folio as printed at the foot of a page: "2-140.16", "F-3/(F-4 blank)", "Warning a", "ii". */
const FOLIO = String.raw`(?:(?:[A-Z]|\d+)-\d+(?:\.\d+)?(?:\/\([^)]* blank\))?|[A-Z]\/\([A-Z] blank\)|\d+ - \d+(?: \. \d+)?|Warning [a-z]|(?:Index|INDEX) \d+(?:\/\([^)]* blank\))?|[ivx]+|\d{1,2})`;
/** The running foot of a changed page: folios and "Change 1", nothing else. */
const FOOT = new RegExp(String.raw`^(?=.*\bChange \d)(?:Change \d|${FOLIO}|\s)+$`);

/** A foot with its folio letter-spaced: "Change 1 2 2 -1 6 . 7". */
const isFoot = (s: string) => FOOT.test(s) || FOOT.test(s.replace(/^(Change \d) (.+)$/, (_, c: string, f: string) => `${c} ${f.replace(/ /g, "")}`).replace(/^(.+) (Change \d)$/, (_, f: string, c: string) => `${f.replace(/ /g, "")} ${c}`));

export function withoutPageFeet(blocks: Block[]) {
  return blocks.flatMap((b): Block[] => {
    if (b.t === "p") return isFoot(b.text) ? [] : [b];
    if (b.t !== "rows") return [b];
    const rows = b.rows.filter((r) => !isFoot(r.join(" ")));
    return rows.length ? [{ ...b, rows }] : [];
  });
}

/**
 * Leftovers of drawings in numbered paragraphs, on pages that carry a figure: loose
 * marks go, labels keep their words without the callout numbers around them. Prose is left alone.
 */
function withoutDrawingDebris(blocks: Block[], figures: Record<string, Figure>) {
  const drawn = new Set(Object.values(figures).map((f) => f.page));
  let page = 0;
  return blocks.flatMap((b): Block[] => {
    if (b.t === "page") page = b.pdf;
    if (b.t !== "p" && b.t !== "rows") return [b];
    const w = words(b), text = w.join(" ");
    if (!w.length) return [b];
    // Troubleshooting charts number their boxes, so their lines stay whole.
    if (!drawn.has(page) || text.includes("KNOWN INFO")) return [b];
    if (w.every((x) => MARK.test(x))) return [];
    if (w.some((x) => MARK.test(x)) && w.every((x) => MARK.test(x) || LABEL.test(x)))
      return [{ t: "p", text: w.filter((x) => !MARK.test(x)).join(" ") }];
    // A run of callouts caught on the end of the continuation line, or ahead of the follow-on task.
    const trimmed = text.replace(/(\(Cont.?d\))(?: (?:\d{1,2}|~)){3,}$/, "$1").replace(/^(?:(?:\d{1,2}|~) ){3,}(?=FOLLOW-ON)/, "");
    return trimmed === text ? [b] : [{ t: "p", text: trimmed }];
  });
}

/** "NOTE", "WARNING" or "CAUTION" as the text layer letter-spaces them, or behind a rule of underscores. */
const SPACED = /(?:^|\s)(N ?OT ?E|N O T E|WARN ING|W A R N I N G|CAUT ION|C A U T I O N|_{3,} (?:NOTE|WARNING|CAUTION))(?=\s|$)/;
const SPACED_ONLY = /\s/;
/** The stock sentence that ends the note under "Inspection" and the like; the task text follows it. */
const STOCK = /^(For general (?:inspection|cleaning|assembly|disassembly) instructions, refer to para\. \d+-\d+\.)\s+(.+)$/;
const HEADING = /^[a-z](\.\d+)?\. [A-Z][^.]{1,60}$/;

const lead = (text: string): Block => (HEADING.test(text) ? { t: "h", level: 3, text } : { t: "p", text });

/** The pieces of a "FRONT OF VEHICLE" arrow, lettered over two or three lines of a drawing. */
const ARROW = /^(FRONT|REAR|OF|VEHICLE|BODY)( (OF|VEHICLE|BODY))*$/;

/** Put a broken arrow label back together; a stray piece of one says nothing and goes. */
function withArrowLabels(blocks: Block[]) {
  const out: Block[] = [];
  for (let i = 0; i < blocks.length; i++) {
    let j = i;
    const run: string[] = [];
    for (let b = blocks[j]; b?.t === "p" && ARROW.test(b.text); b = blocks[++j]) run.push(...b.text.split(" "));
    if (j === i) { out.push(blocks[i]); continue; }
    const to = run.find((w) => w === "FRONT" || w === "REAR"), of = run.find((w) => w === "VEHICLE" || w === "BODY");
    if (to && of && run.includes("OF")) out.push({ t: "p", text: `${to} OF ${of}` });
    i = j - 1;
  }
  return out;
}

/** A note run into the heading, step or paragraph above it, set apart again. */
function withNotesApart(blocks: Block[]) {
  const out: Block[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.t !== "p" && b.t !== "h" && b.t !== "step") { out.push(b); continue; }
    const m = b.text.match(SPACED);
    if (!m || !SPACED_ONLY.test(m[1])) { out.push(b); continue; }
    const before = b.text.slice(0, m.index).trim();
    let after = b.text.slice(m.index! + m[0].length).trim();
    const kind = m[1].replace(/[_ ]/g, "");
    if (before) out.push(b.t === "step" ? { ...b, text: before } : lead(before));
    // A marker at the end of its line heads the paragraph that follows.
    const next = blocks[i + 1];
    if (!after && next?.t === "p" && !SPACED.test(next.text)) { after = next.text; i++; }
    if (!after) continue;
    const stock = after.match(STOCK);
    out.push({ t: "note", kind, text: stock ? stock[1] : after });
    if (stock) out.push({ t: "p", text: stock[2] });
  }
  return out;
}

/** The list bullet of the older manual is read from its symbol font as "G". */
const bulleted = (text: string) => (/(^|: )G [A-Z]/.test(text) ? text.replace(/(^|\s)G (?=[A-Z])/g, "$1• ") : text);

function withBullets(blocks: Block[]) {
  return blocks.map((b): Block => {
    if (b.t === "note" || b.t === "p") return { ...b, text: bulleted(b.text) };
    if (b.t === "rows") return { ...b, rows: b.rows.map((r) => r.map(bulleted)) };
    if (b.t === "setup") return { ...b, columns: b.columns.map((c) => c.map((g) => ({ ...g, items: g.items.map(bulleted) }))) };
    return b;
  });
}

export const repairSections = (sections: Section[], figures: Record<string, Figure>, boxes: Record<string, SetupBox>) =>
  sections.map((s) => {
    let blocks = withoutPageFeet(withBullets(withNotesApart(withSetupBoxes(withoutCalloutText(s.blocks, figures), boxes))));
    // Appendices and the index print real columns of numbers.
    if (s.kind === "para") blocks = withArrowLabels(withoutDrawingDebris(blocks, figures));
    return { ...s, blocks };
  });
