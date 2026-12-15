/**
 * "Usable on" codes (UOC) printed in the parts lists, in model names. Key as printed in both
 * TM 9-2320-280-24P-1 (Special Information) and TM 9-2815-237-34P (PDF page 13), which agree; the
 * last two codes are in the second only. "W/W" is "with winch". TB 9-2320-335-13&P uses other codes
 * and prints no key we have found, so its rows get no fit line.
 */
const KEY: Record<string, string> = {
  H11: "M966", H16: "M996", H15: "M997", H13: "M998", H17: "M1025", H18: "M1026 W/W", H20: "M1035", H21: "M1037", H14: "M1038 W/W",
  H28: "M1042 W/W", H25: "M1043", H26: "M1044 W/W", H24: "M1045", H27: "M1046 W/W", HVY: "M1097",
  A11: "M966A1", B16: "M996A1", A15: "M997A1", A13: "M998A1", B17: "M1025A1", B18: "M1026A1 W/W", A20: "M1035A1", A14: "M1038A1 W/W",
  A25: "M1043A1", A26: "M1044A1 W/W", A24: "M1045A1", A27: "M1046A1 W/W", AVY: "M1097A1",
  B15: "M997A2", C17: "M1025A2", B20: "M1035A2", B25: "M1043A2", B24: "M1045A2", BVY: "M1097A2", MMM: "M1121", NNN: "M1123",
  XAA: "M1113", XBB: "M1114",
};
const ORDER = Object.values(KEY);
const COVERED = new Set(["tm-9-2320-280-24p-1", "tm-9-2320-280-24p-2", "tm-9-2815-237-34p"]);

export type Fits = { all: true } | { all: false; models: string[]; unknown: string[] };

/** Which trucks a parts row fits; null when its manual's codes cannot be read. */
export function fitsOf(manual: string, desc: string): Fits | null {
  if (!COVERED.has(manual)) return null;
  const printed = desc.split(/\bUOC\s*[:;]/).slice(1).join(" ");
  if (!printed) return /\bUOC\b/.test(desc) ? null : { all: true };
  const codes = [...new Set(printed.split(/[^A-Z0-9]+/).filter(Boolean))];
  const models = codes.filter((c) => KEY[c]).map((c) => KEY[c]).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const unknown = codes.filter((c) => !KEY[c] && /^([A-Z]\d\d|HPM|KTV)$/.test(c));
  return models.length || unknown.length ? { all: false, models, unknown } : null;
}
