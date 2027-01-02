from cad import *
# X: output shafts. Y: pinion, yoke toward +Y, cover toward -Y. Gear cone tips meet at the origin.
NP, NR = 16, 41
T = NP / NR


def ring_gear():
    # blank behind the teeth, then 41 tapered teeth that twist as they run in
    g = rev([(T * 72 + 3.2, 68), (T * 108 + 4.4, 109), (62, 109), (62, 68)])
    def sect(r, s):
        w, x = math.pi * r / NR, T * r
        tw = math.radians((108 - r) * .42)
        q = [(-w * .36, x + .045 * r), (w * .36, x + .045 * r), (w * .14, x - .028 * r), (-w * .14, x - .028 * r)]
        pts = [Vector(a, r * math.cos(tw) - t * math.sin(tw), r * math.sin(tw) + t * math.cos(tw)) for t, a in q]
        return Face(Wire.make_polygon([(v.X, v.Y, v.Z) for v in pts]))
    # a flat section leans off its plane once twisted, so each slab between radii is its own loft
    tooth = None
    for a, b in ((107.5, 96), (96, 84), (84, 72)):
        l = loft([sect(a, 0), sect(b, 0)], ruled=True)
        tooth = l if tooth is None else tooth + l
    return g, tooth


def pinion():
    def outline(y):
        r, tw = T * y, -math.radians((108 - y) * .42) / T
        pts = []
        for i in range(NP):
            a = 2 * math.pi * (i + .5) / NP + tw
            p = math.pi / NP
            for rr, k in ((.875, -.62), (1.075, -.24), (1.075, .24), (.875, .62)):
                pts.append((r * rr * math.cos(a + k * p), y, r * rr * math.sin(a + k * p)))
        return Face(Wire.make_polygon(pts))
    ys = [107, 98, 89, 80, 73]
    g = None
    for a, b in zip(ys, ys[1:]):
        l = loft([outline(a), outline(b)], ruled=True)
        g = l if g is None else g + l
    return g


