from cad import *
# A map of the engine bay, not a teardown. Every part is a plain shape in its place.
# X: rearward from the front face of the engine. Y: toward the right (passenger) side. Z: up from the crankshaft line.
# Places are read off the replacement drawings of TM 9-2320-280-20-2 (chapters 3, 4, 7 and 8), the operator manual's
# descriptions ("located left rear of engine on firewall") and the photographs p072-img01 and p075-img03.
TILT, RC = 55, (-430, 0, 520)                      # the radiator lies back over the fan, on top of the shroud


def W(x, y, z):
    """A point given in the radiator's own frame (x through the core, z up its face)."""
    return (RC[0] + x * cos(TILT) + z * sin(TILT), RC[1] + y, RC[2] - x * sin(TILT) + z * cos(TILT))


R = lambda s: Pos(*RC) * Rot(0, TILT, 0) * s
FZ = 200                                           # fan and water pump line
XR = -150                                          # back wall of the fan shroud


def xz(points, y0, y1):
    """A flat shape drawn in side view (x, z), as thick as y0 to y1."""
    return Pos(0, y1, 0) * Rot(90, 0, 0) * slab(points, 0, y1 - y0)


def shroud():
    """A box under the radiator that ends in a ring around the fan."""
    a, b = W(56, 0, -320), W(56, 0, 320)
    top = (XR, a[2] + (XR - a[0]) / (b[0] - a[0]) * (b[2] - a[2]))
    side = [(a[0], a[2]), top, (XR, -75), (-330, -75)]
    s = xz(side, 336, 342) + xz(side, -342, -336)
    s += box(XR - 6, XR, -342, 342, -75, top[1]) - cyl(XR - 10, XR + 5, 262, 0, FZ)
    s += xz([(XR, -75), (-330, -75), (a[0], a[2]), (a[0] + 9, a[2]), (-327, -69), (XR, -69)], -342, 342)
    return s + ring(-250, XR, 262, 280, 0, FZ)


