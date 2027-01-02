import type { Ref } from "./fieldRefs";
import { WIRES } from "./wires";

/**
 * Electrical system guide, /electrical/. One entry per circuit: the parts, the wires between them, and
 * what is live in each switch position. Hand-written from the circuit foldouts and test pages of
 * TM 9-2320-387-24-1 (M1113/M1114), each read off the page scan, not the text layer. Wire numbers,
 * ends and descriptions come from lib/wires.ts (a run whose number is not there fails the build);
 * a run with `name` and no `wire` is one the manual draws without a number.
 * Every fact cites its page. Anything not from the manual goes in `owner`, which the page labels.
 * Diagram coordinates are on an 860 x 600 sheet. The 3D view of where the parts sit is the
 * electrical-map model (tools/models/assemblies/electrical-map.py).
 */
export const ELECTRICAL_PATH = "/electrical/";
export const circuitPath = (c: { slug: string }) => `${ELECTRICAL_PATH}${c.slug}/`;

export type Kind = "heavy" | "feed" | "signal" | "ground";
export type Part = { id: string; label: string; sub?: string; x: number; y: number; w: number; h: number; note: string; pins?: [label: string, x: number, y: number][] };
export type Run = { id: string; wire?: string; name?: string; kind: Kind; pts: [number, number][]; live: string[]; reads?: Record<string, string>; says?: string };
export type State = { id: string; label: string; note: string };
export type Fact = { t: string; ref: Ref };
export type Circuit = {
  slug: string; title: string; short: string; lead: string; foldout: Ref; figure: string;
  states: State[]; parts: Part[]; runs: Run[]; facts: Fact[]; numbers: [label: string, value: string, ref: Ref][];
  trouble: string[]; procedures: [label: string, para: string][]; layer: string; owner?: string[];
};

const FO8: Ref = [1192, "FO-8"], FO9: Ref = [1193, "FO-9"];
const ALWAYS = ["stop", "run", "start", "running"];