def build():
    p = {}
    Y = to_y
    # ---- pinion line (drawn along X as y)
    stem = Y(rev([(106, 0), (106, 36), (110, 36), (110, 20.6), (137, 20.6), (137, 18.6), (184, 18.6), (184, 16.6), (208, 16.6), (208, 14.4), (252, 14.4), (252, 11), (276, 11), (276, 0)]))
    stem += Y(prism(spline(24, 14.6, 16.2), 209, 250)) + Y(threaded(252, 276, 11.1, 1.8))
    p["28"] = pinion() + stem
    cup, cone = taper_bearing(110, 136.5, 20.64, 41.27, 16, -1)
    p["18a"], p["18b"] = Y(cup), Y(cone)
    p["17"] = Y(ring(136.6, 138.8, 32, 41.2))
    p["5"] = Y(rev([(137.2, 18.8), (137.2, 22.2), (150, 22.2), (158, 25.5), (168, 25.5), (176, 22.2), (184.5, 22.2), (184.5, 18.8)]))
    cup, cone = taper_bearing(184.6, 206.8, 16.67, 34.13, 15, 1)
    p["6a"], p["6b"] = Y(cup), Y(cone)
    p["7"] = Y(rev([(211, 34), (221, 34), (221, 31), (214, 31), (214, 25.8), (211, 25.8)]))
    p["8"] = Y(rev([(224, 24.2), (227, 24.2), (227, 33), (221.8, 39), (221.8, 36), (224, 32)]))
    yoke = Y(rev([(209, 0), (209, 23.9), (232, 23.9), (232, 27), (250, 31), (254, 31), (254, 0)]))
    for s in (1, -1):
        yoke += box(s * 24, s * 46, 236, 288, -17, 17)
    yoke -= box(-25, 25, 254.1, 300, -60, 60)
    yoke -= Pos(0, 284, 0) * Rot(0, 90, 0) * Cylinder(13.6, 120)
    yoke -= Y(prism(spline(24, 14.8, 16.4), 200, 260))
    for s in (1, -1):
        for z in (-1, 1):
            yoke -= ycyl(262, 300, 2.2, s * 35, z * 14.8)
    p["11"] = yoke
    p["10a"] = Y(Pos(254.3, 0, 0) * nut(22.2, 17, 33))
    # ---- ring gear, case, side bearings
    g, tooth = ring_gear()
    for i in range(NR):
        g += Rot(360 * i / NR, 0, 0) * tooth
    for i in range(8):
        y, z = polar(86, 22.5 + 45 * i)
        g -= cyl(50, 63, 5.8, y, z)
    p["29"] = g
    c = rev([(-81.8, 0), (-81.8, 22.55), (-62, 22.55), (-62, 30), (-56, 52), (62.3, 52), (62.3, 101), (71, 101), (71, 46), (80, 30), (82, 30), (82, 22.55), (101.8, 22.55), (101.8, 0)])
    c -= cyl(-45, 62, 42)
    c -= cyl(-90, 110, 17.2)
    for i in range(3):
        c -= Rot(120 * i + 30, 0, 0) * box(-34, 48, -19, 19, 30, 60)
    for i in range(8):
        y, z = polar(86, 22.5 + 45 * i)
        c -= cyl(60, 75, 5.9, y, z)
    p["25a"] = c
    def worm(x0, x1, h):
        w = cyl(x0, x1, 24)
        for i in range(10):
            w -= Rot(36 * i, 0, 0) * rod((x0 - 2, 25.5, -h), (x1 + 2, 25.5, h), 3)
        return w - prism(spline(22, 15.2, 16.8), x0 - 1, x1 + 1)
    worms = [worm(-44, 7.5, 14), worm(8.5, 61, 14)]
    for i in range(3):
        for s, x in ((1, -18), (-1, 35)):
            a = Rot(120 * i + 30, 0, 0) * (Pos(x, s * 0, 36) * Rot(90, 0, 0) * Cylinder(9.5, 34))
            worms.append(a - Rot(120 * i + 30, 0, 0) * (Pos(x, 0, 36) * Rot(90, 0, 0) * Cylinder(4, 40)))
    p["25b"] = group([w - cyl(-45, 62, 26.3) if i > 1 else w for i, w in enumerate(worms)])
    p["26"] = at(Pos(71, 0, 0) * flip(bolt(11.1, 20, 15.9, 6.8, 1.27)), *[(0, *polar(86, 22.5 + 45 * i)) for i in range(8)])
    cup, cone = taper_bearing(-81.8, -62.2, 22.62, 38.89, 17, 1)
    p["19a"], p["19b"] = cup, cone
    cup, cone = taper_bearing(82.2, 101.8, 22.62, 38.89, 17, -1)
    p["19c"], p["19d"] = cup, cone
    p["20a"], p["20b"] = ring(-84.2, -81.9, 31, 38.8), ring(101.9, 104.2, 31, 38.8)
    # ---- output shafts, both sides
    def side(s):
        m = (lambda q: q) if s > 0 else flip
        a = 9 if s > 0 else -45 * -1 + 0
        x0 = 12 if s > 0 else 4
        sh = rev([(x0, 0), (x0, 15), (64, 15), (68, 14), (104, 14), (108, 17.4), (146, 17.4), (146, 14.4), (184, 14.4), (184, 11), (212, 11), (212, 0)])
        sh += prism(spline(22, 15, 16.6), x0, 58 if s > 0 else 42) + prism(spline(24, 14.6, 16.1), 150, 181) + ring(122, 125.5, 17, 21)
        sh += threaded(184, 212, 11.1, 1.8)
        fl = rev([(146.5, 0), (146.5, 24), (170, 24), (174, 69), (186, 69), (186, 40), (182, 34), (182, 0)]) - prism(spline(24, 14.9, 16.3), 140, 195)
        for i in range(6):
            fl -= cyl(160, 195, 4.4, *polar(58, 30 + 60 * i))
        return [m(q) for q in (sh, ball_bearing(126, 143, 17.5, 36, 9),
                               rev([(145, 36), (156, 36), (156, 33), (148, 33), (148, 24.3), (145, 24.3)]), fl,
                               Pos(183.6, 0, 0) * Rot(0, 90, 0) * Torus(17, 1.5), Pos(185.3, 0, 0) * nut(22.2, 17, 33))]
    for k, q in zip(("12a", "13a", "14a", "15a", "16a", "10b"), side(1)):
        p[k] = q
    for k, q in zip(("12b", "13b", "14b", "15b", "16b", "10c"), side(-1)):
        p[k] = q
    # ---- housing, caps, cover
    out = Y(rev([(-45, 0), (-45, 147), (-34, 147), (-34, 138), (48, 138), (122, 95), (136, 62), (196, 46), (221.5, 42), (221.5, 0)]))
    for s in (1, -1):
        out += cyl(s * 90, s * 158, 44)
        out += prism([(20, 20), (150, 14), (150, -14), (20, -20)], s * 70 - 7, s * 70 + 7)
    out -= Y(rev([(-46, 0), (-46, 128), (46, 128), (114, 86), (116, 50), (109.6, 50), (109.6, 0)]))
    web = box(80, 131, 0, 112, -58, 58) + box(-131, -60, 0, 112, -58, 58)
    web -= cyl(60, 82, 60) + cyl(-62, -50, 130)
    web &= Y(rev([(-46, 0), (-46, 130), (46, 130), (114, 88), (118, 50), (118, 0)]))
    web -= Y(cyl(60, 140, 47))
    out += web
    out -= cyl(82.1, 104.3, 38.92) + cyl(-84.3, -62, 38.92) + cyl(-130, 130, 30) + cyl(-160, -125.9, 36.05) + cyl(125.9, 160, 36.05)
    out -= cyl(-62.1, -40, 53)
    out -= Y(cyl(100, 138.9, 41.3)) + Y(cyl(138, 184.5, 31)) + Y(cyl(184.5, 207, 34.15)) + Y(cyl(206, 230, 34.05))
    for a in range(12):
        x, z = polar(137, 15 + 30 * a)
        out += ycyl(-45, -28, 9.5, x, z)
        out -= ycyl(-50, -30, 3.9, x, z)
    capz = [(-73, 48), (-73, -48), (93, 48), (93, -48)]
    for x, z in capz:
        out -= ycyl(-5, 50, 6.6, x, z)
    out += zcyl(-150, -120, 13, 0, 0)
    out -= zcyl(-155, -110, 5.2, 0, 0)
    p["2"] = out
    def cap(x0, x1):
        c = prism([(0, 58), (-16, 58), (-44, 34), (-50, 0), (-44, -34), (-16, -58), (0, -58)], x0, x1) - cyl(x0 - 1, x1 + 1, 38.92)
        for z in (48, -48):
            c -= ycyl(-60, 5, 6.7, (x0 + x1) / 2, z)
            c -= ycyl(-60, -16, 11, (x0 + x1) / 2, z)
        return c
    p["4a"], p["4b"] = cap(-83, -63), cap(83, 103)
    p["3"] = at(Pos(0, -16, 0) * to_y(bolt(12.7, 59.7, 19, 8, 1.95, 15)), *[(x, 0, z) for x, z in capz])
    cv = Y(rev([(-45.2, 147), (-49, 147), (-49, 126), (-90, 112), (-122, 70), (-130, 0), (-126.5, 0), (-118.5, 68), (-88, 108), (-45.2, 123)]))
    for a in range(12):
        x, z = polar(137, 15 + 30 * a)
        cv -= ycyl(-60, -40, 4.3, x, z)
    cv += ycyl(-116, -96, 16, -62, -62) & Y(rev([(-130, 0), (-130, 112), (-88, 112), (-88, 0)]))
    cv -= ycyl(-130, -90, 9.9, -62, -62)
    p["22"] = cv
    p["24"] = at(Pos(0, -49, 0) * to_y(bolt(7.94, 15.9, 12.7, 5.3, 1.4)), *[(x, 0, z) for x, z in [polar(137, 15 + 30 * a) for a in range(12)]])
    p["23"] = Pos(-62, -118, -62) * to_y(threaded(0, 14, 9.7, 1.8) - cyl(-1, 7, 4.8))
    p["30"] = Pos(0, 0, -150) * to_z(hexagon(-6, 0, 12.7) + threaded(0, 16, 5, .94))
    return p


