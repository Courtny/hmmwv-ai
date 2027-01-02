from cad import *
# X: along the shaft, +X toward the wheel. Later joint style, left side.
IN_J, OUT_J = -205, 205


def build():
    p = {}
    bolts = [polar(58, 30 + 60 * i) for i in range(6)]
    hexa = [polar(80, 60 * i) for i in range(6)]
    h = prism(hexa, -262, -248) & cyl(-263, -247, 70)
    h += rev([(-250, 0), (-250, 44), (-240, 48), (-182, 48), (-182, 45.3), (-170, 45.3), (-170, 0)])
    h -= cyl(-240, -160, 36.3)
    for i in range(6):
        h -= Rot(60 * i, 0, 0) * (cyl(-238, -160, 10.3, 0, 30) + Pos(-238, 0, 30) * Sphere(10.3))
    for y, z in bolts:
        h -= cyl(-270, -245, 5.3, y, z)
    h -= ring(-177.5, -174.5, 36, 38)
    p["12a"] = h
    p["12b"] = Rot(25, 0, 0) * (ring(-177.2, -174.8, 34.5, 37.8) - box(-180, -170, 0, 50, -5, 5))
    race = cyl(IN_J - 13, IN_J + 13, 27.5) & (Pos(IN_J, 0, 0) * Sphere(29))
    for i in range(6):
        race -= Rot(60 * i, 0, 0) * cyl(IN_J - 20, IN_J + 20, 10.4, 0, 30)
    race -= prism(spline(24, 13.6, 15.1), IN_J - 20, IN_J + 20)
    p["12c"] = race
    cage = (Pos(IN_J, 0, 0) * (Sphere(35.5) - Sphere(29.3))) & box(IN_J - 15, IN_J + 15, -40, 40, -40, 40)
    for i in range(6):
        cage -= Rot(60 * i, 0, 0) * box(IN_J - 10.4, IN_J + 10.4, -10.8, 10.8, 20, 40)
    p["12d"] = cage
    p["12e"] = around(Pos(IN_J, 0, 30) * Sphere(10.1), 6)
    # shaft
    s = rev([(-226, 0), (-226, 13), (-180, 13), (-176, 14), (-140, 14), (-136, 15), (-112, 15), (-108, 13), (-60, 13), (-56, 17), (56, 17), (60, 13),
             (84, 13), (88, 15), (112, 15), (116, 13.6), (176, 13.6), (180, 13), (226, 13), (226, 0)])
    s += prism(spline(24, 13.2, 14.7), -226, -182) + prism(spline(24, 13.2, 14.7), 182, 226)
    for a in (-222, 219.5, -190.5, 187.5):
        s -= ring(a, a + 3, 13.2, 20)
    p["9"] = s
    clip = ring(0, 2.4, 13.4, 17.5) - box(-1, 4, 0, 30, -5, 5)
    p["13a"], p["13b"] = Pos(-221.7, 0, 0) * clip, Pos(219.8, 0, 0) * clip
    sp = ring(0, 2.6, 13.4, 19) - box(-1, 4, 0, 30, -2, 2)
    p["14a"], p["14b"] = Pos(-190.3, 0, 0) * sp, Pos(187.7, 0, 0) * sp
    # boots and clamps: clamp sizes are printed (33.7, 96.5 and 99.8 mm)
    p["10"] = bellows(-103, -171, 15.05, 45.5, 4)
    p["15"] = clamp(-180.5 + 9.5, -163, 47.35)
    p["2a"] = clamp(-111, -104, 16.9)
    p["3"] = bellows(103, 172, 15.05, 47.2, 4)
    p["4"] = clamp(163.5, 171, 49.05)
    p["2b"] = clamp(104, 111, 16.9)
    # outer joint
    o = rev([(165, 0), (165, 47), (180, 47), (182, 51), (212, 51), (236, 42), (250, 27), (262, 24), (268, 20), (268, 0)])
    o -= Pos(OUT_J, 0, 0) * Sphere(36.3)
    o -= rev([(160, 0), (160, 42), (172, 41), (205, 36), (205, 0)])
    for i in range(6):
        o -= Rot(60 * i, 0, 0) * (Pos(OUT_J, 0, 0) * Rot(90, 0, 0) * Torus(30, 10.3) & box(160, 240, -12, 12, 0, 45))
    o += prism(spline(20, 14.3, 16.2), 268, 338) + cyl(266, 338, 14.35)
    o -= cyl(300, 340, 4.9)
    p["7a"] = o
    race2 = cyl(OUT_J - 12, OUT_J + 12, 27.5) & (Pos(OUT_J, 0, 0) * Sphere(29))
    for i in range(6):
        race2 -= Rot(60 * i, 0, 0) * cyl(OUT_J - 20, OUT_J + 20, 10.4, 0, 30)
    race2 -= prism(spline(24, 13.6, 15.1), OUT_J - 20, OUT_J + 20)
    cage2 = (Pos(OUT_J, 0, 0) * (Sphere(35.5) - Sphere(29.3))) & box(OUT_J - 14, OUT_J + 14, -40, 40, -40, 40)
    for i in range(6):
        cage2 -= Rot(60 * i, 0, 0) * box(OUT_J - 10.4, OUT_J + 10.4, -10.8, 10.8, 20, 40)
    p["7b"] = group([race2, cage2, around(Pos(OUT_J, 0, 30) * Sphere(10.1), 6)])
    p["8"] = rev([(250, 27.5), (262, 27.5), (262, 38), (266, 44), (263, 45), (258, 40), (250, 31)])
    p["17"] = Pos(338, 0, 0) * lockwasher(9.5)
    p["16"] = Pos(340.3, 0, 0) * flip(bolt(9.5, 31.7, 14.3, 6, 1.6))
    p["19"] = at(Pos(-248, 0, 0) * lockwasher(10), *[(0, y, z) for y, z in bolts])
    p["18"] = at(Pos(-245.6, 0, 0) * flip(bolt(10, 35, 16, 6.4, 1.5)), *[(0, y, z) for y, z in bolts])
    return p


