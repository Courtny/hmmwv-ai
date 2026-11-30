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

export const repairSections = (sections: Section[], figures: Record<string, Figure>, boxes: Record<string, SetupBox>) =>
  sections.map((s) => ({ ...s, blocks: withSetupBoxes(withoutCalloutText(s.blocks, figures), boxes) }));
