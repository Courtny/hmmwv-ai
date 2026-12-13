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
