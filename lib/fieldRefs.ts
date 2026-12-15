import { manualById, sectionPath } from "./manuals";

/** The maintenance manual the wire, code and symptom pages are read from. */
export const FIELD_MANUAL = "tm-9-2320-387-24-1";
/** The M998 series manual used only to check which wire numbers the older trucks share. */
export const M998_MANUAL = "tm-9-2320-280-34";

/** Link to the manual page (PDF page number) on this site. An unknown page fails the build. */
export function pageHref(pdf: number, manual = FIELD_MANUAL) {
  const m = manualById(manual)!;
  const s = m.data.sections.find((x) => x.blocks.some((b) => b.t === "page" && b.pdf === pdf));
  if (!s) throw new Error(`fieldRefs: ${manual} has no page ${pdf}`);
  return `${sectionPath(m, s)}#p${pdf}`;
}

/** Link to a numbered paragraph. An unknown paragraph fails the build. */
export function paraHref(id: string, manual = M998_MANUAL) {
  const m = manualById(manual)!;
  const s = m.data.sections.find((x) => x.kind === "para" && x.id === id);
  if (!s) throw new Error(`fieldRefs: ${manual} has no paragraph ${id}`);
  return sectionPath(m, s);
}

/** A page of the field manual: PDF page number and the page number printed on it. */
export type Ref = [pdf: number, printed: string];
export const refLabel = ([, printed]: Ref) => (printed.startsWith("FO-") ? `foldout ${printed}` : `page ${printed}`);
