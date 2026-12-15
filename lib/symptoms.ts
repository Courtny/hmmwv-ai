import type { Ref } from "./fieldRefs";

/**
 * Symptom pages, /troubleshooting/<slug>/. Each step restates one box of a test flowchart in
 * TM 9-2320-387-24-1, read off the page scan and compared with the same chart in TM 9-2320-280-20-1. `{54A}` in text links to that wire's entry.
 * Anything that is not from the manual goes in `extra`, which the page labels as such.
 */
export const TROUBLE_PATH = "/troubleshooting/";

export type Step = { ask: string; how?: string; yes: string; no: string; ref: Ref };
export type Symptom = {
  slug: string; /** Checks name the protective control box; some trucks have a distribution box. */ box?: boolean; title: string; asks: string[]; short: string; lead: string;
  danger?: string[]; caution?: string[]; first?: string[]; steps: Step[]; after?: string; extra?: string; wires: string[]; figure: string;
};

const PCB = [
  "The protective control box has battery voltage at all times. Disconnect the negative battery cable before you unplug or reconnect its harness.",
];
const OHMS = "Disconnect the negative battery cable before any continuity check. Under 5 ohms counts as continuity.";

export const SYMPTOMS: Symptom[] = [
  {
    slug: "no-lights", title: "No exterior lights work", short: "All lights dead",
    asks: ["All my lights died while driving", "The light switch does nothing", "No headlights, tail lights or turn signals"],
    lead: "When every exterior light quits at once, one feed is usually to blame: wire 15A, from the protective control box to the light switch. Two voltage checks tell you whether it is the switch, the wire or the box.",
    danger: PCB, caution: [OHMS],
    steps: [
      { ask: "Do any lights work at all?", yes: "The main feed is good. Go to the checks for a single light below.", no: "Go to step 2.", ref: [429, "2-376"] },
      { ask: "Is there battery voltage at socket F of the light switch harness connector?", how: "This is wire {15A}. Meter on DC volts, at least a 40 volt scale, black lead to ground.", yes: "The light switch is faulty.", no: "Go to step 3.", ref: [429, "2-376"] },
      { ask: "Is there battery voltage at pin F of the protective control box body connector, on the box itself?", yes: "Repair or replace wire {15A}.", no: "Replace the protective control box.", ref: [429, "2-376"] },
    ],
    after: "If only some lights are out: make sure the switch is set so that light should be on, check the socket and connections for corrosion, then try a bulb you know works. If it still fails, check for battery voltage at the socket and for continuity from the socket to ground. The manual calls burned-out bulbs and loose or corroded connections the most common lighting problems. The dash gauges are no guide here: they run on a separate circuit, through the rotary switch and circuit breaker 2, so they can work while every exterior light is dead.",
    wires: ["15A", "16A", "21A", "467A", "81A"], figure: "p1195-img01",
  },
  {
    slug: "turn-signals", title: "Turn signals dim, fast, slow or dead on one side", short: "Turn signal trouble",
    asks: ["Left blinker is dim and slow, right side is fast and bright", "LED lights broke my turn signals", "Turn signals work on one side only"],
    lead: "A weak or dead signal on one side comes down to voltage in, ground out, or the turn signal switch. The manual has no flowchart for this one, but it gives the voltage points, the ground points and the pin-by-pin switch test.",
    caution: [OHMS],
    steps: [
      { ask: "With the signal on, is there battery voltage at that lamp's connector?", how: "Front lamps: {460A} right, {461A} left. Rear lamps use a lead marked 460-461-22, shared with the brake light. The reading will pulse.", yes: "Go to step 2.", no: "Go to step 3.", ref: [433, "2-380"] },
      { ask: "Is there continuity from the lamp's mounting studs and strap to the negative battery cable?", yes: "Wiring to the lamp is good. Replace the bulb or lamp.", no: "Clean or repair the lamp ground.", ref: [431, "2-378"] },
      { ask: "Is there 24 volts at terminal G of the turn signal switch?", how: "Wire {467B}, fed from light switch socket J.", yes: "Go to step 4.", no: "Trace {467B} and {467A} back to the light switch.", ref: [435, "2-382"] },
      { ask: "Does the turn signal switch pass its pin test?", how: "Left: H to B and C, D to E, F to G. Right: H to A and E, C to D, F to G. Hazard: H to A, B, C and E, and F to G (on switch P/N 12339312-1, H to D as well).", yes: "Check the flasher and its leads, {325A} and {325B}.", no: "Replace the turn signal switch.", ref: [436, "2-383"] },
    ],
    extra: "The manual was written for bulbs. LED lamps draw far less current, and a flasher made for bulbs can blink fast, slow or not at all with them. If the trouble started with an LED swap, or the two sides have different lamps, try matching lamps on both sides first.",
    wires: ["467A", "467B", "325A", "325B", "460A", "461A", "22A"], figure: "p1195-img01",
  },
  {
    slug: "oil-pressure-gauge", title: "Oil pressure gauge not working", short: "Oil pressure gauge dead",
    asks: ["Oil pressure gauge does not move", "New gauge and sender, still no reading", "Oil pressure gauge pegged high"],
    lead: "Five checks split the gauge, the sending unit and the three wires between them: 27H is power, 58G is ground and 36A is the signal. The last two checks need no meter.",
    caution: ["A dead gauge looks the same as no oil pressure. Confirm real pressure with a mechanical gauge before you run the engine.", OHMS],
    first: ["If every gauge is dead, start at circuit breaker 2 instead: check for battery voltage at {29B} going in and {29D} coming out, with the rotary switch in RUN (page 2-316). If the gauges all misread together, check their shared ground, {58A}."],
    steps: [
      { ask: "Disconnect wire 27H at the gauge. With the rotary switch in RUN, does the wire have battery voltage?", yes: "Go to step 2.", no: "Repair {27H}.", ref: [396, "2-342"] },
      { ask: "Switch off. Is there continuity from wire 58G at the gauge to engine or body ground?", yes: "Go to step 3.", no: "Repair {58G}.", ref: [396, "2-342"] },
      { ask: "Disconnect wire 36A at the gauge and at the sending unit. Is there continuity through the wire?", yes: "Reconnect it at the gauge and go to step 4.", no: "Repair {36A}.", ref: [396, "2-342"] },
      { ask: "Reconnect 27H. Leave 36A off the sending unit and not touching metal. In RUN, does the gauge read off scale above 120 psi?", yes: "Go to step 5.", no: "Replace the gauge (para. 4-16).", ref: [398, "2-344"] },
      { ask: "In RUN, touch the sending unit end of 36A to engine ground. Does the gauge read at or below zero?", yes: "Replace the sending unit (para. 4-29).", no: "Replace the gauge (para. 4-16).", ref: [398, "2-344"] },
    ],
    wires: ["27H", "58G", "36A", "27P", "58A"], figure: "p1194-img01",
  },
  {
    slug: "wont-crank", box: true, title: "Engine will not crank", short: "Will not crank",
    asks: ["Nothing happens when I turn the switch to START", "New starter switch, still no crank", "Where to test the neutral safety switch"],
    lead: "The start signal runs from the rotary switch, through the neutral safety switch and the protective control box, to the starter solenoid. Follow the voltage along that path and the dead spot shows itself.",
    danger: ["Put the transmission in neutral or park, set the parking brake, and keep clear of the belts and fan. The engine can crank during these tests.", ...PCB], caution: [OHMS],
    first: ["Check every cable and connection first: batteries, starter, solenoid, rotary switch and protective control box. The manual calls bad connections a very common problem."],
    steps: [
      { ask: "Is battery voltage at least 20 volts?", yes: "Go to step 2.", no: "Charge or replace the batteries.", ref: [326, "2-270"] },
      { ask: "Is there battery voltage at the starter motor, wire 6A?", yes: "Go to step 3.", no: "Clean and tighten the battery terminals, then check cable {6A}.", ref: [326, "2-270"] },
      { ask: "With the switch held in START, is there battery voltage at the solenoid terminal, wire 74A?", yes: "The start signal is good. Check that the engine is free to turn, then replace the starter (page 2-272).", no: "Go to step 4.", ref: [326, "2-270"] },
      { ask: "Disconnect wire 14A at the neutral safety switch. In START, does the wire have battery voltage?", yes: "Go to step 6.", no: "Go to step 5.", ref: [332, "2-276"] },
      { ask: "Disconnect wire 11A at the rotary switch. Does the wire have battery voltage?", yes: "Check the rotary switch for continuity from B to S in START. None: replace the switch. Good: repair {14A}.", no: "Check {11A} and {81A}. If both are good, replace the protective control box.", ref: [340, "2-284"] },
      { ask: "Disconnect wire 14B too. Is there continuity across the neutral safety switch?", yes: "Go to step 7.", no: "Replace the neutral safety switch.", ref: [332, "2-276"] },
      { ask: "Is there battery voltage at terminal R of the rotary switch in both RUN and START?", how: "Before this step the manual checks {14B} to control box socket A, and {29A} and {29C} to socket B, for continuity.", yes: "Go to step 8.", no: "Replace the rotary switch.", ref: [334, "2-278"] },
      { ask: "Battery negative off and the engine connector unplugged: is there continuity from pin I of that connector to wire 74A at the starter?", yes: "Replace the protective control box.", no: "Repair {74A}.", ref: [336, "2-280"] },
    ],
    extra: "There is also a shop shortcut that tests the starter by itself: jumping S to T on the diagnostic connector. It has its own warnings, on the DCA pinout page.",
    wires: ["6A", "81A", "11A", "14A", "14B", "29A", "29C", "74A"], figure: "p1192-img01",
  },
  {
    slug: "cranks-wont-start", title: "Engine cranks but will not start", short: "Cranks, will not start",
    asks: ["Cranks fine but no start", "Starts, then dies", "Hard to start when it is cold"],
    lead: "Start with the fuel solenoid: no voltage at wire 54A means no fuel, however long you crank. After that, check fuel supply, then the two cold-start circuits, the glow plugs and the cold advance.",
    danger: ["Diesel fuel is flammable. Catch it in a container and keep flames and sparks away.", "The engine may start during these checks. Keep clear of the belts and fan.", ...PCB], caution: [OHMS],
    steps: [
      { ask: "Disconnect the glow plug controller and wire 569B, with 54A still connected. In RUN, is there at least 17 volts at wire 54A?", how: "The M998 series manual checks current instead: at least 0.5 amps through the wire, 1.3 to 1.5 normal. Its cold advance wire may be tagged 569D.", yes: "Go to step 2.", no: "Trace {54A} back to control box engine connector A, then {29A} and {29C} from the rotary switch (page 2-136).", ref: [170, "2-110"] },
      { ask: "Reconnect those wires. While cranking, is fuel pressure above 3 psi, with about 1 pint in 30 seconds at the injection pump inlet?", yes: "Go to step 3.", no: "Check the fuel filter, the lines and the fuel pump (page 2-116).", ref: [170, "2-110"] },
      { ask: "Does the engine start and keep running with the fuel return line off the injection pump and run into a container?", yes: "Suspect a restricted return line. The chart continues on page 2-112.", no: "Go to step 4.", ref: [170, "2-110"] },
      { ask: "Did a stream of fuel come out of the injection pump return line while cranking?", yes: "Go to step 5.", no: "See the return line checks on page 2-131.", ref: [190, "2-130"] },
      { ask: "Is the glow plug circuit good?", how: "The wait-to-start lamp should come on in RUN with a cold engine, for no more than 9 seconds. Above 120°F it should stay off.", yes: "Go to step 6.", no: "Run the glow plug circuit tests (para. 2-37).", ref: [190, "2-130"] },
      { ask: "Engine below 90°F: disconnect wire 569B at the injection pump. In RUN, does the wire have battery voltage?", yes: "The manual's answer here is a faulty injection pump.", no: "Check {569} at the cold-advance switch. Voltage in but not out means a bad switch (page 2-134).", ref: [190, "2-130"] },
    ],
    wires: ["54A", "569B", "569", "29A", "29C", "575A", "571A"], figure: "p171-img01",
  },
];

export const symptomPath = (s: Symptom | string) => `${TROUBLE_PATH}${typeof s === "string" ? s : s.slug}/`;
