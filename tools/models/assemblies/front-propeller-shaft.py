from cad import *
# X: along the shaft, transfer case end at -X, front differential at +X. Tubes are drawn shorter than real.
JX = (-470, 60, 470)        # universal joint centres


def cross():
    c = Sphere(17)
    for a in (0, 90, 180, 270):
        c += Rot(a, 0, 0) * (rod((0, 0, 10), (0, 0, 38), 8.2) + rod((0, 0, 8), (0, 0, 22), 11))
    return c - Rot(45, 0, 0) * (Pos(0, 0, 0) * rod((0, 0, 12), (0, 0, 30), 3.3))


def cups():
    k = rod((0, 0, 24), (0, 0, 46), 13.4) - rod((0, 0, 23), (0, 0, 41), 8.5)
    return [Rot(a, 0, 0) * k for a in (0, 90, 180, 270)]


def yoke(x, s, axis, root):
    """Ears around the joint at x, on the side s, holding the caps on 'axis' (y or z). root: tube radius."""
    e = None
    for t in (1, -1):
        if axis == "z":
            a = Pos(x, 0, 0) * (rod((0, 0, t * 25), (0, 0, t * 46), 20) + box(s * 2, s * 52, -17, 17, t * 25, t * 46))
        else:
            a = Pos(x, 0, 0) * (rod((0, t * 25, 0), (0, t * 46, 0), 20) + box(s * 2, s * 52, t * 25, t * 46, -17, 17))
        e = a if e is None else e + a
    e += cyl(x + s * 40, x + s * 62, 46) & cyl(x + s * 30, x + s * 80, 46)
    e -= Pos(x, 0, 0) * Sphere(38)
    h = Pos(x, 0, 0) * (rod((0, 0, -60), (0, 0, 60), 13.45) if axis == "z" else rod((0, -60, 0), (0, 60, 0), 13.45))
    return e - h


def snaps(x, axis):
    o = []
    for t in (1, -1):
        r = ring(0, 1.6, 7, 13.2) - box(-1, 3, 0, 20, -3, 3)
        o.append(Pos(x, 0, 0) * (Pos(0, 0, t * 46.2 - (0 if t > 0 else 1.6)) * to_z(r) if axis == "z" else Pos(0, t * 46.2 - (0 if t > 0 else 1.6), 0) * to_y(r)))
    return group(o)


