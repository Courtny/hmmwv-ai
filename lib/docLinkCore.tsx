import Link from "next/link";
import type { ReactNode } from "react";

/** Manual number (upper case) -> its page. Small enough to pass to client components. */
export type DocIndex = Record<string, { id: string; path: string; title: string }>;

/**
 * Links mentions of manuals the site has ("TM 9-2320-387-10", "TB 9-2320-335-13&P", the painting
 * publications "TM 43-0139" and "TB 43-0209") to their pages.
 * The text stays as printed: only the link target is worked out, through the capture's usual misreadings
 * ("TM9-...", "-24-I", "-24- 1", "-10X" for "-10)"). Numbers the site does not have stay plain text.
 */
const MENTION = /\b(T[MB]) ?(?:9 ?- ?(\d{4})-(\d{3})((?:-[0-9A-Z&]+)*(?:-[lI]\b|(?:- ?| -)[12]\b)?)|43 ?- ?(\d{4})\b)/g;

function resolve(index: DocIndex, kind: string, a: string, b: string, rest: string) {
  const tokens = rest.replace(/\s/g, "").split("-").filter(Boolean)
    .map((t) => (t === "I" || t === "l" ? "1" : /^10[2X]$/.test(t) ? "10" : t.toUpperCase()));
  const base = [`9-${a}-${b}`, ...tokens].join("-");
  for (const k of [kind, kind === "TM" ? "TB" : "TM"]) {
    const exact = index[`${k} ${base}`];
    if (exact) return exact;
    // A set cited without its volume ("TM 9-2320-280-24P"): its first volume.
    const first = index[`${k} ${base}-1`];
    if (first) {
      const second = index[`${k} ${base}-2`];
      return { ...first, title: `${first.title} (volume 1${second ? `; volume 2 is ${k} ${base}-2` : ""})` };
    }
  }
  return null;
}

/** Text with each manual it names linked. `self`: the manual the text is in, which is not linked to itself. */
export function linkWith(index: DocIndex, text: string, self?: string): ReactNode {
  if (!/T[MB]/.test(text)) return text;
  const out: ReactNode[] = [];
  let at = 0;
  for (const hit of text.matchAll(MENTION)) {
    const r = hit[5]
      ? index[`${hit[1]} 43-${hit[5]}`] ?? index[`${hit[1] === "TM" ? "TB" : "TM"} 43-${hit[5]}`] ?? null
      : resolve(index, hit[1], hit[2], hit[3], hit[4]);
    if (!r || r.id === self) continue;
    out.push(text.slice(at, hit.index), <Link key={hit.index} href={r.path} className="doc-link" title={r.title}>{hit[0]}</Link>);
    at = hit.index! + hit[0].length;
  }
  if (!out.length) return text;
  out.push(text.slice(at));
  return out;
}