def build():
    p = {}
    # ---- engine and transmission: plain blocks
    p["1:2"] = prism([(-150, -110), (150, -110), (190, 60), (330, 330), (230, 420), (60, 300), (-60, 300), (-230, 420), (-330, 330), (-190, 60)], 0, 720)
    p["4:22"] = box(40, 700, -140, 140, -260, -111)
    p["104:1"] = rev([(722, 0), (722, 230), (800, 230), (880, 150), (1150, 140), (1150, 0)])
    p["2:7"] = group([box(340, 420, s * 215, s * 300, -95, -35) for s in (1, -1)])
    # ---- air and exhaust
    p["8:7"] = prism([(-60, 302), (60, 302), (190, 401), (190, 440), (-190, 440), (-190, 401)], 260, 600)
    p["8:10"] = box(140, 680, 300, 345, 160, 230)
    p["8:11"] = box(140, 680, -345, -300, 160, 230)
    p["12:23"] = cyl(20, 330, 135, 450, 520)
    p["12:8"] = hose([(260, 340, 520), (260, 230, 560), (300, 120, 560)], 55) - p["12:23"]
    p["12:10"] = hose([(300, 120, 560), (380, 30, 545), (420, 0, 520), (420, 0, 441)], 52) - box(300, 560, -100, 100, 300, 440.5) - p["12:8"]
    p["12:6"] = hose([(600, 590, 762), (600, 590, 560), (300, 590, 540), (300, 560, 530)], 35) - p["12:23"]
    p["12:3"] = Pos(600, 590, 762) * to_z(rev([(0, 0), (0, 52), (18, 85), (40, 85), (62, 40), (62, 0)]))
    p["7:3"] = zcyl(441, 500, 45, 560, 60)
    # ---- fuel
    p["10:2"] = box(112, 250, -55, 55, 305, 400) + cyl(112, 250, 50, 0, 400)
    p["9:1"] = box(20, 90, 195, 262, -60, 40)
    p["19:1"] = zcyl(470, 600, 42, 610, -150) + box(565, 650, -195, -105, 600, 632)
    # ---- oil
    p["6:7"] = zcyl(-120, 20, 48, 620, -240)
    p["3:2"] = hose([(230, -200, -100), (230, -362, 110), (230, -362, 300), (230, -310, 550)], 7)
    p["3:4"] = zcyl(551, 566, 16, 230, -310) + Pos(230, -310, 578) * Rot(90, 0, 0) * Torus(13, 4)
    p["4:2"] = zcyl(300, 520, 22, 85, -30)
    p["4:1"] = zcyl(520, 546, 33, 85, -30)
    p["103:9"] = hose([(900, 150, 130), (740, 350, 200), (700, 345, 330), (630, 330, 570)], 7) - p["104:1"]
    p["103:8"] = zcyl(572, 586, 16, 630, 330) + Pos(630, 330, 598) * Rot(90, 0, 0) * Torus(13, 4)
    # ---- cooling
    rad = R(box(-55, 55, -380, 380, -320, 320) + box(-62, 62, -425, -380, -335, 335) + box(-62, 62, 380, 425, -335, 335))
    p["26:1"] = rad
    p["5:2"] = R(box(-108, -64, -350, 350, -290, 260))
    p["28:5"] = shroud() - rad
    blade = box(-236, -192, -48, 48, 78, 250)
    p["32:1"] = Pos(0, 0, FZ) * (cyl(-240, -188, 80) + group([Rot(360 * i / 7, 0, 0) * blade for i in range(7)]))
    p["34:2"] = cyl(-186, -98, 74, 0, FZ)
    p["34:21"] = cyl(-96, -57, 92, 0, FZ)
    p["31:3"] = box(-55, 0, -110, 110, 60, 300) + cyl(-57, -55, 50, 0, FZ)
    p["30:18"] = box(5, 55, -215, 215, 422, 462)
    p["30:3"] = rod((30, -60, 462), (-40, -90, 520), 24) - p["30:18"]
    p["29:2"] = hose([(-40, -90, 520), (-70, -330, 640), W(140, -402, 270), W(62, -402, 250)], 26) - rad - p["30:3"]
    out = W(150, 402, -290)                        # radiator outlet, low on the right
    p["29:7"] = hose([W(62, 402, -300), out, (-450, 400, 40)], 26) - rad
    p["29:10"] = hose([(-450, 400, 40), (-120, 380, 20), (-80, 200, 40)], 24) - p["29:7"]
    p["29:12"] = hose([(-80, 200, 40), (-57, 100, 85), (-40, 100, 90)], 24) - p["31:3"] - p["29:10"]
    p["27:3"] = cyl(370, 620, 80, 450, 540) + zcyl(600, 648, 30, 500, 450)
    p["27:9"] = hose([(380, 440, 475), (360, 400, 300), (0, 400, 120), (-100, 385, 42)], 12) - p["27:3"] - p["29:10"]
    p["27:5"] = group([hose([(400, 430, 610), (390, 330, 690), (-60, 330, 690), W(-62, 402, 300)], 8) - p["27:3"] - rad,
                       hose([(430, 420, 608), (420, 300, 720), (150, 200, 720), (40, 150, 461)], 8) - p["27:3"] - p["30:18"]])
    # ---- electrical
    p["35:6"] = cyl(10, 190, 85, -290, 520) + cyl(-40, 10, 45, -290, 520)
    p["44:2"] = cyl(500, 715, 55, 245, -40) + cyl(560, 700, 28, 245, 45)
    # ---- steering and brakes
    pump = cyl(-20, 110, 60, -330, 130) + box(20, 110, -395, -315, 185, 260)
    p["174:5"] = pump
    p["174:11"] = cyl(-60, -22, 70, -330, 130)
    gear = box(-330, -150, -375, -265, -230, -90) + rod((-240, -320, -90), (-240, -320, -80), 18)
    p["171:1"] = gear
    tubes = R(ycyl(-330, 330, 14, -128, -250) + ycyl(-330, 330, 14, -128, -200) + box(-142, -114, 318, 346, -264, -186))
    p["178:13"] = tubes + R(group([box(-150, -109, y - 2, y + 2, -272, -228) for y in range(-300, 301, 40)] + [box(-150, -109, y - 2, y + 2, -222, -178) for y in range(-300, 301, 40)]))
    p["163:7"] = box(300, 440, -480, -390, 480, 560) + box(300, 440, -470, -400, 560, 572)
    boost = cyl(440, 600, 62, -435, 510)
    p["164:1"] = boost
    valve = cyl(370, 440, 22, -570, 430)
    p["177:5"] = valve
    # hoses, in the order the fluid runs (TM 9-2320-280-20-2, paras 8-25 to 8-27 and 3-68)
    p["178:11"] = hose([(108, -350, 150), (180, -440, 260), (250, -440, 330), (470, -440, 420), (470, -435, 452)], 10) - pump - boost
    p["177:9"] = hose([(490, -470, 462), (380, -520, 150), (-100, -520, -110), (-200, -400, -110), (-200, -374, -110)], 10) - boost - gear
    p["177:7"] = hose([(520, -435, 570), (350, -400, 620), (150, -400, 600), (70, -400, 320), (65, -355, 259)], 10) - boost - pump
    p["178:12"] = hose([(-280, -374, -130), (-300, -450, -100), (-330, -450, 100), W(-128, -450, -250), W(-128, -344, -250)], 9) - gear - tubes
    p["178:7"] = hose([W(-128, -344, -200), W(-128, -540, -200), (-150, -590, 430), (371, -570, 430)], 9) - tubes - valve
    p["177:1"] = hose([(400, -570, 410), (200, -520, 380), (95, -440, 300), (95, -380, 259)], 9) - valve - pump
    p["178:26"] = hose([(420, -570, 450), (100, -560, 475), (-250, -480, 462), (-300, -343, 450)], 8) - valve - p["28:5"]
    p["178:18"] = hose([(-300, -335, 450), (-290, -150, 300), (-262, 0, FZ), (-241, 0, FZ)], 8) - p["28:5"] - p["32:1"]
    p["327:32"] = box(540, 645, -345, -205, 520, 620) + zcyl(620, 634, 22, 600, -275)
    # ---- oil cooler lines, from the filter adapter forward along the left frame rail
    p["5:10"] = hose([(600, -287, -30), (450, -250, -108), (-380, -250, -108), (-383, -400, -98), (-443, -500, 227), W(-86, -500, 60), W(-86, -349, 60)], 9) - p["5:2"] - p["6:7"]
    p["5:11"] = hose([(640, -287, 0), (640, -287, -135), (450, -250, -135), (-380, -250, -135), (-410, -400, -125), (-470, -500, 200), W(-86, -500, -40), W(-86, -349, -40)], 9) - p["5:2"] - p["6:7"]
    # ---- frame rails
    p["179:2"] = box(-800, 900, -475, -385, -300, -150)
    p["179:15"] = box(-800, 900, 385, 475, -300, -150)
    # ---- the cowl, for bearings only
    post = lambda y: box(-140, -90, y - 25, y + 25, -150, 640) + Pos(-115, y, 640) * Rot(0, 90, 0) * Rot(90, 0, 0) * Torus(25, 8)
    p["ctx:airlift"] = post(470) + post(-470)
    p["ctx:cowl"] = box(655, 665, -640, 640, 450, 760) + box(655, 900, -640, 640, 440, 450) - rod((700, 345, 330), (630, 330, 570), 12)
    return p


