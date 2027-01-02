from cad import *
# Where the starting and glow plug parts sit, and roughly where the wires run between them. A map, not a teardown.
# Every electrical unit is a plain outside shape. Same axes as the engine bay map:
# X rearward from the front face of the engine, Y toward the right (passenger) side, Z up from the crankshaft line.
# Which wire joins which two parts is from foldouts FO-8 and FO-9 of TM 9-2320-387-24-1. Where each part sits is from
# the replacement drawings of TM 9-2320-280-20-2 (chapter 4). The path each wire takes is estimated.
M = "/manuals/tm-9-2320-280-20-2/"


def build():
    p = {}
    # ---- the truck around them, for bearings only
    eng = prism([(-150, -110), (150, -110), (190, 60), (330, 330), (230, 420), (60, 300), (-60, 300), (-230, 420), (-330, 330), (-190, 60)], 0, 720)
    p["ctx:engine"] = eng + rev([(722, 0), (722, 230), (800, 230), (880, 150), (1150, 140), (1150, 0)])
    p["ctx:frame"] = box(-800, 1600, -475, -385, -300, -150) + box(-800, 1600, 385, 475, -300, -150)
    p["ctx:cowl"] = box(655, 665, -700, 700, 380, 760) + box(770, 780, -700, 700, 520, 720)
    p["ctx:seat"] = box(1110, 1440, 240, 650, 190, 200) + box(1110, 1120, 240, 650, -80, 190) + box(1430, 1440, 240, 650, -80, 190)
    # ---- batteries, under the right front seat
    p["69:23"] = box(1135, 1290, 262, 438, -60, 170) + box(1135, 1290, 452, 628, -60, 170)
    p["69:28"] = box(1310, 1400, 270, 300, 110, 130)
    p["69:5"] = zcyl(90, 180, 14, 1350, 590) + zcyl(120, 132, 24, 1350, 590)
    # ---- starter and the two heavy cables
    starter = cyl(500, 715, 55, 245, -40) + cyl(560, 700, 28, 245, 45)
    p["44:2"] = starter
    p["44:18"] = hose([(1350, 590, 110), (1350, 590, -120), (900, 560, -120), (730, 360, -20), (706, 273, 45)], 9) - starter - p["69:5"]
    p["44:12"] = hose([(1355, 285, 110), (1355, 285, -110), (900, 300, -140), (640, 300, -120), (640, 262, -80)], 9) - starter - p["69:28"]
    # ---- control box on the cowl, with its engine and body connectors
    pcb = box(668, 760, -360, -200, 400, 540) + cyl(655, 668, 22, -320, 500) + cyl(655, 668, 22, -240, 500)
    p["49:4"] = pcb
    # ---- on the dash and the shifter
    p["51:3"] = cyl(760, 800, 22, -560, 620) + box(748, 760, -566, -554, 620, 660)
    p["47:1"] = cyl(762, 792, 10, -500, 650)
    p["99:20"] = box(1000, 1040, 40, 90, 230, 262)
    # ---- on the engine
    p["35:6"] = cyl(10, 190, 85, -290, 520)
    plugs = [ycyl(s * 300, s * 345, 7, x, 270) for x in (150, 290, 430, 570) for s in (1, -1)]
    p["20:1"] = group(plugs)
    p["66:2"] = zcyl(462, 512, 16, 30, 100) + zcyl(512, 530, 11, 30, 100)
    # ---- engine harness runs
    p["75:1a"] = hose([(690, 245, 74), (690, 200, 330), (640, -100, 470), (654, -240, 500)], 5) - starter       # 81A
    p["75:1b"] = hose([(654, -320, 488), (610, -200, 530), (600, 150, 360), (600, 245, 74)], 5) - starter       # 74A
    p["75:1c"] = hose([(191, -290, 560), (400, -330, 610), (630, -330, 575), (654, -320, 514)], 5) - p["35:6"]  # 2A and 5A
    rail = lambda s: hose([(570, s * 352, 270), (150, s * 352, 270)], 5)
    p["75:1d"] = group([hose([(654, -240, 484), (620, -120, 450), (610, 0, 450), (610, 352, 270)], 5), hose([(610, 0, 450), (610, -352, 270)], 5), rail(1), rail(-1)])  # 575A
    p["75:1e"] = hose([(30, 100, 535), (200, 60, 480), (560, -60, 480), (654, -228, 470)], 5) - p["66:2"]       # 499 and 570
    # ---- body harness runs
    p["81:1a"] = hose([(761, -280, 470), (825, -400, 560), (825, -560, 620), (801, -560, 620)], 5)              # 11A
    p["81:1b"] = hose([(801, -545, 606), (870, -300, 300), (1000, 0, 290), (1020, 65, 263)], 5)                 # 14A
    p["81:1c"] = hose([(1020, 90, 246), (1020, 140, 246), (900, 100, 420), (761, -230, 440)], 5)                # 14B
    p["81:1d"] = hose([(793, -500, 650), (840, -420, 600), (800, -320, 520), (761, -320, 520)], 5)              # 27F and 571A
    runs = [k for k in p if k.startswith(("75:1", "81:1"))]
    for i, k in enumerate(runs):                       # a wire stops at the face of the part it plugs into, and gives way to a wire drawn before it
        for solid in [pcb, p["51:3"], p["47:1"], p["99:20"]] + [p[j] for j in runs[:i]]:
            p[k] = p[k] - solid
    return p