X = lambda step, v: [step, v, 0, 0]
Yv = lambda step, v: [step, 0, v, 0]
SPEC = dict(
    title="Axle differential", short="Differential", manual="tm-9-2320-280-24p-1", figure="148",
    fits="Front and rear, basic M998 series. Shown with the front pinion yoke. Part numbers are for basic trucks where A1 and A2 differ.",
    lede="The gearbox in the middle of each axle. It turns the drive shaft's spin sideways, slows it down and splits it between the two half shafts.",
    order="TM 9-2320-280-34, paragraph 19-3",
    steps=["Assembled. Drag the slider to take it apart.",
           "Loosen the locknuts and pull both output shaft assemblies.",
           "Take the locknut, O-ring, output flange, seal and bearing off each shaft.",
           "Remove the twelve capscrews and the cover.",
           "Mark the two bearing caps, then remove the four capscrews and the caps.",
           "Lift out the differential case with its side bearing cups and shims.",
           "Remove the eight capscrews and the ring gear. Pull the side bearings off the case.",
           "Remove the pinion locknut, yoke and dirt deflector.",
           "Drive the pinion out. Remove the spacer sleeve, seal, both pinion bearings and the depth shim."],
    items={
        "2": dict(name="Housing"), "3": dict(name="Bearing cap capscrews", torque="87 lb-ft"),
        "4": dict(name="Side bearing caps", note="Machined with the housing. Mark them so each goes back in its own place."),
        "5": dict(name="Spacer sleeve", note="Crushes slightly as the pinion nut is tightened, which sets the pinion bearing load. Discarded every time."),
        "6": dict(name="Front pinion bearing"), "7": dict(name="Pinion seal", note="Discarded at teardown."),
        "8": dict(name="Dirt deflector", note="Printed for trucks 44825 and above."),
        "10": dict(name="Locknuts", note="One on the pinion and one on each output shaft. Discarded at teardown."),
        "11": dict(name="Pinion yoke, front", pn="5590551", note="The front propeller shaft's universal joint bolts to it."),
        "12": dict(name="Output shafts", note="The list prints a quantity of one. There is one on each side."),
        "13": dict(name="Output shaft bearings"), "14": dict(name="Output shaft seals"),
        "15": dict(name="Output flanges", note="The brake rotor and the half shaft bolt here."),
        "16": dict(name="Output flange O-rings"),
        "17": dict(name="Pinion depth shim", pn="5579445-54", note="Sets how deep the pinion meshes with the ring gear. The list has 26 thicknesses, 0.0835 to 0.1120 in. The first is shown."),
        "18": dict(name="Rear pinion bearing"), "19": dict(name="Side bearings"),
        "20": dict(name="Side bearing shims", pn="5579453-44", note="Set the side bearing load and the gear backlash. The list has 40 thicknesses, 0.0745 to 0.1184 in. The first is shown."),
        "22": dict(name="Cover"), "23": dict(name="Fill plug"),
        "24": dict(name="Cover capscrews", torque="16 lb-ft"),
        "25": dict(name="Differential gear unit", note="Worm gears inside let the two shafts turn at different speeds and send torque to the side with more grip."),
        "26": dict(name="Ring gear capscrews"),
        "28": dict(name="Pinion gear", pn="5579435", note="A1 and A2 trucks use 5935391. Turned by the propeller shaft. Sold only with its ring gear as a matched set (item 27)."),
        "29": dict(name="Ring gear", pn="5579428", note="A1 and A2 trucks use 5935392."),
        "30": dict(name="Magnetic drain plug"),
    },
    moves={**{k + s: [X(1, d * 210), X(2, d * v)] for s, d in (("a", 1), ("b", -1)) for k, v in (("16", 185), ("15", 130), ("14", 90), ("13", 65), ("12", 0))},
           "10b": [X(1, 210), X(2, 220)], "10c": [X(1, -210), X(2, -220)],
           "24": Yv(3, -620), "23": Yv(3, -600), "22": Yv(3, -540), "3": Yv(4, -470), "4a": Yv(4, -400), "4b": Yv(4, -400),
           "25a": Yv(5, -235), "25b": Yv(5, -235), "29": [Yv(5, -235), X(6, -92)], "26": [Yv(5, -235), X(6, 42)],
           **{k: [Yv(5, -235), X(6, v)] for k, v in (("19a", -86), ("19b", -50), ("20a", -110), ("19c", 92), ("19d", 62), ("20b", 116))},
           "10a": Yv(7, 330), "11": Yv(7, 250), "8": Yv(7, 205), "7": Yv(8, 170), "6b": Yv(8, 135), "6a": Yv(8, 95), "5": Yv(8, 92),
           "28": Yv(8, -215 + 110), "18b": Yv(8, -62), "18a": Yv(8, -35), "17": Yv(8, -28), "30": [3, 0, 0, -60]},
    colors={"2": "olive", "22": "olive", "4": "olive", "28": "hot", "29": "amber", "25a": "steel", "25b": "brass", "7": "dark", "14": "dark", "16": "dark", "11": "slate", "15": "slate"},
    how=[["The pinion turns the ring gear", "The propeller shaft spins the small pinion, which drives the big ring gear around the corner."],
         ["It slows things down", "The pinion turns 2.56 times for each turn of the ring gear. Some trucks have 2.73."],
         ["The case carries both shafts", "The ring gear is bolted to the case. Gears inside the case drive the left and right output shafts."],
         ["Corners need two speeds", "In a turn the outside wheel travels farther. The worm gears let one shaft run ahead of the other while both keep pulling."]],
    basis=["The bearings use the standard catalog sizes for the bearing numbers printed in the parts list. Screw sizes are printed too. The housing and gear shapes are estimated.",
           "The gears have 16 and 41 teeth because that gives the manual's 2.56:1 ratio. The real counts have not been checked. The pinion is drawn on the ring gear's center line to keep the shapes simple."],
    cut=("z", -1, 0), view=[-.75, -1, .75],
    spin=dict(note="Turn the gears", groups=[dict(keys=["29", "25a", "25b", "26", "19b", "19d", "12a", "12b", "15a", "15b", "10b", "10c", "16a", "16b"], axis="x", at=[0, 0, 0], rate=1),
                                              dict(keys=["28", "11", "8", "10a", "5", "6b", "18b"], axis="y", at=[0, 0, 0], rate=-41 / 16)]),
    ghost=["2", "22", "24", "23"],
    allow=[("28", "29")],     # the teeth are drawn in mesh and touch
)
