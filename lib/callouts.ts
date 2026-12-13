/**
 * Callout kinds, one meaning each, so a reader can tell at a glance what kind of attention a box asks for.
 *   danger    someone can get hurt (the manuals' WARNING). Vermilion triangle.
 *   caution   equipment can be damaged (the manuals' CAUTION). Rust square.
 *   conflict  something circulating online, or another source, disagrees with this page. Amber circle.
 *   note      everything else. Olive square.
 */
export type CalloutKind = "danger" | "caution" | "conflict" | "note";

/** The kind for a note label printed in a manual ("WARNING", "CAUTION", "NOTE", "WARNING | 2. START TEST ..."). */
export const calloutKind = (printed: string): CalloutKind =>
  /WARN/i.test(printed) ? "danger" : /CAUTION/i.test(printed) ? "caution" : "note";
