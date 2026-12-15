import type { Ref } from "./fieldRefs";

/**
 * Wire number lookup, /reference/wires/. Hand-transcribed from the circuit drawings and test
 * flowcharts of TM 9-2320-387-24-1 (M1113/M1114), each read off the page scan, not the text layer.
 * Every number was also found in an M998 series manual: M998_SOURCE is where TM 9-2320-280-20-1
 * draws or names it (read off that manual's page scans; it is not on the site yet, so no link), and
 * `m998` is the paragraph of TM 9-2320-280-34 that names it at the same part. A wire with neither
 * fails the build. Keep `note` for places where a manual disagrees with itself or the two differ.
 */
export const WIRES_PATH = "/reference/wires/";

export type Circuit = "Starting" | "Run power" | "Injection pump" | "Glow plugs" | "Gauges and warning lamps" | "Lights and horn" | "Charging" | "Grounds";
export type Wire = { n: string; c: Circuit; from: string; to: string; does: string; note?: string; refs: Ref[]; m998?: string };

const FO = (n: number, pdf: number): Ref => [pdf, `FO-${n}`];
const START = FO(8, 1192), GLOW = FO(9, 1193), GAUGE = FO(10, 1194), LIGHT = FO(11, 1195), CHG = FO(6, 1190);

export const WIRES: Wire[] = [
  // Starting
  { n: "6A", c: "Starting", from: "Battery box, power stud (+)", to: "Starter motor, battery terminal", does: "Main positive cable. Battery voltage at all times.", refs: [START, [326, "2-270"]], m998: "3-23" },
  { n: "7A", c: "Starting", from: "Battery box, shunt (-)", to: "Starter motor, ground terminal", does: "Main negative cable.", refs: [START], m998: "3-23" },
  { n: "68", c: "Starting", from: "Battery 1", to: "Battery 2", does: "Jumper that puts the two batteries in series for 24 volts.", refs: [START] },
  { n: "81A", c: "Starting", from: "Starter motor, battery terminal", to: "Protective control box, engine connector E", does: "Battery feed to the protective control box. Battery voltage at all times, even with the rotary switch off.", refs: [START, [342, "2-286"]], m998: "3-23" },
  { n: "81B", c: "Starting", from: "Starter motor, battery terminal", to: "Diagnostic connector (DCA), pin T", does: "Battery voltage sense lead for the test set.", note: "FO-8 prints 81A for this lead; page 2-94 and FO-15 print 81B.", refs: [[154, "2-94"]], m998: "3-23" },
  { n: "11A", c: "Starting", from: "Protective control box, body connector G", to: "Rotary switch, terminal B", does: "Feeds the rotary switch. Battery voltage at all times.", refs: [START, [340, "2-284"]], m998: "6-9" },
  { n: "14A", c: "Starting", from: "Rotary switch, terminal S", to: "Neutral safety switch", does: "Start signal. Battery voltage only while the rotary switch is held in START.", refs: [START, [332, "2-276"]], m998: "6-9" },
  { n: "14B", c: "Starting", from: "Neutral safety switch", to: "Protective control box, body connector A", does: "Start signal after the neutral safety switch. Live only in START with the shifter in park or neutral.", refs: [START, [332, "2-276"]], m998: "6-9" },
  { n: "74A", c: "Starting", from: "Protective control box, engine connector I", to: "Starter solenoid, switch terminal", does: "Fires the starter. Battery voltage only while cranking.", refs: [START, [326, "2-270"], [336, "2-280"]], m998: "3-23" },
  { n: "74B", c: "Starting", from: "Starter solenoid, switch terminal", to: "Diagnostic connector (DCA), pin S", does: "Starter solenoid sense lead for the test set.", refs: [START, [154, "2-94"]], m998: "3-23" },
  // Run power
  { n: "29A", c: "Run power", from: "Rotary switch, terminal R", to: "Junction with 29B and 29C", does: "Run power. Battery voltage in both RUN and START.", refs: [[197, "2-137"], [334, "2-278"]], m998: "6-9" },
  { n: "29B", c: "Run power", from: "Junction with 29A", to: "Circuit breaker 2", does: "Run power to the gauges, warning lamps and wipers.", refs: [GAUGE, [370, "2-316"]] },
  { n: "29C", c: "Run power", from: "Junction with 29A", to: "Protective control box, body connector B", does: "Tells the protective control box the switch is in RUN. Without it the box feeds neither the fuel solenoid nor the starter.", note: "FO-6 prints pin D for this wire; pages 2-95, 2-137 and 2-278 print B.", refs: [[197, "2-137"], [334, "2-278"]] },
  { n: "29D", c: "Run power", from: "Circuit breaker 2", to: "Gauge and warning lamp feeds", does: "Run power after the breaker. If every gauge is dead, test here.", refs: [GAUGE, [370, "2-316"]] },
  // Injection pump
  { n: "54A", c: "Injection pump", from: "Protective control box, engine connector A, through 569", to: "Fuel solenoid on the injection pump", does: "Opens the fuel solenoid. Battery voltage in RUN; no power here means no fuel and no start. Normal draw is about 1.3 to 1.5 amps.", refs: [[170, "2-110"], [171, "2-111"], [197, "2-137"]], m998: "4-6" },
  { n: "569B", c: "Injection pump", from: "Cold-advance switch", to: "Cold-advance solenoid on the injection pump", does: "Advances pump timing about 3 to 5 degrees on a cold engine. Live in RUN below about 90°F (33°C) engine temperature, dead once the switch opens above 120°F (49°C). Losing voltage here as the engine warms up is normal, and it makes a poor source for accessories.", note: "On some M998 series trucks this wire is tagged 569D.", refs: [[195, "2-135"], [171, "2-111"], [194, "2-134"]], m998: "4-6" },
  { n: "569", c: "Injection pump", from: "Junction of 5A and 569A", to: "Cold-advance switch", does: "Feeds the cold-advance switch. Battery voltage in RUN at any engine temperature.", note: "Page 2-137 also labels the run from control box pin A toward the fuel solenoid 569. FO-6 prints 589D for the cold-advance lead, likely a misprint for 569D.", refs: [[195, "2-135"], [194, "2-134"]] },
  { n: "569A", c: "Injection pump", from: "Protective control box", to: "Cold-advance switch circuit", does: "Run power from the protective control box to the cold-advance circuit.", note: "Page 2-96 uses 569A for the alternator lead at the control box.", refs: [[195, "2-135"]], m998: "3-26" },
  { n: "315A", c: "Injection pump", from: "5A junction", to: "Throttle position (TP) sensor, or the kickdown switch on three-speed trucks", does: "Run power branch to the transmission controls.", note: "The trouble code text uses Circuit 315A for the 2-3 shift solenoid ground.", refs: [CHG, [155, "2-95"]] },
  // Glow plugs
  { n: "571A", c: "Glow plugs", from: "Wait-to-start lamp", to: "Protective control box, body connector E", does: "Ground side of the wait-to-start lamp, switched by the control box.", refs: [GLOW, [372, "2-318"]], m998: "6-9" },
  { n: "27F", c: "Glow plugs", from: "29D", to: "Wait-to-start lamp", does: "Run power to the wait-to-start lamp.", refs: [GAUGE, [372, "2-318"]], m998: "6-9" },
  { n: "499", c: "Glow plugs", from: "Glow plug controller, socket 3", to: "Protective control box, engine connector B", does: "Controller output that closes the glow plug relay in the control box.", note: "Page 2-97 prints 459 for the same lead; FO-9 prints 499.", refs: [GLOW] },
  { n: "570", c: "Glow plugs", from: "Glow plug relay output in the protective control box", to: "Glow plug controller, socket 4", does: "Tells the controller the glow plugs are on, which heats its cycle timer.", refs: [GLOW] },
  { n: "575A", c: "Glow plugs", from: "Protective control box, engine connector D", to: "The eight glow plugs", does: "Glow plug power. On for up to 9 seconds, then cycling about 1 second on and 15 off until the engine starts.", refs: [GLOW] },
  // Gauges
  { n: "27P", c: "Gauges and warning lamps", from: "29D", to: "Gauge feeds 27G, 27H, 27J and 567A", does: "Run power shared by the four gauges.", note: "Page 2-96 prints 27D for this wire; FO-10 and page 2-316 print 27P.", refs: [GAUGE, [370, "2-316"]] },
  { n: "27H", c: "Gauges and warning lamps", from: "27P", to: "Oil pressure gauge", does: "Run power to the oil pressure gauge.", refs: [GAUGE, [396, "2-342"]] },
  { n: "36A", c: "Gauges and warning lamps", from: "Oil pressure gauge", to: "Oil pressure sending unit", does: "Signal wire. Off the sender, the gauge should read above 120 psi; touched to engine ground, at or below zero.", refs: [GAUGE, [396, "2-342"], [398, "2-344"]], m998: "3-23" },
  { n: "58G", c: "Gauges and warning lamps", from: "Oil pressure gauge", to: "Gauge ground 58B", does: "Ground for the oil pressure gauge.", refs: [GAUGE, [396, "2-342"]] },
  { n: "27G", c: "Gauges and warning lamps", from: "27P", to: "Coolant temperature gauge", does: "Run power to the temperature gauge.", refs: [GAUGE, [400, "2-346"]] },
  { n: "33A", c: "Gauges and warning lamps", from: "Coolant temperature gauge", to: "33B at the body harness connector", does: "Signal wire, body side.", refs: [GAUGE], m998: "3-23" },
  { n: "33B", c: "Gauges and warning lamps", from: "33A at the engine harness connector", to: "Coolant temperature sending unit", does: "Signal wire, engine side.", refs: [GAUGE, [402, "2-348"]], m998: "3-4" },
  { n: "58E", c: "Gauges and warning lamps", from: "Coolant temperature gauge", to: "Gauge ground 58B", does: "Ground for the temperature gauge.", refs: [GAUGE] },
  { n: "27J", c: "Gauges and warning lamps", from: "27P", to: "Fuel gauge", does: "Run power to the fuel gauge.", refs: [GAUGE, [392, "2-338"]] },
  { n: "28A", c: "Gauges and warning lamps", from: "Fuel gauge", to: "Fuel sending unit", does: "Signal wire for the fuel gauge.", refs: [GAUGE, [394, "2-340"]], m998: "6-9" },
  { n: "58H", c: "Gauges and warning lamps", from: "Fuel gauge", to: "Gauge ground 58B", does: "Ground for the fuel gauge.", refs: [GAUGE] },
  { n: "567A", c: "Gauges and warning lamps", from: "27P", to: "Voltmeter", does: "Run power to the voltmeter, and the voltage it reads.", refs: [GAUGE, [386, "2-332"]] },
  { n: "58F", c: "Gauges and warning lamps", from: "Voltmeter", to: "Gauge ground 58B", does: "Ground for the voltmeter.", refs: [GAUGE] },
  { n: "27L", c: "Gauges and warning lamps", from: "29D", to: "Brake warning lamp", does: "Run power to the brake warning lamp.", refs: [GAUGE, [378, "2-324"]], m998: "6-9" },
  { n: "67D", c: "Gauges and warning lamps", from: "Brake warning lamp", to: "Parking brake and brake pressure switches", does: "Ground side of the brake warning lamp. The lamp lights when a switch grounds it.", refs: [GAUGE, [379, "2-325"]], m998: "6-9" },
  // Lights
  { n: "15A", c: "Lights and horn", from: "Protective control box, body connector F", to: "Light switch, socket F", does: "Feeds every exterior light and the horn. If nothing works, test here first.", refs: [LIGHT, [429, "2-376"]] },
  { n: "16A", c: "Lights and horn", from: "Light switch, socket M", to: "Headlight dimmer switch", does: "Headlight power to the dimmer.", refs: [LIGHT], m998: "6-9" },
  { n: "17A", c: "Lights and horn", from: "Dimmer switch, high", to: "Headlights, high beam", does: "High beam. Branches to 17B (indicator lamp) and 17C (headlights).", refs: [LIGHT], m998: "6-9" },
  { n: "18A", c: "Lights and horn", from: "Dimmer switch, low", to: "Headlights, low beam", does: "Low beam.", refs: [LIGHT], m998: "6-9" },
  { n: "19A", c: "Lights and horn", from: "Light switch, socket D", to: "Blackout headlight", does: "Blackout drive light.", refs: [LIGHT] },
  { n: "20A", c: "Lights and horn", from: "Light switch, socket E", to: "Blackout markers and tail lamps", does: "Blackout marker circuit.", refs: [LIGHT] },
  { n: "21A", c: "Lights and horn", from: "Light switch, socket H", to: "Park lamps, side markers and tail lamps", does: "Service parking and tail lights.", refs: [LIGHT] },
  { n: "22A", c: "Lights and horn", from: "Light switch, socket C", to: "Turn signal switch, terminal D", does: "Brake light signal. It passes through the turn signal switch on its way to the rear lamps, so a bad turn signal switch can kill the brake lights.", refs: [LIGHT, [435, "2-382"]] },
  { n: "23A", c: "Lights and horn", from: "Light switch, socket N", to: "Blackout stop lamps", does: "Blackout brake lights.", refs: [LIGHT] },
  { n: "40A", c: "Lights and horn", from: "Light switch, socket B", to: "Instrument panel lamps and shift indicator", does: "Dash and shifter illumination.", refs: [LIGHT] },
  { n: "75A", c: "Lights and horn", from: "Stop lamp switch", to: "Light switch, socket A", does: "Brake switch output back to the light switch. Live when the pedal is pressed.", refs: [LIGHT], m998: "6-9" },
  { n: "75B", c: "Lights and horn", from: "Light switch, socket K", to: "Stop lamp switch", does: "Power out to the brake light switch.", refs: [LIGHT], m998: "6-9" },
  { n: "467A", c: "Lights and horn", from: "Light switch, socket J", to: "Junction with 467B, 467C and 26A", does: "Feeds the turn signals, horn and back-up lights.", refs: [LIGHT] },
  { n: "467B", c: "Lights and horn", from: "467A", to: "Turn signal switch, terminal G", does: "24 volt feed for the turn signals and hazards.", refs: [LIGHT, [435, "2-382"]] },
  { n: "467C", c: "Lights and horn", from: "467A", to: "Back-up lamp switch", does: "Feeds the back-up lights.", refs: [LIGHT], m998: "6-9" },
  { n: "26A", c: "Lights and horn", from: "467A", to: "Horn", does: "Feeds the horn.", refs: [LIGHT], m998: "6-9" },
  { n: "325A", c: "Lights and horn", from: "Turn signal flasher, terminal A", to: "Turn signal switch, terminal H", does: "Flashed output from the flasher back to the switch.", refs: [[435, "2-382"]] },
  { n: "325B", c: "Lights and horn", from: "Turn signal switch, terminal F", to: "Turn signal flasher, terminal B", does: "Steady feed to the flasher.", refs: [[435, "2-382"]] },
  { n: "460A", c: "Lights and horn", from: "Turn signal switch, terminal A", to: "Right front turn signal", does: "Right front signal. The right rear lead, 22-460A, leaves from terminal E and also carries the brake light.", refs: [[435, "2-382"]] },
  { n: "461A", c: "Lights and horn", from: "Turn signal switch, terminal B", to: "Left front turn signal", does: "Left front signal. The left rear lead, 22-461A, leaves from terminal C and also carries the brake light.", refs: [[435, "2-382"]] },
  // Charging
  { n: "2A", c: "Charging", from: "Alternator, AC tap", to: "Protective control box, engine connector G", does: "Tells the control box the engine is running, which locks out the starter.", refs: [CHG, [155, "2-95"]], m998: "3-23" },
  { n: "5A", c: "Charging", from: "Alternator, energize terminal", to: "Protective control box, engine connector F", does: "Energizes the alternator. Battery voltage in RUN.", note: "The last run into the control box is printed 5B on FO-8 and 569 on FO-6.", refs: [CHG, [155, "2-95"], [194, "2-134"]], m998: "3-23" },
  { n: "3B", c: "Charging", from: "Alternator, negative stud", to: "Vehicle ground, through 3A", does: "Alternator ground.", refs: [CHG], m998: "3-23" },
  // Grounds
  { n: "3A", c: "Grounds", from: "Left cylinder head", to: "Ground junction with 3C and 3D", does: "Engine ground. Shares its capscrew with gauge ground 58A.", refs: [[150, "2-90"], [151, "2-91"]], m998: "3-4" },
  { n: "3C", c: "Grounds", from: "Body", to: "Ground junction with 3A", does: "Engine to body ground.", note: "FO-15 also uses 3C for the starter ground sense lead to the diagnostic connector.", refs: [[150, "2-90"], [151, "2-91"]], m998: "6-8" },
  { n: "57A", c: "Grounds", from: "Body ground", to: "Dash, flasher, washer and control box grounds", does: "Common body ground for the 57 series leads.", refs: [[151, "2-91"]], m998: "6-9" },
  { n: "57B", c: "Grounds", from: "Protective control box, body connector D", to: "57 series ground junction", does: "Ground for the protective control box.", refs: [CHG, [151, "2-91"]] },
  { n: "58A", c: "Grounds", from: "58B at the engine harness connector", to: "Left cylinder head, rear", does: "Ground for all four gauges. If every gauge misbehaves together, check this.", refs: [GAUGE, [151, "2-91"]], m998: "3-4" },
  { n: "58B", c: "Grounds", from: "Gauge grounds 58E, 58F, 58G and 58H", to: "58A at the body harness connector", does: "Gauge ground, body side.", refs: [GAUGE, [151, "2-91"]], m998: "3-23" },
];