SPEC = dict(
    title="Engine bay map", short="Engine bay", manual="tm-9-2320-280-24p-1", figure="",
    fits="Basic and A1 trucks with the 6.2 liter engine and V-belts. Part numbers are the A1 ones where the two differ.",
    lede="Where everything sits under the hood. Pick a system to light up its parts, then tap one for its name, part number and parts diagram.",
    order="", steps=["Pick a system, or tap any part."],
    how_title="Finding your way around",
    items={
        "1:2": dict(name="Engine", pn="12338770-4", note="The 6.2 liter diesel, shown as a plain block. It sits behind the front axle, and its back cylinders are under the cowl.",
                    links=[["Engine repair manual", "/manuals/tm-9-2815-237-34/"], ["Engine parts manual", "/manuals/tm-9-2815-237-34p/"]]),
        "4:22": dict(name="Oil pan", pn="5588022"),
        "104:1": dict(name="Transmission", note="Shown as a plain shape. Only its front end is in the bay."),
        "2:7": dict(name="Engine mounts", note="Rubber mounts, one each side."),
        "8:7": dict(name="Intake manifold"), "8:10": dict(name="Exhaust manifold, right"), "8:11": dict(name="Exhaust manifold, left"),
        "12:23": dict(name="Air cleaner", note="At the right rear. The filter element is inside."),
        "12:8": dict(name="Air cleaner hose", pn="12338380"), "12:10": dict(name="Air horn", note="Carries clean air across to the intake manifold. It is marked NO STEP."),
        "12:6": dict(name="Air intake tube", pn="CPR104420-1-28"), "12:3": dict(name="Air intake cap", note="The mushroom cap that pokes through the hood at the right rear."),
        "7:3": dict(name="CDR valve", note="Crankcase depression regulator. It pulls crankcase fumes back into the intake."),
        "10:2": dict(name="Fuel injection pump", pn="DB2829-4879", note="In the valley on top of the engine, under the air horn."),
        "9:1": dict(name="Fuel lift pump", note="Mechanical pump low on the right front of the engine. It feeds the fuel filter."),
        "19:1": dict(name="Fuel filter and water separator", note="On the cowl at the left rear. Drain the water from it with the drain valve below it."),
        "6:7": dict(name="Oil filter"), "3:2": dict(name="Engine oil dipstick tube"), "3:4": dict(name="Engine oil dipstick", note="On the left side, behind the alternator."),
        "4:2": dict(name="Oil filler neck"), "4:1": dict(name="Oil filler cap", note="At the front of the engine."),
        "103:9": dict(name="Transmission dipstick tube"), "103:8": dict(name="Transmission dipstick", pn="12339167", note="At the right rear, by the cowl."),
        "26:1": dict(name="Radiator", note="Lies back on top of the fan shroud. Air comes down through the hood grille."),
        "5:2": dict(name="Oil cooler", note="Bolted on top of the radiator. It cools both engine oil and transmission fluid."),
        "5:10": dict(name="Oil cooler line", note="Runs from the oil filter adapter forward along the left frame rail to the cooler. The list does not say which line is supply and which is return."),
        "5:11": dict(name="Oil cooler line", note="The second of the two engine oil lines. The transmission cooler lines are not drawn."),
        "28:5": dict(name="Fan shroud", pn="5935356", note="A box under the radiator that ends in a ring around the fan. The fan pulls air down through the radiator and blows it back over the engine."),
        "32:1": dict(name="Fan"), "34:2": dict(name="Fan clutch", note="Hydraulic. Power steering fluid pressure releases it, so with no pressure the fan runs all the time."),
        "34:21": dict(name="Fan pulley", pn="12338781"),
        "31:3": dict(name="Water pump", pn="251-591"), "30:18": dict(name="Water crossover", pn="23500012", note="Joins the two cylinder heads at the front. The thermostat sits in it."),
        "30:3": dict(name="Water outlet"), "29:2": dict(name="Upper radiator hose", note="From the water outlet to the radiator."),
        "29:7": dict(name="Lower radiator hose", note="From the radiator to the lower tube."),
        "29:10": dict(name="Lower radiator tube", note="A metal tube bolted to the frame, with the coolant draincock on it."),
        "29:12": dict(name="Water pump inlet hose", note="From the lower tube up to the water pump."),
        "27:9": dict(name="Surge tank hose", note="Feeds coolant from the surge tank into the lower radiator tube."),
        "27:5": dict(name="Surge tank vent hoses", note="One vents the radiator and one vents the water crossover, both back to the surge tank."),
        "27:3": dict(name="Coolant surge tank", note="Check and top up the coolant here, not at the radiator. At the right rear, strapped in behind the air cleaner."),
        "35:6": dict(name="Alternator, 60 amp", note="High on the left front of the engine. Other trucks carry a 100 or 200 amp unit in the same place."),
        "44:2": dict(name="Starter", note="Low on the right side, at the back of the engine."),
        "174:5": dict(name="Power steering pump", note="Low on the left front. One pump feeds the brake booster, the steering gear and the fan clutch."),
        "174:11": dict(name="Power steering pump pulley"),
        "171:1": dict(name="Steering gear", note="Bolted to the left frame rail.", links=[["Steering gear in 3D", "/models/steering-gear/"], ["Steering linkage in 3D", "/models/steering-linkage/"]]),
        "178:13": dict(name="Power steering cooler", note="A loop of finned tube bolted across the oil cooler. Bent fins cool less, which can damage the pump or gear."),
        "177:5": dict(name="Fan clutch control valve", note="A solenoid valve in the return line, at the left rear. It sends or cuts the fluid pressure that releases the fan clutch."),
        "178:11": dict(name="Pressure hose, pump to hydro-booster"),
        "177:9": dict(name="Pressure hose, hydro-booster to steering gear", note="Has an O-ring at each end."),
        "177:7": dict(name="Return hose, hydro-booster to pump", note="Clamped to the alternator bracket on the way."),
        "178:12": dict(name="Cooler hose, steering gear to cooler", note="The list does not say which of the two cooler hoses is which. The shorter one is drawn here."),
        "178:7": dict(name="Cooler hose, cooler to control valve", pn="12338330-7"),
        "177:1": dict(name="Return hose, control valve to pump"),
        "178:26": dict(name="Fan clutch hose, control valve to shroud", note="Ends at a fitting in the wall of the fan shroud."),
        "178:18": dict(name="Fan drive hose", pn="12338591", note="Inside the shroud, from the wall fitting to a quick-disconnect on the front of the fan clutch."),
        "163:7": dict(name="Brake master cylinder", note="On the left side of the cowl. Check the brake fluid here."),
        "164:1": dict(name="Hydro-booster", pn="5939396", note="Brake booster run by power steering fluid instead of engine vacuum.",
                      links=[["Service brake in 3D", "/models/service-brake/"]]),
        "327:32": dict(name="Windshield washer reservoir"),
        "179:2": dict(name="Frame rail, left"), "179:15": dict(name="Frame rail, right"),
    },
    layers=[
        dict(label="Checks", note="What you open the hood to check: oil, coolant, transmission fluid, brake fluid, washer fluid and the fuel filter drain.",
             keys=["3:4", "3:2", "4:1", "4:2", "27:3", "103:8", "103:9", "163:7", "327:32", "19:1", "12:23"]),
        dict(label="Cooling", note="Coolant leaves the engine at the water outlet, crosses the radiator, and comes back through the lower hose, tube and inlet hose to the water pump. The surge tank is the fill point.",
             keys=["26:1", "28:5", "32:1", "34:2", "34:21", "31:3", "30:18", "30:3", "29:2", "29:7", "29:10", "29:12", "27:3", "27:9", "27:5"]),
        dict(label="Air and exhaust", note="Air comes in at the cap, through the air cleaner and across the air horn to the intake manifold.",
             keys=["12:3", "12:6", "12:23", "12:8", "12:10", "8:7", "7:3", "8:10", "8:11"]),
        dict(label="Fuel", note="The lift pump pulls fuel from the tank and pushes it through the filter to the injection pump.", keys=["9:1", "19:1", "10:2"]),
        dict(label="Oil", note="Two lines carry engine oil from the filter adapter to the cooler on top of the radiator and back.", keys=["4:22", "6:7", "5:10", "5:11", "5:2", "3:2", "3:4", "4:2", "4:1"]),
        dict(label="Electrical", note="The batteries are not here. They sit under the right front seat.", keys=["35:6", "44:2"]),
        dict(label="Steering and brakes", note="One pump does three jobs. Fluid goes from the pump to the hydro-booster, on to the steering gear, through the cooler and the control valve, and back to the pump. The control valve also feeds the fan clutch.",
             keys=["174:5", "178:11", "164:1", "177:9", "171:1", "178:12", "178:13", "178:7", "177:5", "177:1", "177:7", "178:26", "178:18", "34:2", "163:7", "174:11"]),
    ],
    tags=["26:1", "12:23", "27:3", "35:6", "163:7", "19:1", "174:5", "171:1", "28:5", "12:3", "164:1", "177:5", "44:2", "1:2", "104:1", "5:2", "327:32", "6:7", "178:13"],
    moves={},
    colors={"1:2": "slate", "104:1": "slate", "4:22": "slate", "2:7": "rubber", "8:7": "steel", "8:10": "dark", "8:11": "dark",
            "12:23": "dark", "12:8": "rubber", "12:10": "rubber", "12:6": "olive", "12:3": "olive", "7:3": "steel",
            "10:2": "hot", "9:1": "hot", "19:1": "hot", "6:7": "brass", "3:2": "brass", "3:4": "amber", "4:2": "brass", "4:1": "amber", "103:9": "steel", "103:8": "amber",
            "26:1": "dark", "5:2": "brass", "28:5": "dark", "32:1": "amber", "34:2": "steel", "34:21": "steel", "31:3": "steel", "30:18": "steel", "30:3": "steel",
            "29:2": "rubber", "29:10": "steel", "29:7": "rubber", "27:3": "olive", "35:6": "dark", "44:2": "dark", "174:5": "hot", "174:11": "steel", "171:1": "olive",
            "178:13": "steel", "177:5": "amber", "178:11": "hot", "177:9": "hot", "177:7": "rubber", "178:12": "rubber", "178:7": "rubber", "177:1": "rubber", "178:26": "amber", "178:18": "amber",
            "29:12": "rubber", "27:9": "rubber", "27:5": "rubber", "5:10": "brass", "5:11": "brass", "163:7": "amber", "164:1": "olive", "327:32": "steel", "179:2": "olive", "179:15": "olive"},
    how=[["Front is at the radiator", "The radiator leans back over the fan at the front. The cowl and windshield are at the back."],
         ["Right rear is air and coolant", "The air cleaner, surge tank, intake cap and transmission dipstick are on the passenger side, toward the back."],
         ["Left side is steering and brakes", "The alternator, power steering pump and steering gear are at the left front. The master cylinder, hydro-booster, fuel filter and washer reservoir are at the left rear."],
         ["The engine reaches under the cowl", "Its back cylinders are hard to get at from above."]],
    basis=["Every part is a plain shape that shows where it sits, not what it looks like. Places come from the replacement drawings in TM 9-2320-280-20-2 and the operator manual, which say what connects to what and which side each part is on. Sizes and exact positions are estimated.",
           "Which hose joins which two parts is printed. The path each hose takes between them is estimated. Fuel lines, transmission cooler lines, belts, wiring and the hood are not drawn.",
           "The engine and transmission are plain blocks. Their repair manuals have the real drawings."],
    cut=None, view=[-.62, -.6, .7], ghost=[],
)