def build():
    p = {}
    for i, x in enumerate(JX):
        it = {0: ("8", "7", "9", "10")}.get(i, ("21", "20", "22", "23"))
        sf = "" if i == 0 else "ab"[i - 1]
        q = [Pos(x, 0, 0) * k for k in cups()]
        p[it[0] + sf] = Pos(x, 0, 0) * cross()
        for d_, c_ in zip(("t", "l", "b", "r"), q):        # top, left, bottom, right
            p[it[1] + sf + d_] = c_
        p[it[2] + sf] = Pos(x, 0, 0) * Rot(45, 0, 0) * (Pos(0, 0, 18.5) * to_z(fitting(6.35)))
        for ax in ("z",) if i == 0 else ("z", "y") if i == 1 else ("y",):
            a_, b_ = snaps(x, ax).solids().sort_by(Axis.Z if ax == "z" else Axis.Y)
            p[it[3] + sf + ("b" if ax == "z" else "r")], p[it[3] + sf + ("t" if ax == "z" else "l")] = a_, b_
    # coupling shaft with its centre bearing
    a = yoke(JX[0], 1, "z", 30) + ring(JX[0] + 60, -130, 27, 31) + cyl(JX[0] + 55, JX[0] + 64, 31)
    a += rev([(-134, 0), (-134, 31), (-126, 31), (-118, 20), (-96, 20), (-96, 17.4), (-54, 17.4), (-54, 15.4), (0, 15.4), (0, 0)])
    a += prism(spline(16, 15.3, 17.9), -54, 0)
    p["11"] = a
    br = group([ring(-92, -72, 17.6, 21), ring(-92, -72, 29, 33)] + [Rot(40 * i, 0, 0) * (Pos(-82, 0, 25) * Sphere(5.2)) for i in range(9)])
    rub = rev([(-92, 33.2), (-72, 33.2), (-72, 38), (-78, 44), (-72, 52), (-92, 52), (-86, 44), (-92, 38)])
    br_ = ring(-94, -70, 52.2, 56) & box(-100, -60, -70, 70, -70, 0)
    for s in (1, -1):
        br_ += box(-94, -70, s * 52.2, s * 56, -.5, 48) + box(-94, -70, s * 52.2, s * 98, 44, 48)
        br_ -= Pos(-82, s * 80, 46) * Cylinder(5.9, 20)
    p["12a"], p["12b"], p["12c"] = br, rub, br_
    p["5"] = at(to_z(Pos(41.5, 0, 0) * bolt(11.1, 25.4, 15.9, 7, 1.8)), (-82, 80, 0), (-82, -80, 0))
    p["4a"] = at(to_z(Pos(41.8, 0, 0) * washer(11.1)), (-82, 80, 0), (-82, -80, 0))
    p["4b"] = at(to_z(Pos(48.2, 0, 0) * washer(11.1)), (-82, 80, 0), (-82, -80, 0))
    p["3"] = at(to_z(Pos(50.2, 0, 0) * nut(11.1, 9.5, 15.9)), (-82, 80, 0), (-82, -80, 0))
    # slip yoke and dust cap
    y = yoke(JX[1], -1, "z", 30) + rev([(-52, 0), (-52, 25), (-38, 25), (-38, 28), (4, 28), (4, 0)])
    y -= cyl(-60, 2, 15.9) + prism(spline(16, 15.9, 18.3), -60, 2)
    y -= zcyl(20, 40, 3.5, -47, 0)
    p["19"] = y
    p["17"] = rev([(-58, 18.4), (-58, 29), (-40, 29), (-40, 25.3), (-53, 25.3), (-53, 18.4)]) - Pos(-47, 0, 20) * Cylinder(3.3, 30)
    p["18"] = Pos(-47, 0, 29) * to_z(fitting(6.35))
    b = yoke(JX[1], 1, "y", 30) + yoke(JX[2], -1, "y", 30) + ring(JX[1] + 60, JX[2] - 60, 27, 31) + cyl(JX[1] + 55, JX[1] + 64, 31) + cyl(JX[2] - 64, JX[2] - 55, 31)
    p["24"] = b
    # straps hold the free caps to the differential yoke; U-bolts hold them to the transfer case yoke
    def strap(x, s):
        o = []
        for t in (1, -1):
            k = Pos(x, 0, t * 35) * to_z(Pos(-7, 0, 0) * (ring(0, 14, 13.5, 16) & box(0, 14, -20, 20, -20, 20)))
            k = (Pos(x, 0, t * 35) * (zcyl(-7, 7, 16) - zcyl(-8, 8, 13.5))) & box(x - s * 30, x - s * 0, -40, 40, -60, 60)
            for u in (1, -1):
                k += box(x - s * 2.5, x, u * 13.5, u * 29, t * 35 - 7, t * 35 + 7)
                k -= Pos(x, u * 22, t * 35) * Rot(0, 90, 0) * Cylinder(3.4, 20)
            o.append(k)
        return group(o)
    p["1"] = strap(JX[2], 1)
    sc = bolt(6.35, 15.7, 9.5, 4.5, .91) + ring(-1.4, 0, 3.2, 7)
    p["2"] = at(sc, *[(JX[2] - 2.6, u * 22, t * 35) for t in (1, -1) for u in (1, -1)])
    ub, un, uw = [], [], []
    for t in (1, -1):
        f = Pos(JX[0], t * 35, 0) * (Rot(90, 0, 0) * (Cylinder(17.7, 7) - Cylinder(13.5, 9)))
        f = f & box(JX[0], JX[0] + 30, -60, 60, -30, 30)
        for u in (1, -1):
            f += Pos(0, t * 35, u * 15.6) * flip(threaded(-JX[0] - .2, -JX[0] + 34, 3.2, 1))
            un.append(Pos(JX[0] - 20, t * 35, u * 15.6) * flip(nut(6.35, 5.5, 11)))
            uw.append(Pos(JX[0] - 18.2, t * 35, u * 15.6) * lockwasher(6.35))
        ub.append(f)
    p["13"], p["14"], p["15"] = group(ub), group(un), group(uw)
    return p