/** Where TM 9-2320-280-20-1 (M998 series troubleshooting) shows each wire. */
const M998_PLACES: [place: string, wires: string][] = [
  ["foldout FO-8", "6A 7A 68 81A 11A 14A 14B 74A 74B 2A"],
  ["foldout FO-16", "81B"],
  ["foldout FO-10", "29A 29B 29C 29D 27P 27H 36A 58G 27G 33A 33B 58E 27J 28A 58H 567A 58F 27L 67D 27F 571A 58A 58B 5A"],
  ["foldout FO-9", "499 570 575A"],
  ["foldout FO-11", "15A 16A 17A 18A 19A 20A 21A 22A 23A 40A 75A 75B 467A 467B 467C 26A"],
  ["page 2-396", "325A 325B 460A 461A"],
  ["foldout FO-6", "3B 3A 57B 315A 569"],
  ["page 2-106", "54A"],
  ["page 2-111", "569B"],
];
export const M998_SOURCE = new Map(M998_PLACES.flatMap(([place, list]) => list.split(" ").map((n) => [n, place] as const)));
for (const w of WIRES) if (!M998_SOURCE.has(w.n) && !w.m998) throw new Error(`wires: ${w.n} has no M998 series source`);

export const CIRCUITS = [...new Set(WIRES.map((w) => w.c))];
export const wireId = (n: string) => `w-${n.toLowerCase()}`;
export const wireHref = (n: string) => {
  if (!WIRES.some((w) => w.n === n)) throw new Error(`wires: no entry for ${n}`);
  return `${WIRES_PATH}#${wireId(n)}`;
};
const seen = new Set<string>();
for (const w of WIRES) { if (seen.has(w.n)) throw new Error(`wires: ${w.n} listed twice`); seen.add(w.n); }