const starting: Circuit = {
  slug: "starting", title: "Starting circuit", short: "Starting", foldout: FO8, figure: "p1192-img01", layer: "Starting",
  lead: "Two heavy cables join the batteries to the starter and are live all the time. Everything else is a chain of small signals: the rotary switch asks for a start, the neutral safety switch passes it on only in park or neutral, and the protective control box fires the starter solenoid unless the engine is already running.",
  states: [
    { id: "stop", label: "Stop", note: "Switch off. The two cables and the feeds to the control box and rotary switch still carry battery voltage." },
    { id: "run", label: "Run", note: "Run power leaves the rotary switch and tells the control box the switch is on. Nothing reaches the starter yet." },
    { id: "start", label: "Start", note: "Held in START with the shifter in park or neutral. The start signal reaches the control box, which sends battery voltage down 74A to the solenoid, and the starter cranks." },
    { id: "running", label: "Engine running", note: "The alternator's AC tap tells the control box the engine is turning. The box will not fire the starter, even if the switch is turned to START." },
  ],
  parts: [
    { id: "bat", label: "Battery box", sub: "Two 12 volt batteries in series", x: 40, y: 30, w: 230, h: 110, note: "Under the right front seat. The power stud is the positive end and the current shunt is the negative end.", pins: [["Shunt (-)", 40, 100], ["Power stud (+)", 270, 60]] },
    { id: "starter", label: "Starter and solenoid", x: 40, y: 330, w: 230, h: 120, note: "Low on the right side of the engine. The battery terminal is also where the feed to the control box starts.", pins: [["Switch terminal", 270, 360], ["Battery terminal", 270, 410], ["Ground", 40, 430]] },
    { id: "pcb", label: "Protective control box", sub: "Starter control circuit", x: 420, y: 230, w: 240, h: 130, note: "Decides whether the starter may run. It needs battery feed, run power and the start signal, and it locks the starter out when the alternator says the engine is running.", pins: [["G", 560, 230], ["I", 420, 300], ["A", 660, 300], ["E", 470, 360], ["G", 490, 360], ["B", 610, 360]] },
    { id: "rot", label: "Rotary switch", sub: "STOP, RUN, START", x: 400, y: 470, w: 150, h: 90, note: "On the dash. Terminal B is the feed in, R is run power out and S is the start signal out.", pins: [["B", 490, 470], ["R", 550, 490], ["S", 550, 530]] },
    { id: "nss", label: "Neutral safety switch", x: 600, y: 500, w: 225, h: 60, note: "On the shift control. Closed only in park or neutral, so the start signal stops here in any other gear." },
    { id: "alt", label: "Alternator", sub: "AC tap", x: 650, y: 40, w: 170, h: 80, note: "Its AC tap is the control box's proof that the engine is turning." },
  ],
  runs: [
    { id: "68", wire: "68", kind: "heavy", pts: [[110, 95], [200, 95]], live: ALWAYS, says: "12 volts across each battery, 24 across the pair" },
    { id: "6A", wire: "6A", kind: "heavy", pts: [[270, 60], [340, 60], [340, 410], [270, 410]], live: ALWAYS, reads: { start: "Battery voltage, at least 18 volts while cranking" } },
    { id: "7A", wire: "7A", kind: "ground", pts: [[40, 100], [15, 100], [15, 430], [40, 430]], live: ALWAYS },
    { id: "81A", wire: "81A", kind: "feed", pts: [[270, 430], [470, 430], [470, 360]], live: ALWAYS },
    { id: "11A", wire: "11A", kind: "feed", pts: [[490, 360], [490, 470]], live: ALWAYS },
    { id: "29A", wire: "29A", kind: "feed", pts: [[550, 490], [610, 490], [610, 430]], live: ["run", "start", "running"] },
    { id: "29C", wire: "29C", kind: "signal", pts: [[610, 430], [610, 360]], live: ["run", "start", "running"] },
    { id: "14A", wire: "14A", kind: "signal", pts: [[550, 530], [600, 530]], live: ["start"] },
    { id: "14B", wire: "14B", kind: "signal", pts: [[825, 530], [842, 530], [842, 300], [660, 300]], live: ["start"] },
    { id: "74A", wire: "74A", kind: "signal", pts: [[420, 300], [380, 300], [380, 360], [270, 360]], live: ["start"] },
    { id: "2A", wire: "2A", kind: "signal", pts: [[735, 120], [735, 190], [560, 190], [560, 230]], live: ["running"], says: "Alternating signal from the alternator, present only with the engine turning" },
  ],
  facts: [
    { t: "The protective control box turns the dash lamps on and checks whether the engine is running. Its starter control and lockout circuit will not let the solenoid energize if the engine is running.", ref: FO8 },
    { t: "The neutral safety switch prevents the engine from starting if the transmission is not in neutral or park.", ref: FO8 },
    { t: "Bad connections are a very common problem. The manual checks every cable and connection at the batteries, starter, solenoid, rotary switch and control box before anything else.", ref: [304, "2-248"] },
    { t: "The cables in the battery box are checked by voltage drop. Each should drop less than 0.25 volt.", ref: [299, "2-242"] },
  ],
  numbers: [
    ["Each battery", "11 to 13 volts. A good battery has 12 volts at 70°F (22°C).", [299, "2-242"]],
    ["Battery voltage while cranking", "At least 18 volts", [304, "2-248"]],
    ["Voltage drop across each battery box cable", "Less than 0.25 volt", [299, "2-242"]],
  ],
  trouble: ["wont-crank"], procedures: [["Starter replacement", "4-8"], ["Rotary switch replacement", "4-7"], ["Protective control box maintenance", "4-5"], ["Battery cable maintenance", "4-73"], ["Starter power cables replacement", "4-77"]],
  owner: [
    "Owners in the repair group keep landing on grounds and lugs before parts: loose engine grounds on the driver side, a loose nut on the starter, and a starter wire with most of its strands broken at the lug have each stopped a truck from cranking.",
    "A loose connection can show full voltage on a meter and still not carry starter current, which is why the manual measures voltage drop under load.",
  ],
};