X = lambda step, v: [step, v, 0, 0]
BACK = X(4, -230)        # the coupling shaft, and the hardware that held it, slide away
SPEC = dict(
    title="Front propeller shaft", short="Propeller shaft", manual="tm-9-2320-280-24p-1", figure="136",
    fits="A1 trucks and M1097, with the model 242 transfer case: U-bolts at the transfer case, straps at the differential.",
    lede="The two-piece drive shaft from the transfer case to the front differential. Three universal joints let it bend, and a sliding spline lets it change length.",
    order="TM 9-2320-280-20-2, paragraphs 6-2, 6-3 and 6-7",
    steps=["Assembled. Drag the slider to take it apart.",
           "Remove the four capscrews and two bearing straps at the front differential.",
           "Remove the four nuts, lockwashers and two U-bolts at the transfer case.",
           "Remove the two nuts, washers and capscrews that hold the center bearing to the engine mount.",
           "Mark both halves, then pull the coupling shaft out of the slip yoke.",
           "Pry the dust cap off the slip yoke.",
           "At each universal joint, remove the grease fitting and the snap rings.",
           "Press out the bearing cups and take out the crosses."],
    items={
        "1": dict(name="Bearing straps", pn="2-70-59", use="12342643-1"), "2": dict(name="Strap capscrews", pn="231401", use="12342643-1", torque="13-18 lb-ft"),
        "3": dict(name="Center bearing nuts"), "4": dict(name="Center bearing washers"), "5": dict(name="Center bearing capscrews", torque="60 lb-ft"),
        "6": dict(name="Coupling shaft assembly", pn="12342620", note="Items 7 through 12."),
        "7": dict(name="Bearing cups, rear joint", pn="2-6-288X", note="Needle bearings inside. Tape them on when the shaft is off so the needles don't fall out."),
        "8": dict(name="Cross, rear joint", pn="2-5-848X"), "9": dict(name="Grease fitting, rear joint"), "10": dict(name="Snap rings, rear joint"),
        "11": dict(name="Coupling shaft", pn="2-60-1081"), "12": dict(name="Center bearing", note="A ball bearing held in rubber, so shaft vibration doesn't reach the truck."),
        "13": dict(name="U-bolts"), "14": dict(name="U-bolt nuts", torque="13-18 lb-ft"), "15": dict(name="U-bolt lockwashers"),
        "16": dict(name="Front shaft assembly", pn="5935394", note="Items 17 through 24."),
        "17": dict(name="Dust cap", note="Discarded at teardown. On the truck its grease fitting lines up with the wide spline."), "18": dict(name="Grease fitting, dust cap"),
        "19": dict(name="Slip yoke", pn="2-3-10021X", note="Slides on the coupling shaft's splines as the axle and engine move."),
        "20": dict(name="Bearing cups, front joints", pn="2-6-288X"), "21": dict(name="Crosses, front joints", pn="2-5-848X"),
        "22": dict(name="Grease fittings, front joints"), "23": dict(name="Snap rings, front joints"), "24": dict(name="Front shaft", pn="2-60-1082"),
    },
    moves={"1": [1, -45, -105, 0], "2": [1, -85, -105, 0], "13": [[2, 45, -105, 0], BACK], "14": [[2, -75, -105, 0], BACK], "15": [[2, -45, -105, 0], BACK],
           "3": [[3, 0, 0, 90], BACK], "4b": [[3, 0, 0, 62], BACK], "5": [[3, 0, 0, -80], BACK], "4a": [[3, 0, 0, -48], BACK],
           **{k: [4, -230, 0, 0] for k in ("11", "12a", "12b", "12c")}, "17": X(5, -75), "18": [5, -75, 0, 34]},
    extra={}, colors={"11": "olive", "24": "olive", "19": "amber", "8": "hot", "21": "hot", "12b": "rubber", "12c": "slate", "13": "slate", "17": "dark"},
    how=[["Universal joints bend", "Each joint is a cross with four bearing cups. It passes the spin along even when the shafts don't line up."],
         ["The spline slides", "The slip yoke rides on the coupling shaft's splines, so the whole shaft can get longer or shorter."],
         ["A bearing holds the middle", "The center bearing keeps the long shaft from whipping. It bolts to an engine mount."],
         ["Full time, both axles", "The transfer case always sends power to the front. This shaft turns whenever the truck moves."]],
    basis=["The tubes are drawn much shorter than the real shaft so the joints are easy to see. Screw sizes are printed. Everything else is estimated from the plate."],
    cut=("y", 1, 0), view=[-.35, -1, .5],
)
# the joints come apart last: fittings and rings, then cups and crosses
M = SPEC["moves"]
for sf, base in (("", -230), ("a", 0), ("b", 0)):
    n = ("7", "8", "9", "10") if not sf else ("20", "21", "22", "23")
    off = [[4, -230, 0, 0]] if not sf else []
    M[n[2] + sf] = off + [[6, 0, -60, 60]]
    for q, u in (("t", (0, 0, 1)), ("b", (0, 0, -1)), ("l", (0, 1, 0)), ("r", (0, -1, 0))):
        M[n[0] + sf + q] = off + [[7, 0, 34 * u[1], 34 * u[2]]]
        M[n[3] + sf + q] = off + [[6, 0, 62 * u[1], 62 * u[2]]]
    M[n[1] + sf] = off
SPEC.pop("extra")
SPEC["allow"] = [("7l", "13"), ("7r", "13")]
for k in ("10l", "10r", "23bt", "23bb"):      # those caps are held by the straps and U-bolts, not snap rings
    M.pop(k)
