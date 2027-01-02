from cad import *
# X: worm and rack piston, steering shaft at +X. Z: pitman shaft, side cover on top.
# Printed wear limits set the bores: piston 79.45, valve 51.64, worm support 26.42, pitman bearing 44.80 outside and 31.75 inside (mm).
RP, RV, RW, RB, RS = 79.45 / 2, 51.64 / 2, 26.42 / 2, 44.8 / 2, 31.75 / 2
N, RT, PY, X0 = 11, 31, 27, -20            # sector: teeth, pitch radius; rack pitch plane; pitman shaft position
AY = PY + RT
LEAD, BALL = 12.5, 3.55


def worm_groove(r, x0, x1, d):
    h = Helix(LEAD, x1 - x0, r)
    return Pos(x0, 0, 0) * Rot(0, 90, 0) * sweep(Plane(h @ 0, z_dir=h % 0) * Circle(d), path=h)


def build():
    p = {}
    XY = Pos(X0, AY, 0)
    # housing
    h = cyl(-104, 62, 49) + cyl(56, 141, 35.5) + rev([(50, 0), (50, 49), (62, 49), (74, 35.5), (74, 0)])
    h += XY * zcyl(-88, 46, 30) + XY * zcyl(-26, 46, 47)
    cov = [polar(52, a) for a in (45, 135, 225, 315)]
    for x, y in cov:
        h += XY * zcyl(26, 46, 10.5, x, y)
    for x in (-78, 40):
        h += Pos(x, -46, -18) * (ycyl(-10, 22, 15)) 
    h += Pos(82, 0, 0) * zcyl(20, 45, 15) + Pos(112, 0, 0) * zcyl(20, 45, 15)
    h -= cyl(-110, 50, RP) + cyl(49, 62, RW) + cyl(61.9, 150, RV)
    h -= cyl(120, 150, 28.4) 
    h -= XY * zcyl(-20, 50, 38.2) + XY * zcyl(-100, 0, RB)
    h -= ring(-101.2, -97.8, 30, RP + 2.2)
    for x, y in cov:
        h -= XY * zcyl(8, 50, 4.9, x, y)
    for x in (-78, 40):
        h -= Pos(x, -46, -18) * ycyl(-20, 8, 5.6)
    h -= Pos(82, 0, 0) * zcyl(24, 50, 8.6) + Pos(112, 0, 0) * zcyl(24, 50, 8.6)
    h -= XY * zcyl(46, 60, 64)
    p["5"] = h
    # rack piston
    k = cyl(-84, 34, RP - .3)
    k -= box(X0 - 48, 40, PY - 6.6, 60, -60, 60)
    pitch = 2 * math.pi * RT / N
    for i in range(-2, 3):
        c = X0 + (i + .5) * pitch
        if c < 32 and c > X0 - 46:
            k += slab([(c - pitch * .36, PY - 6.8), (c + pitch * .36, PY - 6.8), (c + pitch * .15, PY + 5), (c - pitch * .15, PY + 5)], -17, 17) & cyl(-84, 34, RP - .3)
    k -= cyl(-90, 40, 11.1)
    k -= worm_groove(11.2, -66, 30, BALL + .1)
    k -= cyl(-90, -72, 16.2)
    k -= ring(-79.2, -72.8, RP - 4.6, RP)
    k -= box(-34, 14, -11, 11, 25, 45)
    for x in (-27, 7):
        k -= zcyl(0, 30, 4.2, x, 7)
        k -= zcyl(20, 30, 1.9, x + (-3 if x < 0 else 3), -7)
    p["8a"] = k
    w = cyl(-62, 48, 10.6) + cyl(46, 64, 12.9) + cyl(63.9, 71.5, 22)
    w -= worm_groove(11.2, -66, 42, BALL + .1)
    w -= cyl(-70, 80, 5)
    p["8b"] = w
    hx = Helix(LEAD, 96, 11.2)
    balls = [Pos(-66, 0, 0) * Rot(0, 90, 0) * (Pos(*(hx @ (.34 + i * .0165))) * Sphere(BALL)) for i in range(24)]
    p["8c"] = group(balls)
    g = rod((-27, 7, 12), (-27, 7, 31), 4) + rod((7, 7, 12), (7, 7, 31), 4) + rod((-27, 7, 31), (7, 7, 31), 4) + Pos(-27, 7, 31) * Sphere(4) + Pos(7, 7, 31) * Sphere(4)
    p["8d"] = g - zcyl(0, 15.5, 6, -27, 7) - zcyl(0, 15.5, 6, 7, 7)
    cl = box(-34, 14, -10.5, 2, 25.1, 26.8) + box(-24, 4, 0, 11.5, 35.2, 36.6) + box(-24, 4, -1, 1, 25.1, 36.6)
    for x in (-30, 10):
        cl -= zcyl(20, 30, 2.1, x, -7)
    p["8e"] = cl
    p["8f"] = at(Pos(0, 0, 26.9) * to_nz(bolt(3.6, 6.2, 6.5, 2.6, .8)), (-30, -7, 0), (10, -7, 0))
    p["8g"] = Pos(-84.2, 0, 0) * (bolt(32, 11, 27, 5.5, 1.8))
    p["9"] = group([ring(-79, -73, RP - 2.2, RP - .05), ring(-78.4, -73.6, RP - 4.5, RP - 2.3)])
    # end plug and its ring
    p["22"] = rev([(-97.6, 0), (-97.6, RP - .2), (-93, RP - .2), (-93, RP - 3), (-90, RP - 3), (-90, 0)]) - cyl(-91, -89, 30)
    p["21a"] = snapring(-101, -98, RP - 5, RP + 2, 16)
    p["21b"] = Pos(-91.3, 0, 0) * Rot(0, 90, 0) * Torus(RP - 1.4, 1.3)
    # worm thrust bearing at the housing shoulder
    p["7"] = group([ring(72, 73.6, 14, 24), ring(76, 77.6, 14, 24)] + [Rot(24 * i, 0, 0) * (Pos(74.8, 0, 19) * Cylinder(1.15, 8)) for i in range(15)])
    # valve: body, spool, stub shaft
    b = ring(78, 118, 17.2, RV - .5)
    for x in (82, 94, 106):
        b -= ring(x, x + 2.6, RV - 2.6, RV + 1)
    for x in (88.8, 100.8, 112):
        b -= ring(x - 1.6, x + 1.6, RV - 2, RV + 1)
        for i in range(4):
            b -= Rot(90 * i + x, 0, 0) * (Pos(x, 0, 20) * Cylinder(1.8, 16))
    p["14"] = b
    s = ring(80, 116, 11.2, 17)
    for i in range(6):
        s -= Rot(60 * i, 0, 0) * box(85, 111, -2.4, 2.4, 15, 20)
    p["15"] = s
    st = rev([(72.5, 0), (72.5, 8), (78.2, 8), (78.2, 16.5), (79.8, 16.5), (79.8, 10.9), (150, 10.9), (152, 10), (184, 10), (184, 0)]) + prism(spline(30, 9.4, 11), 156, 182)
    p["16"] = st
    p["13"] = group([ring(x + .2, x + 2.4, RV - 2.5, RV - .1) for x in (82, 94, 106)] + [Pos(79.1, 0, 0) * ring(-.5, .5, 16.7, 17)])
    # adjuster plug, its bearings and seals, locknut
    pl = ring(121.6, 148, 17.3, 28.1)
    for i in range(12):
        pl -= ring(123 + 2 * i, 124 + 2 * i, 27.3, 29)
    for i in range(4):
        pl -= Rot(45 + 90 * i, 0, 0) * cyl(144, 150, 2.4, 0, 22.8)
    p["11a"] = pl
    p["11b"] = group([ring(118.1, 119.2, 12, 23.5), ring(120.5, 121.5, 12, 23.5)] + [Rot(24 * i, 0, 0) * (Pos(119.85, 0, 18) * Cylinder(.6, 8)) for i in range(15)])
    p["11c"] = ring(124, 134, 11.1, 17.2)
    p["12"] = group([ring(135, 139, 11, 17.2), ring(139.6, 142, 11, 17.2), snapring(143, 144.4, 13, 17.2, 6)])
    ln = ring(141.1, 147, 28.5, 42)
    for i in range(8):
        ln -= Rot(45 * i, 0, 0) * box(140, 148, -4, 4, 38, 44)
    p["10"] = ln
    p["6"] = Pos(82, 0, 27) * to_z(ring(0, 12, 3, 8.5))
    # pitman shaft with its toothed sector
    sh = zcyl(-26, 44, 18) + zcyl(-92, -30, RS - .1) + Pos(0, 0, -138) * to_z(prism(spline(36, 13.9, 15.6), 0, 32)) + Pos(0, 0, -106) * to_z(rev([(-.1, 0), (-.1, 14), (14.1, 15.7), (14.1, 0)]))
    sh += Pos(0, 0, -137.5) * to_nz(threaded(0, 24, 11.1, 1.8))
    sec = slab(gear_outline(N, RT, .9, 1.15, -math.pi / 2, .15), -17, 20) & slab([(0, 0), (-46, -20), (-46, -60), (46, -60), (46, -20)], -17, 20)
    sh += sec + zcyl(-17, 20, 24)
    sh -= zcyl(37, 50, 9)
    sh += zcyl(36, 41, 8.5) + Pos(0, 0, 41) * to_z(threaded(0, 47, 5.2, 1.5))
    p["4"] = XY * sh
    c = link([(0, 0, 47)], 47.5, 57)
    for x, y in cov:
        c += zcyl(47.5, 57, 10.5, x, y)
    c += zcyl(57, 72, 19) + (zcyl(20.5, 48, 26) - zcyl(20, 45, 18.3))
    c -= zcyl(40, 80, 5.5)
    for x, y in cov:
        c -= zcyl(40, 60, 5.2, x, y)
    p["2"] = XY * c
    ga = zcyl(46.1, 47.4, 46.5)
    for x, y in cov:
        ga += zcyl(46.1, 47.4, 10.5, x, y)
    ga -= zcyl(40, 50, 39)
    for x, y in cov:
        ga -= zcyl(40, 60, 5.2, x, y)
    p["3a"] = XY * ga
    p["3b"] = XY * at(Pos(0, 0, 57.1) * to_nz(bolt(9.5, 23, 14.3, 6.3, 1.6)), *[(x, y, 0) for x, y in cov])
    p["1"] = XY * (Pos(0, 0, 72.2) * to_z(nut(10.6, 9, 16)))
    nd = [ring(0, 30, RB - 2, RB - .05)] + [Rot(15 * i, 0, 0) * cyl(2, 28, 2.0, 0, 18.0) for i in range(24)]
    p["20"] = XY * (Pos(0, 0, -58) * to_z(group(nd)))
    Z = lambda q, z: XY * (Pos(0, 0, z) * to_nz(q))
    lip = rev([(0, RB - .1), (6, RB - .1), (6, 16.4), (4, 16), (2, 17.5), (2, RB - 2), (0, RB - 2)])
    p["19a"], p["19b"], p["19c"], p["19d"] = Z(lip, -58.5), Z(ring(0, 1.6, 16.4, RB - .1), -65), Z(lip, -67), Z(ring(0, 1.6, 16.4, RB - .1), -73.5)
    p["19e"] = Z(snapring(0, 1.6, 18.5, RB - .1, 8), -75.6)
    p["18"] = XY * (Pos(0, 0, -139) * to_nz(lockwasher(22.2, 4.5)))
    p["17"] = XY * (Pos(0, 0, -143.8) * to_nz(nut(22.2, 17, 33.3)))
    return p


