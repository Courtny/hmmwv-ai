from cad import *
# A map of the engine bay, not a teardown. Every part is a plain shape in its place.
# X: rearward from the front face of the engine. Y: toward the right (passenger) side. Z: up from the crankshaft line.
# Places are read off the photographs p072-img01 and p075-img03 and the operator manual's "Major components" drawing.
TILT, RC = 40, (-520, 0, 330)                      # radiator leans back over the fan


def W(x, y, z):
    """A point given in the radiator's own frame (x through the core, z up its face)."""
    return (RC[0] + x * cos(TILT) + z * sin(TILT), RC[1] + y, RC[2] - x * sin(TILT) + z * cos(TILT))


R = lambda s: Pos(*RC) * Rot(0, TILT, 0) * s
FZ = 200                                           # fan and water pump line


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
    p["12:23"] = cyl(20, 330, 135, 450, 520) + cyl(330, 352, 70, 450, 520)
    p["12:8"] = hose([(352, 450, 520), (425, 420, 545), (450, 300, 560)], 55) - p["12:23"]
    p["12:10"] = hose([(450, 300, 560), (450, 120, 560), (420, 0, 530), (420, 0, 441)], 52) - box(300, 560, -100, 100, 300, 440.5) - p["12:8"]
    p["12:6"] = rod((300, 585, 560), (300, 585, 760), 40) - cyl(0, 400, 135.5, 450, 520)
    p["12:3"] = Pos(300, 585, 760) * to_z(rev([(0, 0), (0, 52), (18, 85), (40, 85), (62, 40), (62, 0)]))
    p["7:3"] = zcyl(441, 500, 45, 560, 60)
    # ---- fuel
    p["10:2"] = box(112, 250, -55, 55, 305, 400) + cyl(112, 250, 50, 0, 400)
    p["9:1"] = box(20, 90, 195, 262, -60, 40)
    p["19:1"] = zcyl(470, 600, 42, 610, -60) + box(565, 650, -105, -15, 600, 632)
    # ---- oil
    p["6:7"] = zcyl(-120, 20, 48, 620, -240)
    p["3:2"] = hose([(230, -200, -100), (230, -400, 120), (230, -400, 550)], 7)
    p["3:4"] = zcyl(550, 566, 16, 230, -400) + Pos(230, -400, 578) * Rot(90, 0, 0) * Torus(13, 4)
    p["4:2"] = zcyl(300, 520, 22, 85, -30)
    p["4:1"] = zcyl(520, 546, 33, 85, -30)
    p["103:9"] = hose([(900, 150, 130), (740, 350, 200), (700, 360, 330), (620, 360, 570)], 7) - p["104:1"]
    p["103:8"] = zcyl(572, 586, 16, 620, 360) + Pos(620, 360, 598) * Rot(90, 0, 0) * Torus(13, 4)
    # ---- cooling
    rad = R(box(-55, 55, -380, 380, -320, 320) + box(-62, 62, -425, -380, -335, 335) + box(-62, 62, 380, 425, -335, 335))
    p["26:1"] = rad
    p["5:2"] = R(box(-108, -64, -330, 40, -250, 250))
    p["28:5"] = ring(-250, -150, 262, 280, 0, FZ)
    blade = box(-236, -192, -48, 48, 78, 250)
    p["32:1"] = Pos(0, 0, FZ) * (cyl(-240, -188, 80) + group([Rot(360 * i / 7, 0, 0) * Rot(0, 0, 0) * blade for i in range(7)]))
    p["34:2"] = cyl(-186, -98, 74, 0, FZ)
    p["34:21"] = cyl(-96, -57, 92, 0, FZ)
    p["31:3"] = box(-55, 0, -110, 110, 60, 300) + cyl(-57, -55, 50, 0, FZ)
    p["30:18"] = box(5, 55, -215, 215, 422, 462)
    p["30:3"] = rod((30, -60, 462), (-40, -90, 520), 24) - p["30:18"]
    p["29:2"] = hose([(-40, -90, 520), (-130, -200, 590), W(150, -400, 300), W(62, -400, 250)], 26) - rad - p["30:3"]
    p["29:10"] = hose([(-56, 90, 90), (-150, 300, 20)], 24) - p["31:3"]
    p["29:7"] = hose([(-150, 300, 20), (-250, 420, -40), W(150, 400, -300), W(62, 400, -270)], 26) - rad - p["29:10"]
    p["27:3"] = box(500, 640, 400, 560, 470, 640) + zcyl(640, 668, 34, 570, 480)
    # ---- electrical
    p["35:6"] = cyl(10, 190, 85, -290, 520) + cyl(-40, 10, 45, -290, 520)
    p["44:2"] = cyl(500, 715, 55, 245, -40) + cyl(560, 700, 28, 245, 45)
    # ---- steering and brakes
    p["174:5"] = cyl(-20, 110, 60, -330, 130) + box(20, 110, -395, -315, 185, 260)
    p["174:11"] = cyl(-60, -22, 70, -330, 130)
    p["171:1"] = box(-330, -150, -375, -265, -230, -90) + rod((-240, -320, -90), (-240, -320, -40), 18)
    p["178:13"] = R(ycyl(-300, 300, 20, -95, -300)) + R(group([box(-118, -72, y - 2, y + 2, -323, -277) for y in range(-280, 281, 40)]))
    p["177:5"] = cyl(-52, -4, 18, -170, 340)
    p["163:7"] = box(300, 440, -480, -390, 480, 560) + box(300, 440, -470, -400, 560, 572)
    p["164:1"] = cyl(440, 600, 62, -435, 510)
    p["327:32"] = box(540, 645, -330, -190, 520, 620) + zcyl(620, 634, 22, 600, -260)
    # ---- frame rails
    p["179:2"] = box(-800, 900, -475, -385, -300, -150)
    p["179:15"] = box(-800, 900, 385, 475, -300, -150)
    # ---- the cowl, for bearings only
    p["ctx:cowl"] = box(655, 665, -640, 640, 450, 760) + box(655, 900, -640, 640, 440, 450) - rod((700, 360, 330), (620, 360, 570), 12)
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
        "12:23": dict(name="Air cleaner", note="On the right side. The filter element is inside."),
        "12:8": dict(name="Air cleaner hose", pn="12338380"), "12:10": dict(name="Air horn", note="Carries clean air across to the intake manifold. It is marked NO STEP."),
        "12:6": dict(name="Air intake tube", pn="CPR104420-1-28"), "12:3": dict(name="Air intake cap", note="The mushroom cap that pokes through the hood at the right rear."),
        "7:3": dict(name="CDR valve", note="Crankcase depression regulator. It pulls crankcase fumes back into the intake."),
        "10:2": dict(name="Fuel injection pump", pn="DB2829-4879", note="In the valley on top of the engine, under the air horn."),
        "9:1": dict(name="Fuel lift pump", note="Mechanical pump low on the right front of the engine. It feeds the fuel filter."),
        "19:1": dict(name="Fuel filter and water separator", note="On the cowl. Drain the water from it with the draincock."),
        "6:7": dict(name="Oil filter"), "3:2": dict(name="Engine oil dipstick tube"), "3:4": dict(name="Engine oil dipstick", note="On the left side."),
        "4:2": dict(name="Oil filler neck"), "4:1": dict(name="Oil filler cap", note="At the front of the engine."),
        "103:9": dict(name="Transmission dipstick tube"), "103:8": dict(name="Transmission dipstick", pn="12339167", note="At the right rear, by the cowl."),
        "26:1": dict(name="Radiator", note="Leans back over the fan to keep the hood low. Air comes down through the hood grille."),
        "5:2": dict(name="Oil cooler", note="Lies on top of the radiator. It cools both engine oil and transmission fluid."),
        "28:5": dict(name="Fan shroud", pn="5935356", note="Shown as a plain ring. The real one ducts the fan up to the radiator."),
        "32:1": dict(name="Fan"), "34:2": dict(name="Fan clutch", note="Hydraulic. Power steering fluid pressure releases it, so with no pressure the fan runs all the time."),
        "34:21": dict(name="Fan pulley", pn="12338781"),
        "31:3": dict(name="Water pump", pn="251-591"), "30:18": dict(name="Water crossover", pn="23500012", note="Joins the two cylinder heads at the front. The thermostat sits in it."),
        "30:3": dict(name="Water outlet"), "29:2": dict(name="Upper radiator hose"), "29:10": dict(name="Lower radiator tube"), "29:7": dict(name="Lower radiator hose"),
        "27:3": dict(name="Coolant surge tank", note="Check and top up the coolant here, not at the radiator. At the right rear, by the windshield."),
        "35:6": dict(name="Alternator, 60 amp", note="High on the left front of the engine. Other trucks carry a 100 or 200 amp unit in the same place."),
        "44:2": dict(name="Starter", note="Low on the right side, at the back of the engine."),
        "174:5": dict(name="Power steering pump", note="Low on the left front. One pump feeds the brake booster, the steering gear and the fan clutch."),
        "174:11": dict(name="Power steering pump pulley"),
        "171:1": dict(name="Steering gear", note="Bolted to the left frame rail.", links=[["Steering gear in 3D", "/models/steering-gear/"], ["Steering linkage in 3D", "/models/steering-linkage/"]]),
        "178:13": dict(name="Power steering cooler", note="A finned tube at the front of the radiator stack."),
        "177:5": dict(name="Fan clutch control valve", note="A solenoid valve. It sends or cuts the fluid pressure that releases the fan clutch."),
        "163:7": dict(name="Brake master cylinder", note="On the left side of the cowl. Check the brake fluid here."),
        "164:1": dict(name="Hydro-booster", pn="5939396", note="Brake booster run by power steering fluid instead of engine vacuum.",
                      links=[["Service brake in 3D", "/models/service-brake/"]]),
        "327:32": dict(name="Windshield washer reservoir"),
        "179:2": dict(name="Frame rail, left"), "179:15": dict(name="Frame rail, right"),
    },
    layers=[
        dict(label="Checks", note="What you open the hood to check: oil, coolant, transmission fluid, brake fluid, washer fluid and the fuel filter drain.",
             keys=["3:4", "3:2", "4:1", "4:2", "27:3", "103:8", "103:9", "163:7", "327:32", "19:1", "12:23"]),
        dict(label="Cooling", note="Coolant leaves the engine at the water outlet, runs through the radiator and comes back to the water pump. The surge tank is the fill point.",
             keys=["26:1", "5:2", "28:5", "32:1", "34:2", "34:21", "31:3", "30:18", "30:3", "29:2", "29:10", "29:7", "27:3", "177:5"]),
        dict(label="Air and exhaust", note="Air comes in at the cap, through the air cleaner and across the air horn to the intake manifold.",
             keys=["12:3", "12:6", "12:23", "12:8", "12:10", "8:7", "7:3", "8:10", "8:11"]),
        dict(label="Fuel", note="The lift pump pulls fuel from the tank and pushes it through the filter to the injection pump.", keys=["9:1", "19:1", "10:2"]),
        dict(label="Oil", note="Oil is cooled in the cooler on top of the radiator.", keys=["4:22", "6:7", "3:2", "3:4", "4:2", "4:1", "5:2"]),
        dict(label="Electrical", note="The batteries are not here. They sit under the right front seat.", keys=["35:6", "44:2"]),
        dict(label="Steering and brakes", note="One pump does three jobs. Fluid goes from the pump to the brake booster, on to the steering gear, through the cooler and back. The fan clutch taps the same pressure.",
             keys=["174:5", "174:11", "164:1", "163:7", "171:1", "178:13", "34:2", "177:5"]),
    ],
    tags=["26:1", "12:23", "27:3", "35:6", "163:7", "164:1", "19:1", "12:10", "174:5", "171:1", "44:2", "1:2", "104:1", "5:2", "327:32", "12:3", "6:7"],
    moves={},
    colors={"1:2": "slate", "104:1": "slate", "4:22": "slate", "2:7": "rubber", "8:7": "steel", "8:10": "dark", "8:11": "dark",
            "12:23": "dark", "12:8": "rubber", "12:10": "rubber", "12:6": "olive", "12:3": "olive", "7:3": "steel",
            "10:2": "hot", "9:1": "hot", "19:1": "hot", "6:7": "brass", "3:2": "brass", "3:4": "amber", "4:2": "brass", "4:1": "amber", "103:9": "steel", "103:8": "amber",
            "26:1": "dark", "5:2": "brass", "28:5": "dark", "32:1": "amber", "34:2": "steel", "34:21": "steel", "31:3": "steel", "30:18": "steel", "30:3": "steel",
            "29:2": "rubber", "29:10": "steel", "29:7": "rubber", "27:3": "olive", "35:6": "dark", "44:2": "dark", "174:5": "hot", "174:11": "steel", "171:1": "olive",
            "178:13": "steel", "177:5": "steel", "163:7": "amber", "164:1": "olive", "327:32": "steel", "179:2": "olive", "179:15": "olive"},
    how=[["Front is at the radiator", "The radiator leans back over the fan at the front. The cowl and windshield are at the back."],
         ["Right side is air and coolant", "The air cleaner, intake cap and surge tank are on the passenger side."],
         ["Left side is steering and brakes", "The alternator, power steering pump, steering gear, brake booster and master cylinder are on the driver side."],
         ["The engine reaches under the cowl", "Its back cylinders are hard to get at from above."]],
    basis=["Every part is a plain shape that shows where it sits, not what it looks like. Sizes and exact places are estimated from photographs and from the operator manual's drawing of major components.",
           "Hoses for the power steering, fuel and oil systems are not drawn. Neither are belts, wiring or the hood.",
           "The engine and transmission are plain blocks. Their repair manuals have the real drawings."],
    cut=None, view=[-.5, -.62, .85], ghost=[],
)