const GLOW_ON = ["on"], GLOW_RUN = ["on", "off", "warm"], GLOW_ALL = ["stop", "on", "off", "warm"];
const glow: Circuit = {
  slug: "glow-plugs", title: "Glow plug circuit", short: "Glow plugs", foldout: FO9, figure: "p1193-img01", layer: "Glow plugs",
  lead: "Eight glow plugs heat the prechambers so a cold engine will fire. A controller on the engine reads coolant temperature and closes a relay inside the protective control box, which sends battery power to all eight plugs at once. The controller then pulses them, and stops once the engine is warm.",
  states: [
    { id: "stop", label: "Stop", note: "Switch off. Only the battery feed into the control box is live." },
    { id: "on", label: "Run, cold: plugs on", note: "Below 120°F (49°C) the controller closes the glow plug relay. The plugs draw heavy current for up to 9 seconds and the wait-to-start lamp is lit." },
    { id: "off", label: "Run, cold: between pulses", note: "The cycle timer opens and the plugs rest for about 7 to 15 seconds, then come on again for about 1 second. The wait-to-start lamp stays off after the first cycle." },
    { id: "warm", label: "Run, warm", note: "At 120°F (49°C) the plugs stop cycling completely. The wait-to-start lamp does not come on at all." },
  ],
  parts: [
    { id: "feed", label: "Battery feed", sub: "From the starter terminal", x: 40, y: 250, w: 210, h: 70, note: "The control box has battery voltage at all times. Disconnect the negative battery cable before unplugging the box." },
    { id: "run", label: "Run power", sub: "Rotary switch in RUN", x: 40, y: 40, w: 210, h: 70, note: "Engine run power from the rotary switch, through the control box." },
    { id: "ctl", label: "Glow plug controller", sub: "Three thermal breakers", x: 350, y: 30, w: 260, h: 110, note: "Screwed into the water crossover, so it feels coolant temperature. Inside are an afterglow timer (160°F, 71°C), a cycle timer (120°F, 49°C) and a protection breaker (300°F, 149°C). Each is a switch with a small heater that opens when it gets hot.", pins: [["6", 350, 75], ["1", 610, 60], ["5", 610, 110], ["3", 440, 140], ["4", 520, 140]] },
    { id: "pcb", label: "Protective control box", sub: "Glow plug relay, lamp relay", x: 350, y: 230, w: 260, h: 120, note: "The power relay puts battery power on the plugs when all three breakers in the controller are closed. You can hear it click as the plugs cycle.", pins: [["E-B", 440, 230], ["E-F", 520, 230], ["E-D", 440, 350], ["B-E", 610, 320], ["B-D", 560, 350]] },
    { id: "plugs", label: "Glow plugs", sub: "Eight, one per cylinder", x: 350, y: 450, w: 260, h: 90, note: "Each threads into a cylinder head and grounds through the engine. A good plug measures between 1 and 2 ohms, typically 1.6." },
    { id: "lamp", label: "Wait lamp", sub: "Wait-to-start", x: 690, y: 290, w: 160, h: 60, note: "Next to the rotary switch. It comes on when the switch is turned to RUN, for no more than 9 seconds, and not at all above 120°F." },
    { id: "alt", label: "Alternator", sub: "AC tap", x: 700, y: 30, w: 150, h: 60, note: "Tells the afterglow timer the engine has started." },
    { id: "gnd", label: "Ground", x: 690, y: 400, w: 160, h: 50, note: "The controller and control box ground to the body. The plugs ground through the cylinder heads." },
  ],
  runs: [
    { id: "81A", wire: "81A", kind: "feed", pts: [[250, 285], [350, 285]], live: GLOW_ALL },
    { id: "runp", name: "Run power", kind: "feed", pts: [[250, 75], [350, 75]], live: GLOW_RUN, says: "Battery voltage. The manual calls this engine run primary; it enters controller socket 6." },
    { id: "ac", name: "AC tap", kind: "signal", pts: [[700, 60], [610, 60]], live: [], says: "Into controller socket 1. Present only with the engine turning." },
    { id: "499", wire: "499", kind: "signal", pts: [[440, 140], [440, 230]], live: GLOW_ON },
    { id: "570", wire: "570", kind: "signal", pts: [[520, 230], [520, 140]], live: GLOW_ON },
    { id: "575A", wire: "575A", kind: "heavy", pts: [[440, 350], [440, 450]], live: GLOW_ON, reads: { on: "Battery voltage. All eight together draw 74 to 125 amps, at least 100 when they are working properly." } },
    { id: "27F", wire: "27F", kind: "feed", pts: [[145, 40], [145, 14], [856, 14], [856, 320], [850, 320]], live: GLOW_RUN },
    { id: "571A", wire: "571A", kind: "ground", pts: [[690, 320], [610, 320]], live: GLOW_ON, says: "Ground side of the lamp. The control box completes it to light the lamp." },
    { id: "g1", name: "Ground 57", kind: "ground", pts: [[610, 110], [665, 110], [665, 435], [690, 435]], live: GLOW_ALL },
    { id: "g2", name: "Box ground", kind: "ground", pts: [[560, 350], [560, 415], [690, 415]], live: GLOW_ALL },
  ],
  facts: [
    { t: "The glow plugs first come on when the engine is below 120°F (49°C) and the rotary switch is turned to RUN. They stay on for up to 9 seconds, go off for about 7 to 15 seconds, then come on again for about 1 second, and keep cycling like that until the engine is started.", ref: [348, "2-293"] },
    { t: "After the engine starts they keep cycling until it is warm. At 120°F (49°C) they stop completely.", ref: [348, "2-293"] },
    { t: "With no meter, watch the volts gauge: it should jump about half an inch to the left when the plugs come on, and you should hear the power relay click.", ref: [348, "2-293"] },
    { t: "If most or all of the plugs are bad, suspect the control box or the controller. Plugs usually burn out from being on too long or not turning off at all.", ref: [350, "2-295"] },
    { t: "The wait-to-start lamp should not come on again unless the switch is turned to STOP and back to RUN.", ref: FO9 },
  ],
  numbers: [
    ["Current with the plugs on", "74 to 125 amps. 74 is only for weak batteries; expect at least 100.", [348, "2-293"]],
    ["Current with the plugs off", "3 to 8 amps", [348, "2-293"]],
    ["One glow plug", "1 to 2 ohms, typically 1.6", [350, "2-295"]],
    ["Reading current at the shunt", "100 millivolts across the shunt is 1,000 amps. Multiply millivolts by 10.", [348, "2-293"]],
    ["Thermal breakers in the controller", "Cycle timer 120°F (49°C), afterglow timer 160°F (71°C), protection 300°F (149°C)", FO9],
  ],
  trouble: ["cranks-wont-start"], procedures: [["Glow plug replacement", "3-38"], ["Glow plug controller/temperature sensor replacement", "4-29"], ["Protective control box maintenance", "4-5"], ["Wait-to-start lamp replacement", "4-17"]],
  owner: [
    "This page describes the original control box and separate controller. Many trucks now carry a replacement start box (EESS, Smart Start, Camotek), which the manuals do not cover. Their timing and wiring differ.",
    "Owners who maintain fleets say start boxes usually fail after battery trouble: low or undercharged batteries and voltage spikes. Keeping the batteries up is the cheapest protection.",
    "A manual push button in place of the controller gives no afterglow, and holding it too long burns plugs.",
  ],
};