X = lambda step, v: [step, v, 0, 0]
Zz = lambda step, v: [step, 0, 0, v]
SPEC = dict(
    title="Power steering gear", short="Steering gear", manual="tm-9-2320-280-24p-1", figure="172",
    fits="Saginaw gear, part number 12339896.",
    lede="The box that turns steering wheel motion into a strong sideways push. A worm moves a piston, hydraulic pressure helps it along, and the piston's teeth swing the pitman shaft.",
    order="TM 9-2320-280-34, paragraph 11-5",
    steps=["Assembled. Drag the slider to take it apart.",
           "Hold the adjuster screw and remove its locknut. Remove the four capscrews and the side cover.",
           "Force out the retaining ring and remove the housing end plug and its O-ring.",
           "Remove the rack piston plug, then lift out the pitman shaft.",
           "Turn the stub shaft to drive the rack piston out. An arbor keeps the balls in place.",
           "Remove the large locknut and the adjuster plug with its bearing and seals.",
           "Pull the valve and worm shaft out together, then the thrust bearing.",
           "Take the valve apart: body, spool, stub shaft and rings.",
           "Take the ball guide off the rack piston and collect the 24 balls: 12 black and 12 chrome.",
           "Remove the pitman shaft retaining ring, washers, seals and needle bearing."],
    items={
        "1": dict(name="Adjuster locknut", note="Locks the screw that sets how tightly the sector meshes with the rack."),
        "2": dict(name="Side cover"), "3": dict(name="Side cover gasket and capscrews", torque="40 lb-ft", note="Printed as one seal kit."),
        "4": dict(name="Pitman shaft", pn="5740442", note="Its toothed sector meshes with the rack piston. The pitman arm fits on the splined end."),
        "5": dict(name="Housing", pn="5740454"), "6": dict(name="Check valve", pn="7834284", note="Sits under the pressure port."),
        "7": dict(name="Worm thrust bearing"), 
        "8": dict(name="Rack piston and worm set", torque="75 lb-ft at the piston plug", note="Piston, worm, ball guide, 24 balls and end plug, sold as one kit."),
        "9": dict(name="Rack piston ring and O-ring", note="Seals the piston in its bore. Discarded at teardown."),
        "10": dict(name="Adjuster plug locknut"), "11": dict(name="Adjuster plug and bearings", note="Sets the load on the worm's bearings."),
        "12": dict(name="Stub shaft seals", note="Discarded at teardown."), "13": dict(name="Valve rings", note="Keep pressure and return fluid apart."),
        "14": dict(name="Valve body"), "15": dict(name="Valve spool", note="Twists slightly inside the body to send fluid to one side of the piston or the other."),
        "16": dict(name="Stub shaft", note="The steering column connects here."),
        "17": dict(name="Pitman arm nut", torque="185 lb-ft"), "18": dict(name="Pitman arm lockwasher"),
        "19": dict(name="Pitman shaft seals", pn="5740452", note="A single-lip seal, a double-lip seal, two washers and a retaining ring. The usual place for a leak."),
        "20": dict(name="Pitman shaft needle bearing", note="Replace it if the inside is worn past 1.2510 in."),
        "21": dict(name="End plug retaining ring and O-ring"), "22": dict(name="Housing end plug"),
    },
    moves={
        "1": Zz(1, 372), "3b": Zz(1, 345), "2": Zz(1, 300), "3a": Zz(1, 272), "21a": X(2, -360), "22": X(2, -335), "21b": X(2, -312),
        "8g": X(3, -275), "4": Zz(3, 165), "8a": X(4, -165), "9": [X(4, -165), X(8, -62)], "8c": [X(4, -165), Zz(8, 92)], "8d": [X(4, -165), Zz(8, 62)], "8e": [X(4, -165), Zz(8, 84)], "8f": [X(4, -165), Zz(8, 104)],
        "10": X(5, 410), "12": [X(5, 335), X(7, 48)], "11a": X(5, 318), "11b": [X(5, 300), X(7, -12)], "11c": [X(5, 335), X(7, 26)],
        "8b": X(6, 105), "7": [X(6, 105), X(7, 12)], "14": [X(6, 105), X(7, 90)], "13": [X(6, 105), X(7, 42)], "15": [X(6, 105), X(7, 142)], "16": [X(6, 105), X(7, 30)],
        "6": Zz(6, 52), "18": Zz(9, -18 - 90), "17": Zz(9, -125), "19e": Zz(9, -92), "19d": Zz(9, -80), "19c": Zz(9, -68), "19b": Zz(9, -54), "19a": Zz(9, -44), "20": Zz(9, -38),
    },
    colors={"5": "olive", "2": "olive", "4": "amber", "8a": "hot", "8b": "steel", "8c": "dark", "8d": "brass", "8e": "slate", "9": "dark", "12": "dark", "13": "dark", "14": "slate", "15": "brass",
            "11a": "slate", "19a": "rubber", "19c": "rubber", "3a": "brass", "22": "slate", "21b": "dark"},
    how=[["The wheel turns a valve first", "A small twist between the stub shaft and the worm opens the valve and lets fluid in."],
         ["Fluid pushes the piston", "Pressure on one side of the rack piston does most of the work."],
         ["Balls make it roll", "The worm moves the piston through a stream of steel balls instead of sliding threads, so there is very little friction."],
         ["Teeth swing the shaft", "The piston's teeth turn the sector, and the pitman arm swings the steering linkage."]],
    basis=["The four main bores and the pitman shaft size come from the wear limits printed in TM 9-2320-280-34. The ball count is printed too. Other shapes and sizes are estimated from the plate.",
           "M1151 trucks from serial number 246890 have a different, larger steering gear."],
    cut=("y", 1, 0), view=[.35, -1, .5],
    spin=None, ghost=["5"],
)
