import runpy
from pathlib import Path
from cad import *
# Same axes as service-brake.py, which supplies the rotor, pads, adapter, yoke and pins.
# X: axle line, rotor centred on the origin, +X toward the wheel. Caliper at the top, its bore along X.
SB = runpy.run_path(str(Path(__file__).with_name("service-brake.py")))
TH, RR, Z, RP = SB["TH"], SB["RR"], 106, 33
NB = lambda q: Pos(0, 0, Z) * q          # bore axis


def torsion(x0, x1, r, d, turns):
    h = Helix((x1 - x0) / turns, x1 - x0, r)
    return Pos(x0, 0, 0) * Rot(0, 90, 0) * sweep(Plane(h @ 0, z_dir=h % 0) * Circle(d / 2), path=h)


def wave(x, t, ri, ro):
    return ring(x, x + t, ri, ro)


def build():
    o, p = SB["build"](), {}
    for a, b in (("13", "23"), ("11a", "16a"), ("11b", "16b"), ("11c", "16c"), ("11d", "16d"), ("12", "22"), ("14", "21"), ("15", "20"), ("17", "18"), ("16", "19"), ("1", "17")):
        p[b] = o[a]
    # ---- caliper housing with the cable bracket
    c = rev([(-130, 0), (-130, 30), (-74, 32), (-70, 44), (-32, 44), (-32, 0)], 0, Z)
    c += prism([(-46, 150), (-46, 128), (46, 128), (46, 150), (30, 164), (-30, 164)], -66, 45)
    c += prism([(-46, 152), (-50, 84), (-26, 84), (-20, 108), (20, 108), (26, 84), (50, 84), (46, 152)], TH + 16.8, 45)
    c -= box(-32, TH + 16.8, -60, 60, 60, RR + 7)
    for s in (1, -1):
        c += box(-98, -66, s * 30, s * 74, 118, 138) + cyl(-98, -66, 13, s * 74, 128)
        c -= cyl(-110, -50, 7.8, s * 74, 128)
    c += ycyl(-54, -24, 13, -95.5, Z)
    hood = cyl(-152, -126, 46, 0, Z) - cyl(-153, -130, 42, 0, Z)
    c += hood & box(-160, -120, -50, 50, Z, Z + 60)
    c += box(-152, -126, 42, 46, Z - 52, Z + .1) + box(-152, -126, 10, 46, Z - 56, Z - 52)
    c -= zcyl(Z - 60, Z - 48, 6, -141, 24) + box(-141 - 5, -141 + 5, 5, 24, Z - 60, Z - 48)
    c -= cyl(-70, -30, RP + .15, 0, Z) + cyl(-118, -69, 24, 0, Z)
    c -= ring(-73.2, -71, 23, 27, 0, Z)
    c -= cyl(-140, -110, 8, 0, Z) + cyl(-131, -126, 13, 0, Z) + ring(-123.2, -120.4, 7, 10.1, 0, Z)
    c -= ring(-58, -53, RP, RP + 4, 0, Z) + ring(-37, -30, RP, RP + 6.5, 0, Z)
    c -= Pos(-64, 0, 0) * zcyl(Z + 30, 175, 3.9)
    c -= box(-60, 30, -14, 14, 125, 170)
    c -= ycyl(-60, -20, 4.1, -95.5, Z) + ycyl(-60, -36, 8.1, -95.5, Z)
    p["5a"] = c
    # ---- ramp actuator: shaft, balls, thrust screw
    sh = ring(-111, -104, 0, 21) + ring(-139, -110.9, 0, 7.8) - cyl(-140, -116, 4.9) - ring(-123.1, -120.5, 6, 9)
    balls = [polar(13.5, 90 + 120 * i) for i in range(3)]
    ts = ring(-99.5, -92, 0, 21) + threaded(-92.1, -47, 9, 3)
    ts -= Pos(-95.5, 0, 0) * (box(-10, 10, -22, -15, -4.2, 4.2))
    cage = ring(-102.5, -101, 0, 20)
    for y, z in balls:
        b = Pos(-101.75, y, z) * Sphere(4.4)
        sh, ts, cage = sh - b, ts - b, cage - cyl(-104, -100, 4.5, y, z)
    p["5b"], p["5d"], p["5f"] = NB(sh), NB(cage), NB(ts)
    p["5e"] = NB(at(Pos(-101.75, 0, 0) * Sphere(4.35), *[(0, y, z) for y, z in balls]))
    p["11"] = NB(Pos(-121.8, 0, 0) * Rot(0, 90, 0) * Torus(7.3, 1.1))
    p["5c"] = NB(group([ring(-117.8, -115.2, 8.2, 20)] + [Rot(20 * i, 0, 0) * rod((-113, 0, 10.5), (-113, 0, 20), 1.3) for i in range(18)]))
    h = Helix(13 / 3.2, 13, 19.5, cone_angle=-22)
    p["5g"] = NB(Pos(-90.4, 0, 0) * Rot(0, 90, 0) * sweep(Plane(h @ 0, z_dir=h % 0) * Circle(.9), path=h))
    shield = ring(-75, -73.4, 10.5, 23.6)
    for i in range(8):
        shield -= cyl(-76, -72, 2.4, *polar(17, 45 * i))
    p["5h"] = NB(shield)
    p["5i"] = NB(snapring(-73, -71.2, 21, 26.8, 12))
    # ---- self-adjusting nut and piston
    p["5j"] = NB(rev([(-58, 9.1), (-58, 21), (-52, 21), (-43, 13), (-43, 9.1)]))
    p["5k"] = NB(group([ring(-59.8, -58.2, 12, 21), ring(-62, -60.2, 12, 23), wave(-63.8, 1.4, 16, 23)]))
    p["5l"] = NB(snapring(-66, -64.4, 19.5, 25.6, 10))
    pi = rev([(-68.5, 24), (-68.5, RP), (-TH - 16.7, RP), (-TH - 16.7, 14.2), (-30, 14.2), (-30, 9.4), (-34, 9.4), (-34, 5.7), (-40.5, 5.7), (-40.5, 13.2), (-43, 13.4), (-52, 21.5), (-53, 24)])
    pi -= ring(-66.2, -64.2, 23, 26) + Pos(-34.1, 0, 0) * Rot(0, 90, 0) * Torus(7.5, 1.15)
    p["5m"] = NB(pi)
    p["5n"] = NB(ring(-33.9, -30.2, 0, 9.2) + threaded(-41.5, -33.8, 5.5, 1.5) - prism([(4 * math.cos(math.radians(60 * i)), 4 * math.sin(math.radians(60 * i))) for i in range(6)], -33, -30))
    p["13"] = NB(Pos(-34.1, 0, 0) * (Rot(0, 90, 0) * Torus(7.5, 1.05)) - cyl(-33.95, -30, 12))
    p["12"] = ring(-57.8, -53.2, RP + .2, RP + 3.8, 0, Z)
    p["14"] = rev([(-36.8, RP + 6.3), (-33, RP + 6.3), (-33, RP + 4), (-31, RP + 2), (-30.4, RP + 4), (-29.4, RP + 4), (-29.6, RP + .2), (-33, RP + .2), (-36.8, RP + 2)], 0, Z)
    p["15"] = ring(-29.9, -28, 0, 14, 0, Z)
    # ---- antirotation pin, in from the side
    Y = lambda y, q: Pos(-95.5, y, Z) * to_ny(q)
    p["5o"] = Y(-17, ring(0, 20, 0, 3.9) - ring(8, 10.4, 2.6, 4.5))
    p["7"] = Pos(-95.5, -26.2, Z) * Rot(90, 0, 0) * Torus(3.3, .9)
    p["5p"] = Y(-37.2, ring(0, 3, 0, 7.4))
    p["5q"] = Y(-40.4, threaded(0, 13.4, 7.9, 1.5) + ring(15.8, 21, 0, 11.5) + ring(13.3, 16, 0, 6.6) - cyl(18, 22, 4))
    p["8"] = Pos(-95.5, -55.1, Z) * Rot(90, 0, 0) * Torus(8.2, 1)
    # ---- lever end
    p["6"] = ring(-131.5, -126.2, 8.1, 12.8, 0, Z)
    lv = Pos(0, 0, Z) * (prism([(-9, 8), (9, 8), (1, -38), (-15, -38)], -139, -133) + cyl(-141, -132, 13) + cyl(-139, -133, 8.5, -7, -38))
    lv -= cyl(-142, -130, 7.9, 0, Z) + cyl(-142, -130, 4, -7, Z - 38)
    p["4"] = lv
    p["2"] = ring(-160, -141.3, 5.2, 8.5, 0, Z)
    p["1"] = Pos(-160.2, 0, Z) * bolt(9.5, 36, 14.3, 6.3, 1.5)
    s = torsion(-157, -144.5, 11, 2.6, 4)
    p["3"] = NB(s + rod((-157, 11, 0), (-157, 11, -30), 1.3) + rod((-144.5, 11, 0), (-144.5, 11, 24), 1.3))
    # ---- bleeder
    p["9"] = Pos(-64, 0, 143) * Pos(0, 0, 8) * SBL()
    p["10"] = Pos(-64, 0, 171.5) * to_z(rev([(0, 4.2), (0, 6), (11, 6), (13, 4), (13, 0), (11, 0), (11, 4.2)]))
    return p