export const CIRCUITS: Circuit[] = [starting, glow];

for (const c of CIRCUITS) {
  const ids = new Set(c.states.map((s) => s.id));
  for (const r of c.runs) {
    if (r.wire && !WIRES.some((w) => w.n === r.wire)) throw new Error(`electrical: ${c.slug} uses wire ${r.wire}, which is not in lib/wires.ts`);
    if (!r.wire && !r.name) throw new Error(`electrical: ${c.slug} run ${r.id} needs a wire or a name`);
    for (const s of [...r.live, ...Object.keys(r.reads ?? {})]) if (!ids.has(s)) throw new Error(`electrical: ${c.slug} run ${r.id} names state ${s}`);
  }
}

/** The 24 volt basics on the overview page. */
export const BASICS: Fact[] = [
  { t: "Two 12 volt batteries are joined in series by wire 68 to make 24 volts. Each battery should measure 11 to 13 volts on its own.", ref: [299, "2-242"] },
  { t: "The positive end is the power stud and the negative end is the current shunt, both at the battery box. Cable 6A runs from the stud to the starter and cable 7A from the shunt to the starter's ground terminal.", ref: FO8 },
  { t: "The shunt lets you read current without opening the circuit: 100 millivolts across it is 1,000 amps.", ref: [348, "2-293"] },
  { t: "The protective control box has battery voltage at all times, even with the rotary switch at STOP. Disconnect the negative battery cable before unplugging it.", ref: [350, "2-295"] },
];