C = lambda step, x: [step, x, 0, 0]
SPEC = dict(
    title="Front half shaft", short="Half shaft", manual="tm-9-2320-280-24p-1", figure="138",
    fits="M998 series, basic and A1 trucks. Left side shown.",
    lede="The shaft that carries power from the front differential to the geared hub, with a joint at each end so it keeps turning while the wheel moves up, down and side to side.",
    order="TM 9-2320-280-20-2, paragraph 6-9",
    steps=["Assembled. Drag the slider to take it apart.",
           "Remove the capscrew and lockwasher that hold the shaft in the geared hub.",
           "Remove the six capscrews and lockwashers at the brake rotor. The half shaft comes out.",
           "Loosen the two inner boot clamps and slide the boot back.",
           "Remove the retainer clip, then the inner joint housing and its six balls.",
           "Remove the retaining ring, inner race, spacer and ball cage. Slide the inner boot off.",
           "Loosen the two outer boot clamps and slide the boot back.",
           "Remove the slinger. Pull the outer joint off the shaft, then its retaining ring and spacer."],
    items={
        "1": dict(name="Half shaft assembly, left", pn="2980300", note="The complete shaft, items 2 through 15."),
        "2": dict(name="Small boot clamps", pn="1400164", note="Hold the narrow end of each boot to the shaft."),
        "3": dict(name="Outer boot", pn="2880015", note="Keeps grease in and dirt out of the joint at the wheel end."),
        "4": dict(name="Outer boot large clamp", pn="1400165"),
        "7": dict(name="Outer joint", pn="2280024", note="The fixed joint. It takes the steering angle, and its splines slide into the drive gear of the geared hub."),
        "8": dict(name="Slinger (dirt deflector)", note="Throws water and dirt away from the hub's input seal."),
        "9": dict(name="Shaft", pn="2780035"),
        "10": dict(name="Inner boot", pn="2880016"),
        "12": dict(name="Inner joint", note="The plunging joint. Its balls roll in long straight grooves, so the shaft can get longer and shorter as the suspension moves."),
        "13": dict(name="Retaining rings", pn="2080021", note="Snap into the shaft ends and hold the joints on. Discarded at teardown."),
        "14": dict(name="Spacers", note="Sit behind each joint."),
        "15": dict(name="Inner boot large clamp"),
        "16": dict(name="Half shaft retaining capscrew", torque="37 lb-ft", note="Reached through the access plug in the geared hub."),
        "17": dict(name="Lockwasher, retaining capscrew"),
        "18": dict(name="Rotor capscrews", torque="48 lb-ft", note="Six per shaft. They go through the brake rotor into the differential's output flange."),
        "19": dict(name="Lockwashers, rotor capscrews", note="Six per shaft."),
    },
    moves={"16": C(1, 250), "17": C(1, 205), "18": C(2, 62), "19": C(2, 30),
           "15": C(3, -62), "10": C(5, -150), "2a": C(5, -110),
           "12b": C(4, -290), "12a": C(4, -430), "12e": C(4, -255), "13a": C(5, -205), "12c": C(5, -195), "14a": C(5, -172), "12d": C(5, -135),
           "2b": C(6, 105), "3": C(6, 130), "4": C(6, 160), "14b": C(7, 180), "13b": C(7, 165), "7b": C(7, 235), "7a": C(7, 330), "8": C(7, 430)},
    colors={"12a": "olive", "7a": "olive", "9": "steel", "12e": "hot", "7b": "amber", "12c": "amber", "12d": "brass", "3": "rubber", "10": "rubber", "8": "dark"},
    how=[["Power comes in at the flange", "The six rotor capscrews clamp the brake rotor and the inner joint to the differential's output flange, so all three turn together."],
         ["Balls carry the load", "Six balls sit in matching grooves in the housing and the race. They push the shaft around at any angle."],
         ["One joint slides, one steers", "The inner joint lets the shaft change length. The outer joint stays put and takes the steering angle."],
         ["Splines drive the hub", "The outer joint's splined end turns the small gear at the top of the geared hub."]],
    basis=["The clamp sizes (33.7, 96.5 and 99.8 mm) and screw sizes are printed in the parts list. The rest is estimated from the plate.",
           "The plate shows two joint styles. This is the later one, used on shafts 2980300 and 2980301."],
    cut=("y", 1, 0), view=[.35, -1, .42], spin=dict(note="Turn the shaft", groups=[dict(keys="*", axis="x", at=[0, 0, 0], rate=1)]),
)