def SBL():
    return to_z(threaded(0, 13, 3.8, 1) + hexagon(13, 19, 9.5) + rev([(19, 0), (19, 3), (24, 3), (25, 4), (29, 3), (29, 0)]) - cyl(6, 30, 1))


X = lambda step, v: [step, v, 0, 0]
UP = [1, 0, 0, 250]
BACK = X(3, -40)
SPEC = dict(
    title="Rear service and parking brake", short="Rear parking brake", manual="tm-9-2320-280-24p-1", figure="157",
    fits="Rear axle on trucks 44825 and above, basic and A1. Left rear caliper shown.",
    lede="One caliper does two jobs. The pedal pushes its piston with brake fluid, and the parking brake cable pushes the same piston with a lever, a ramp and a screw.",
    order="TM 9-2320-280-20-2, paragraphs 7-21 and 7-22, and TM 9-2320-280-34, paragraph 10-5",
    steps=["Assembled. Drag the slider to take it apart.",
           "With the cable and brake line disconnected, remove the two capscrews and washers. The caliper and yoke come off together.",
           "Lift the two brake pads out of the adapter.",
           "Slide the yoke and its locating pins out of the caliper.",
           "Unbolt the half shaft, then take the rotor off. Unbolt the adapter from the differential.",
           "Remove the spring, screw and lever from the actuator shaft.",
           "Remove the piston cap and retaining screw. Turn the piston counterclockwise to take it out, then remove the boot and seal.",
           "Remove the retaining ring, spring shield, spring and thrust screw.",
           "Remove the actuator shaft, its balls and bearings, then the shaft seal, antirotation pin and bleeder screw."],
    items={
        "1": dict(name="Lever screw", torque="15-25 lb-ft"), "2": dict(name="Lever screw sleeve"),
        "3": dict(name="Lever return spring, left", pn="5741995"), "4": dict(name="Parking brake lever, left", pn="5741750", note="Pulled by the cable. With the brake off it must rest against the stop on the cable bracket."),
        "5": dict(name="Caliper assembly, left", pn="12173602", note="Items 6 through 15, plus the housing, piston and screw parts that have no number of their own on the plate. All of those are marked 5 here."),
        "6": dict(name="Actuator shaft seal", note="Keeps dirt off the shaft."), "7": dict(name="Antirotation pin O-ring"), "8": dict(name="Pin plug O-ring", torque="Plug: 8-12 lb-ft"),
        "9": dict(name="Bleeder valve", torque="6-15 lb-ft"), "10": dict(name="Bleeder cap"),
        "11": dict(name="Actuator shaft O-ring", note="Holds the brake fluid in."), "12": dict(name="Piston seal", note="Printed as a gasket."),
        "13": dict(name="Piston screw O-ring", torque="Screw: 15-22 lb-ft"), "14": dict(name="Dust boot", note="Replace the caliper if it is torn."),
        "15": dict(name="Piston cap", note="Don't press on it. Push on the outer piston hex instead."),
        "16": dict(name="Brake pads", pn="106397-04", note="Basic trucks are listed with 106397-03. Linings face the rotor. Replace both sides of the axle together when a pad is under 1/8 in, or under 3/16 in for wet and muddy use."),
        "17": dict(name="Locating pins", torque="25-35 lb-ft", note="The caliper slides on them."),
        "18": dict(name="Yoke capscrews", torque="30-40 lb-ft", note="The ones you remove to change pads."), "19": dict(name="Yoke washers"), "20": dict(name="Yoke"),
        "21": dict(name="Adapter capscrews", note="Two are shown, for one caliper."), "22": dict(name="Adapter", pn="10453002", note="Bolts to the differential and holds the pads."),
        "23": dict(name="Rotor", pn="106980-02", note="10.5 in across and 0.87 in thick when new. Turns with the half shaft."),
    },
    moves={"18": X(1, -150), "19": X(1, -120), "20": [UP, X(3, 0), [3, 0, 0, -118]], "17": [UP, [3, 0, 0, -118]],
           "16a": X(2, -95), "16b": X(2, -95), "16c": X(2, 130), "16d": X(2, 130), "23": X(4, 60), "22": X(4, -45), "21": X(4, 12),
           "5a": [UP, BACK], "4": [UP, BACK, X(5, -38)], "2": [UP, BACK, X(5, -62)], "3": [UP, BACK, X(5, -95)], "1": [UP, BACK, X(5, -128)],
           "6": [UP, BACK, X(8, -17)], "9": [UP, BACK, [8, 0, 0, 30]], "10": [UP, BACK, [8, 0, 0, 52]],
           "5o": [UP, BACK, [8, 0, -45, 0]], "7": [UP, BACK, [8, 0, -55, 0]], "5p": [UP, BACK, [8, 0, -62, 0]], "8": [UP, BACK, [8, 0, -62, 0]], "5q": [UP, BACK, [8, 0, -78, 0]]},
    colors={"23": "steel", "5a": "olive", "22": "slate", "20": "olive", "16a": "dark", "16b": "hot", "16c": "dark", "16d": "hot", "5m": "brass", "5b": "hot", "5f": "amber", "5j": "amber", "5d": "brass", "4": "slate",
            "12": "dark", "13": "dark", "11": "dark", "7": "dark", "8": "dark", "6": "dark", "14": "rubber", "15": "rubber", "10": "rubber", "2": "rubber"},
    how=[["The cable turns a lever", "Pulling the hand lever pulls a cable, which turns the actuator shaft."],
         ["Balls climb ramps", "Three balls sit in sloped pockets between the shaft and the thrust screw. The screw can't turn, because a pin holds it, so the balls push it toward the rotor."],
         ["The screw pushes the piston", "The thrust screw and its nut press the piston against the pad. No brake fluid is needed, so it holds with the engine off."],
         ["It adjusts itself", "As the pads wear, the nut turns along the screw and takes up the gap."]],
    basis=["The rotor size, capscrew sizes, torques and the order of the inside parts are printed. Every other size and shape is estimated, including the ramps and threads inside.",
           "The plate gives no numbers to the housing, piston and screw parts, so their names come from TM 9-2320-280-34, paragraph 10-5. The cable, clevis and brake line are not shown."],
    cut=("y", 1, 0), view=[-.62, -1, .4], ghost=["5a"],
    spin=dict(note="Turn the rotor", groups=[dict(keys=["23"], axis="x", at=[0, 0, 0], rate=1)]),
    allow=[("157:5f", "157:5j"), ("157:5m", "157:5n")],
)
# the inside parts leave through the piston bore and line up in a row: (piece, step, back edge, front edge)
at_x = -25.0
for k, step, a, b in [("11", 8, -123, -120), ("5c", 8, -118, -112), ("5b", 8, -139, -104), ("5d", 8, -102.5, -101), ("5e", 8, -106, -97), ("5f", 7, -99.5, -47), ("5g", 7, -91, -77), ("5h", 7, -75, -73), ("5i", 7, -73, -71),
                      ("5l", 6, -66, -64), ("5k", 6, -64, -58), ("5j", 6, -58, -43), ("12", 6, -58, -53), ("5m", 6, -68.5, -27.7), ("13", 6, -35, -33), ("5n", 6, -41.5, -30), ("14", 6, -37, -29), ("15", 6, -30, -28)]:
    SPEC["moves"][k] = [UP, BACK, [step, at_x - a + 40, 0, -75]]
    at_x += 11 + b - a
