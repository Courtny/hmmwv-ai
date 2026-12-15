import { FIELD_MANUAL } from "./fieldRefs";
import { SYMPTOMS, symptomPath } from "./symptoms";
import { WIRES_PATH } from "./wires";
import { CODES_PATH } from "./transCodes";

const symptom = (slug: string) => {
  const s = SYMPTOMS.find((x) => x.slug === slug);
  if (!s) throw new Error(`fieldLinks: no symptom ${slug}`);
  return { href: symptomPath(s), title: s.title, text: `${s.steps.length} checks from this paragraph, one at a time` };
};
const wires = { href: WIRES_PATH, title: "Wire numbers", text: "Where each wire runs and when it has power" };
const codes = { href: CODES_PATH, title: "Transmission codes", text: "Codes 21 to 87, from pages 2-392 to 2-401 of this paragraph" };

/** Cards on the test paragraphs of the field manual that lead to the easier pages. */
const LINKS: Record<string, { href: string; title: string; text: string }[]> = {
  "2-27": [wires],
  "2-28": [symptom("cranks-wont-start"), wires],
  "2-36": [symptom("wont-crank"), wires],
  "2-38": [symptom("oil-pressure-gauge"), wires],
  "2-39": [symptom("no-lights"), symptom("turn-signals"), codes],
};
export const fieldLinks = (manual: string, para?: string | null) => (manual === FIELD_MANUAL && para && LINKS[para]) || [];