P = lambda label, slug: [[label, M + slug + "/"]]
SPEC = dict(
    title="Electrical parts map", short="Electrical map", manual="tm-9-2320-280-24p-1", figure="",
    fits="Basic and A1 trucks with the 6.2 liter engine, the original protective control box and the separate glow plug controller.",
    lede="Where the starting and glow plug parts sit on the truck, and which parts each wire joins. Pick a circuit to light it up, then tap a part for its name and part number.",
    order="", steps=["Pick a circuit, or tap any part."],
    how_title="Finding your way around",
    items={
        "69:23": dict(name="Batteries", note="Two 12 volt batteries in series, under the right front seat.", links=P("Battery replacement and servicing", "4-79-battery-replacement-and-servicing") + [["Starting circuit, live", "/electrical/starting/"]]),
        "69:28": dict(name="Current shunt", note="The negative end of the battery pair. Current is read across it: 100 millivolts is 1,000 amps."),
        "69:5": dict(name="Power stud", note="The positive end. The starter cable and the feeds to the rest of the truck bolt to it.", links=P("Power feed through stud replacement", "4-74-power-feed-through-stud-replacement")),
        "44:2": dict(name="Starter", note="Low on the right side, at the back of the engine. Shown as a plain shape.", links=P("Starter replacement", "4-8-starter-replacement")),
        "44:18": dict(name="Positive cable (6A)", pn="12339316", note="From the power stud to the starter's battery terminal. Battery voltage at all times.", links=P("Starter power cables replacement", "4-77-starter-power-cables-replacement")),
        "44:12": dict(name="Ground cable (7A)", pn="12340048", note="From the shunt to the starter's ground terminal."),
        "49:4": dict(name="Protective control box", note="On the cowl. Its engine connector faces the engine bay and its body connector faces the cab. Which side of the cowl it sits on is estimated. Shown as a plain box.", links=P("Protective control box maintenance", "4-5-protective-control-box-maintenance")),
        "51:3": dict(name="Rotary switch", note="On the instrument panel: STOP, RUN and START.", links=P("Rotary switch replacement", "4-7-rotary-switch-replacement")),
        "47:1": dict(name="Wait-to-start lamp", pn="12338465", note="Next to the rotary switch.", links=P("Wait-to-start lamp replacement", "4-17-wait-to-start-lamp-replacement")),
        "99:20": dict(name="Neutral safety switch", note="On the shift control. It passes the start signal only in park or neutral."),
        "35:6": dict(name="Alternator", note="High on the left front of the engine. Its AC tap tells the control box the engine is turning. Shown as a plain shape."),
        "20:1": dict(name="Glow plugs", note="Eight, one per cylinder, threaded into the outer side of each cylinder head.", links=P("Glow plug replacement", "3-38-glow-plug-replacement") + [["Glow plug circuit, live", "/electrical/glow-plugs/"]]),
        "66:2": dict(name="Glow plug controller", pn="12338772", note="Screwed into the water crossover at the front of the engine, where it feels coolant temperature.", links=P("Glow plug controller replacement", "4-29-glow-plug-controller-temperature-sensor-replacement")),
        "75:1": dict(name="Engine wiring harness", note="The runs drawn are its leads 81A (starter to control box), 74A (control box to solenoid), 2A and 5A (alternator), 575A (glow plugs), and 499 and 570 (glow plug controller). Their paths are estimated."),
        "81:1": dict(name="Body wiring harness", note="The runs drawn are its leads 11A (control box to rotary switch), 14A and 14B (start signal through the neutral safety switch), and 27F and 571A (wait-to-start lamp). Their paths are estimated."),
    },
    layers=[
        dict(label="Batteries and cables", note="Two heavy cables join the batteries to the starter and are live all the time: 6A from the power stud and 7A from the shunt.",
             keys=["69:23", "69:28", "69:5", "44:18", "44:12", "44:2"]),
        dict(label="Starting", note="The rotary switch sends the start signal through the neutral safety switch to the control box, which fires the starter solenoid through 74A unless the alternator says the engine is running.",
             keys=["69:23", "69:5", "44:18", "44:12", "44:2", "75:1a", "49:4", "81:1a", "51:3", "81:1b", "99:20", "81:1c", "75:1b", "35:6", "75:1c"]),
        dict(label="Glow plugs", note="The controller on the water crossover closes a relay in the control box through 499. The box sends battery power down 575A to all eight plugs and lights the wait-to-start lamp.",
             keys=["75:1a", "49:4", "66:2", "75:1e", "75:1d", "20:1", "47:1", "81:1d", "51:3", "44:2"]),
    ],
    tags=["69:23", "44:2", "49:4", "51:3", "99:20", "35:6", "20:1", "66:2", "47:1"],
    moves={},
    colors={"69:23": "dark", "69:28": "brass", "69:5": "brass", "44:2": "dark", "44:18": "hot", "44:12": "olive", "49:4": "amber", "51:3": "steel", "47:1": "amber", "99:20": "steel",
            "35:6": "dark", "20:1": "brass", "66:2": "amber", "75:1a": "hot", "75:1b": "hot", "75:1c": "hot", "75:1d": "hot", "75:1e": "hot", "81:1a": "hot", "81:1b": "hot", "81:1c": "hot", "81:1d": "hot"},
    how=[["Front is at the left", "The engine is shown faintly for bearings. The cowl and dash are the two faint walls behind it, and the right front seat is the faint box at the back."],
         ["The batteries are in the cab", "They sit under the right front seat, a long way from the starter, which is why the two cables are so heavy."],
         ["The control box is the middle of everything", "Almost every wire here starts or ends at it."]],
    basis=["Every part is a plain shape that shows where it sits, not what it looks like inside. Which two parts each wire joins is printed in the circuit foldouts of TM 9-2320-387-24-1. The path each wire takes is estimated.",
           "Where each part mounts is from the replacement procedures in TM 9-2320-280-20-2. The side of the cowl the control box sits on is estimated.",
           "Grounds, the charging cable, lights and gauges are not drawn yet."],
    cut=None, view=[-.55, -.62, .75], ghost=[],
)
