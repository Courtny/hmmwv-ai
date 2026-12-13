/**
 * The STE/ICE-R diagnostic connector assembly (DCA) on the M1113/M1114: which vehicle wire lands
 * on which DCA pin. Hand-transcribed from foldout FO-15, "DCA Functional Flow and Location of Parts
 * Diagrams", in TM 9-2320-387-24-1 (figure p1199-img01), and checked against the battery circuit
 * drawing on page 2-93 (p153-img01) and the text of paragraph 2-45. Wire numbers as printed.
 */
export const DCA_MANUAL = "tm-9-2320-387-24-1";
export const DCA_FIGURE = "p1199-img01";
export const DCA_PATH = "/reference/dca-pinout/";

export type DcaPin = { pin: string; wire: string; to: string; note?: string };

/** Pins with a vehicle wire, in the order the foldout draws them. */
export const DCA_PINS: DcaPin[] = [
  { pin: "S", wire: "74B", to: "Starter solenoid", note: "Starter circuit sense. Jumped to T, it cranks the starter (see below)." },
  { pin: "T", wire: "81B", to: "Starter, battery terminal", note: "Battery voltage whenever the batteries are connected." },
  { pin: "E", wire: "6B", to: "Power stud" },
  { pin: "V", wire: "6C", to: "Power stud" },
  { pin: "M", wire: "3C", to: "Starter case ground (engine block)" },
  { pin: "X", wire: "8A", to: "Current shunt, (+) terminal", note: "Page 2-93 reads \"6A to X\"; the foldout prints 8A." },
  { pin: "Y", wire: "9A", to: "Current shunt, (-) terminal" },
  { pin: "W", wire: "7D", to: "Current shunt, (-) terminal" },
  { pin: "F", wire: "7B", to: "Current shunt, (-) terminal" },
  { pin: "f", wire: "762D", to: "Fuel supply transducer, pin 1" },
  { pin: "AA", wire: "762A", to: "Fuel supply transducer, pin 2" },
  { pin: "u", wire: "762B", to: "Fuel supply transducer, pin 3" },
  { pin: "v", wire: "762C", to: "Fuel supply transducer, pin 4" },
  { pin: "d", wire: "97A", to: "RPM sensor (pulse tachometer), pin 1" },
  { pin: "c", wire: "97B", to: "RPM sensor (pulse tachometer), pin 2" },
];

/** Every pin position the foldout draws on the DCA, bottom to top. */
export const DCA_ALL = [
  "A", "B", "C", "G", "H", "c", "d", "M", "S", "T", "X", "Y", "V", "E", "J", "F", "W", "AG", "D", "g", "k", "n", "w", "y",
  "AA", "AC", "K", "m", "x", "z", "AB", "AD", "p", "L", "f", "e", "b", "N", "O", "R", "U", "Z", "P", "a", "q", "s", "r", "h",
  "t", "j", "u", "v", "AE", "AF",
];

/** Sections of that manual that link to the pinout page, and any section holding the foldout. */
export const DCA_SECTIONS = ["2-27", "2-45", "2-46"];
export const linksDca = (manual: string, s: { id?: string | null; blocks: { t: string; id?: string }[] }) =>
  manual === DCA_MANUAL && ((!!s.id && DCA_SECTIONS.includes(s.id)) || s.blocks.some((b) => b.t === "fig" && b.id === DCA_FIGURE));

/**
 * Face positions of MIL-STD-1651 insert arrangement 32-22 (54 size-16 contacts), the insert of the
 * DCA receptacle (DLA cross-references NSN 5935-01-209-5594 to ITT Cannon CIR020AG-32-22S).
 * Coordinates are read off the catalog face view of the PIN insert, key at 12 o'clock, in a
 * 1050 x 1100 frame. The truck carries the SOCKET insert, whose face is the mirror image:
 * DcaFace flips x. Checked against two trucks' connectors (letters A, D, E, H, L, M, O, P, U, V
 * legible where the mirror puts them) and a third with S and T marked by a mechanic.
 */
export const DCA_FACE_PINVIEW: Record<string, [number, number]> = {
  A: [418, 150], B: [618, 150],
  C: [318, 205], D: [518, 205], E: [718, 205],
  F: [218, 260], G: [418, 260], H: [618, 260], J: [818, 260],
  K: [318, 315], L: [518, 315], M: [718, 315],
  N: [218, 375], O: [418, 375], P: [618, 375], R: [818, 375],
  S: [118, 435], T: [318, 430], U: [518, 430], V: [718, 430], W: [912, 435],
  X: [218, 490], Y: [418, 490], Z: [618, 490], a: [818, 485],
  b: [118, 545], c: [318, 545], d: [518, 545], e: [718, 545], f: [912, 545],
  g: [218, 605], h: [418, 605], j: [618, 600], k: [818, 605],
  m: [118, 665], n: [318, 660], p: [518, 665], q: [718, 660], r: [912, 665],
  s: [218, 720], t: [418, 720], u: [618, 725], v: [818, 720],
  w: [318, 775], x: [518, 780], y: [718, 780],
  AB: [218, 855], z: [418, 835], AA: [618, 835], AC: [822, 845],
  AD: [318, 925], AE: [718, 925],
  AF: [450, 970], AG: [590, 970],
};
