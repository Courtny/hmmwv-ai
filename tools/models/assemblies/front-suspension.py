from cad import *
# Left front corner. X outboard, Y along the truck, Z up. Lower arm pivots on the line x = 0, z = 0.
UP = 292                    # height of the upper arm's ball joint plate
UX = 95                     # upper arm pivots sit farther out
BX = 395                    # ball joint line


def flat(chains, inset=0):
    """Union of tangent-joined circles as one flat (x, y) face."""
    f = None
    for c in chains:
        for (x, y, r), (u, v, q) in zip(c, c[1:]):
            r, q = r - inset, q - inset
            L = math.hypot(u - x, v - y)
            a, k = math.atan2(v - y, u - x), math.acos((r - q) / L) 
            # the joining quad stops a hair inside the circles so no edge is exactly tangent
            r1, q1 = r * .9995, q * .9995
            P = [(x + r1 * math.cos(a + k), y + r1 * math.sin(a + k)), (x + r1 * math.cos(a - k), y + r1 * math.sin(a - k)),
                 (u + q1 * math.cos(a - k), v + q1 * math.sin(a - k)), (u + q1 * math.cos(a + k), v + q1 * math.sin(a + k))]
            for g in (Pos(x, y) * Circle(r), Pos(u, v) * Circle(q), make_face(Polyline(*P, close=True))):
                f = g if f is None else f + g
    return f


def solid(face, z0, z1):
    return Pos(0, 0, z0) * extrude(face, z1 - z0, dir=(0, 0, 1))


def channel(chains, z0, z1, wall=8):
    """Pressed arm: outline from tangent circles, hollow from below."""
    return solid(flat(chains), z0, z1) - solid(flat(chains, wall), z0 - 1, z1 - wall)


def ball_joint(x, z, down, r=42):
    """Ball joint with its flange on the plane z; stud points down."""
    s = zcyl(z, z + 7, 30, x, 0)
    for a in (35, 145, 215, 325):
        cx, cy = polar(40, a)
        s += link([(x, 0, 24), (x + cx, cy, 11)], z, z + 7)
        s -= zcyl(z - 1, z + 8, down["hole"], x + cx, cy)
    s += Pos(x, 0, z + 5) * (Sphere(29) & Pos(0, 0, 20) * Box(80, 80, 40))
    s += Pos(x, 0, z) * to_nz(rev([(-4, 0), (-4, 27), (8, 27), (20, 21), (24, 16), (24, 0)]))
    s += Pos(x, 0, z - 24) * to_nz(rev([(0, 0), (0, 12.6), (28, 10.2), (28, 0)])) + Pos(x, 0, z - 52) * to_nz(threaded(0, 27, 7.9, 1.4))
    return s - Pos(x, 0, z - 71.5) * Rot(90, 0, 0) * Cylinder(2, 40)


def coil(r, d, z0, z1, turns):
    h = Helix((z1 - z0) / turns, z1 - z0, r)
    c = sweep(Plane(h @ 0, z_dir=h % 0) * Circle(d / 2), path=h)
    return Pos(0, 0, z0) * c


def build():
    p = {}
    corners = [polar(40, a) for a in (35, 145, 215, 325)]
    # ---- lower arm
    piv = (150, -150)
    lo = channel([[(0, 150, 30), (190, 92, 31), (330, 32, 34), (BX - 28, 0, 52)], [(0, -150, 30), (190, -92, 31), (330, -32, 34), (BX - 28, 0, 52)]], -26, 22)
    lo += zcyl(-25, 21, 107, 190, 0)
    lo -= zcyl(-30, 13, 99, 190, 0)
    lo += zcyl(12, 30, 51, 190, 0)
    lo -= zcyl(-40, 40, 43, 190, 0)
    lo -= box(290, BX + 120, -90, 90, -60, 13.9)
    u = channel([[(UX, 132, 29), (262, 106, 27), (335, 34, 32), (BX - 26, 0, 50)], [(UX, -132, 29), (262, -106, 27), (335, -34, 32), (BX - 26, 0, 50)]], UP - 22, UP + 22)
    u -= box(290, BX + 120, -90, 90, UP - 60, UP + 13.9)
    for name, arm, ox, oz, ys, h in (("20", lo, 0, 0, piv, 32), ("6", u, UX, UP, (132, -132), 30)):
        for y in ys:
            arm -= box(ox - 60, ox + 34, y - h - 2, y + h + 2, oz - 60, oz + 60)
            arm += Pos(ox, 0, oz) * ycyl(y - h, y + h, 31) + box(ox + 24, ox + 42, y - h + 4, y + h - 4, oz - 16, oz + 15)
            arm -= Pos(ox, 0, oz) * ycyl(y - h - 5, y + h + 5, 24.3)
        zt = oz + 22
        arm += link([(BX - 60, 0, 55), (BX - 5, 0, 55)], zt - 8, zt)
        arm -= zcyl(oz, oz + 60, 33, BX, 0) + box(BX, BX + 90, -33, 33, oz, oz + 60) + box(BX + 26, BX + 120, -90, 90, oz, oz + 60)
        for cx, cy in corners:
            arm += zcyl(zt - 8, zt, 12, BX + cx, cy) - zcyl(zt - 9, zt + 1, 33, BX, 0)
            arm -= zcyl(oz, oz + 40, 5.2, BX + cx, cy)
        p[name] = arm
    for x, y in ((135, 64), (245, -64)):
        p["20"] -= zcyl(0, 40, 8.6, x, y)
    # ---- bushings, pivot bolts, washers, nuts
    def pivots(x, z, ys, h, tag_b, tag, tags):
        for i, y in enumerate(ys):
            s = 1 if i == 0 else -1
            T = lambda q: Pos(x, y, z) * (to_y(q) if s > 0 else to_ny(q))
            p[tag_b + "ab"[i]] = T(group([rev([(-h - 6, 10), (-h - 6, 14), (h + 6, 14), (h + 6, 10)]), rev([(-h + .5, 14.2), (-h + .5, 24), (h, 24), (h, 31), (h + 5, 31), (h + 5, 14.2)])]))
            p[tags[0] + tag + "ab"[i]] = T(Pos(h + 9.5, 0, 0) * flip(bolt(19.05, 2 * h + 44, 28.6, 12, 2.5, 2 * h + 10)))
            p[tags[1] + tag + "ab"[i]] = T(group([Pos(h + 6.2, 0, 0) * washer(19.05, 3.2), Pos(-h - 9.6, 0, 0) * washer(19.05, 3.2)]))
            p[tags[2] + tag + "ab"[i]] = T(Pos(-h - 9.8, 0, 0) * flip(nut(19.05, 16, 28.6)))
    pivots(0, 0, piv, 32, "21", "L", ("1", "2", "3"))
    p["22"] = p.pop("1La")
    pivots(UX, UP, (132, -132), 30, "7", "U", ("1", "2", "3"))
    # ---- upper ball joint sits on top of its arm, lower one hangs under it
    zu, zl = UP + 22.1, 13.9 - 7
    p["8"] = ball_joint(BX, zu, dict(hole=5.2))
    p["17"] = ball_joint(BX, zl, dict(hole=5.2))
    p["10"] = Pos(BX, 0, zu - 60) * to_nz(nut(15.9, 14, 23.8, 6))
    p["18"] = Pos(BX, 0, zl - 60) * to_nz(nut(15.9, 14, 23.8, 6))
    co = to_y(Pos(-20, 0, 0) * cotter(3.2, 38))
    p["13a"] = Pos(BX, 0, zu - 71.5) * Rot(0, 90, 0) * co
    p["13b"] = Pos(BX, 0, zl - 71.5) * Rot(0, 90, 0) * co
    f = Rot(0, 0, 0) * (Pos(-25, 0, 20) * Rot(0, -145, 0) * fitting())
    p["9"] = Pos(BX, 0, zu + 5) * f - Pos(BX, 0, zu + 5) * Sphere(29.2)
    p["19"] = Pos(BX, 0, zl + 5) * f - Pos(BX, 0, zl + 5) * Sphere(29.2)
    ret = None
    for cx, cy in corners:
        if cx < 0 or True:
            q = zcyl(UP + 7, UP + 13.9, 11, BX + cx, cy)
            ret = q if ret is None else ret + q
    ret = (link([(BX + polar(40, a)[0], polar(40, a)[1], 11) for a in (35, 62, 90, 118, 145, 180, 215, 242, 270, 298, 325)], UP + 7, UP + 13.9)) - zcyl(UP, UP + 20, 28.5, BX, 0)
    for cx, cy in corners:
        ret -= zcyl(UP, UP + 20, 5.2, BX + cx, cy)
    p["11"] = ret
    P4 = lambda q: at(q, *[(BX + cx, cy, 0) for cx, cy in corners])
    p["12"] = P4(Pos(0, 0, UP + 5) * to_z(bolt(9.5, 38, 14.3, 6.2, 1.1)))
    p["5"] = P4(group([Pos(0, 0, UP + 5.1) * to_z(washer(9.5, 1.7)), Pos(0, 0, zu + 7.2) * to_z(washer(9.5, 1.7))]))
    p["4"] = P4(Pos(0, 0, zu + 9.1) * to_z(nut(9.5, 8.5, 14.3)))
    p["16"] = P4(Pos(0, 0, zl - 2) * to_z(bolt(9.5, 35, 14.3, 6.2, 1.6)))
    p["15"] = P4(group([Pos(0, 0, zl - 1.9) * to_z(washer(9.5, 1.7)), Pos(0, 0, 22.2) * to_z(washer(9.5, 1.7))]))
    p["14"] = P4(Pos(0, 0, 24.1) * to_z(nut(9.5, 8.5, 14.3)))
    # ---- spring and shock
    p["192:1"] = Pos(190, 0, 0) * coil(66, 19, 34, 350, 6.5)
    top, bot = 372, -62
    eye = lambda z: ycyl(-30, 30, 25, 190, z)
    body = zcyl(bot + 20, 190, 31, 190) + Pos(190, 0, 190) * to_z(rev([(0, 0), (0, 31), (16, 22), (16, 0)])) + zcyl(200, top - 20, 11, 190) + Pos(190, 0, top - 46) * to_z(rev([(0, 0), (0, 14), (10, 32), (14, 32), (14, 0)]))
    body += eye(top) + eye(bot)
    body -= ycyl(-40, 40, 13, 190, top) + ycyl(-40, 40, 13, 190, bot)
    p["193:4"] = body
    br = None
    for s in (1, -1):
        e = Pos(190, s * 38, 0) * Rot(90, 0, 0) * Cylinder(26, 12)
        e = Pos(0, 0, bot) * e
        pl = prism([(s * 32, bot + 23), (s * 44, bot + 23), (s * 70, 10), (s * 62, 13.8), (s * 52, 13.8)], 176, 204)
        q = e + pl + link([(190, s * 57, 12), (190 - s * 55, s * 64, 13)], 5, 12.8)
        br = q if br is None else br + q
    br += box(178, 202, -44, 44, bot - 36, bot - 27)
    br += box(178, 202, 32, 44, bot - 36, bot) + box(178, 202, -44, -32, bot - 36, bot)
    br -= ycyl(-60, 60, 13, 190, bot)
    br -= zcyl(-10, 20, 8.6, 135, 64) + zcyl(-10, 20, 8.6, 245, -64)
    p["193:8"] = br
    def pin(z, h):
        return [Pos(190, -h - 3.6, z) * to_y(bolt(25.4, 2 * h + 30, 38, 15, 1.8, 2 * h)), Pos(190, -h - 3.4, z) * to_y(washer(25.4, 3.2, 44)), Pos(190, h + .2, z) * to_y(nut(25.4, 20, 38))]
    p["193:1a"], p["193:2a"], p["193:3a"] = pin(bot, 44)
    p["193:1b"], p["193:2b"], p["193:3b"] = pin(top, 44)
    B2 = [(135, 64, 0), (245, -64, 0)]
    p["193:7"] = at(Pos(0, 0, -3) * to_z(bolt(15.9, 38, 23.8, 10, 2.3)), *B2)
    p["193:6"] = at(Pos(0, 0, -2.9) * to_z(lockwasher(15.9, 3.6)), *B2)
    p["193:5"] = at(Pos(0, 0, .9) * to_z(washer(15.9, 2.6, 29)), *B2)
    return p


Z = lambda step, v: [step, 0, 0, v]
DN = -250
SPEC = dict(
    title="Front suspension", short="Front suspension", manual="tm-9-2320-280-24p-1", figure="144",
    fits="M998 series, basic and A1 trucks. Left front corner shown, without the frame, hub or half shaft.",
    lede="Two control arms swing up and down on the frame, with a ball joint at the end of each to hold the geared hub. A coil spring carries the weight and a shock absorber inside it settles the motion.",
    order="TM 9-2320-280-20-2, paragraphs 6-26 through 6-31",
    danger="The coil spring is under heavy load on the truck. The manual requires the lower control arm to be supported before you take anything apart. Work from the full procedure, not this page.",
    steps=["Assembled. Drag the slider to take it apart.",
           "With the lower arm supported, remove the two capscrews at the shock bracket.",
           "Remove the upper locknut, washer and pin. Take the shock and its bracket out through the lower arm.",
           "Take the locknut, pin, washer and bracket off the shock.",
           "Remove the cotter pins and slotted nuts at the ball joints.",
           "Remove the four locknuts, washers and capscrews at the lower ball joint.",
           "Lower the arm and take out the coil spring.",
           "Remove the four locknuts, washers and capscrews at the upper ball joint, then the joint and its retainer.",
           "Remove the pivot locknuts, washers and capscrews. Both arms come off the frame brackets."],
    items={
        "1": dict(name="Pivot capscrews", torque="260 lb-ft at the locknuts", note="Three of the four pivots on each side. The fourth uses item 22."),
        "2": dict(name="Pivot washers"), "3": dict(name="Pivot locknuts", torque="260 lb-ft"),
        "4": dict(name="Upper ball joint locknuts", pn="MS51943-36", torque="37 lb-ft (para. 6-26) or 21 lb-ft (para. 6-28)", note="The manual prints two different torques. The parts list gives basic and A1 trucks a 5/16 nut, MS51943-33, but the only screw it prints is 3/8-24. The 3/8 nut that fits it is shown."),
        "5": dict(name="Upper ball joint washers", pn="2436163", note="Shown in 3/8 to match the screw. The list gives 5/16, 2436162, for basic and A1 trucks."),
        "6": dict(name="Upper control arm, left", pn="5584769"), "7": dict(name="Upper arm bushings", note="Rubber lets the arm swing without metal touching metal."),
        "8": dict(name="Upper ball joint", pn="C-205-TEZ-35", note="Bolts on top of the upper arm."), "9": dict(name="Grease fitting, upper"),
        "10": dict(name="Slotted nut, upper", torque="73 lb-ft (para. 6-26) or 65 lb-ft (para. 6-11)", note="The manual prints two different torques. Never back it off to fit the cotter pin."),
        "11": dict(name="Ball joint retainer"), "12": dict(name="Upper ball joint capscrews"),
        "13": dict(name="Cotter pins", note="Always replaced."),
        "14": dict(name="Lower ball joint locknuts", pn="MS51943-35", torque="35 lb-ft"), "15": dict(name="Lower ball joint washers", pn="2436163"),
        "16": dict(name="Lower ball joint capscrews", pn="B1821BH038C138N"),
        "17": dict(name="Lower ball joint", pn="6006645", note="Basic trucks are listed with 12338328. Bolts under the lower arm."), "18": dict(name="Slotted nut, lower", torque="73 lb-ft"), "19": dict(name="Grease fitting, lower"),
        "20": dict(name="Lower control arm, left", pn="5579474", note="Carries the spring, so it takes the truck's weight."), "21": dict(name="Lower arm bushings"),
        "22": dict(name="Lower pivot capscrew, long", note="One per side."),
        "192:1": dict(name="Coil spring, front", pn="12338316-1", note="Its end has to sit in the pocket of the lower arm."),
        "193:1": dict(name="Shock pins"), "193:2": dict(name="Shock pin washers"), "193:3": dict(name="Shock pin locknuts", torque="300 lb-ft"),
        "193:4": dict(name="Shock absorber, front", pn="70113", note="Marked FRONT."), "193:5": dict(name="Bracket washers"), "193:6": dict(name="Bracket lockwashers"),
        "193:7": dict(name="Bracket capscrews", torque="178 lb-ft"), "193:8": dict(name="Lower shock bracket"),
    },
    moves={},
    colors={"6": "olive", "20": "olive", "192/1": "amber", "193/4": "hot", "193/8": "slate", "8": "steel", "17": "steel", "7": "rubber", "21": "rubber", "11": "slate"},
    how=[["Two arms keep the wheel upright", "The upper and lower arms move together, so the wheel goes up and down without tipping much."],
         ["Ball joints let it steer", "The hub turns on the two ball joints while the arms swing."],
         ["The spring holds the truck up", "It sits between the frame and the lower arm."],
         ["The shock stops the bounce", "It runs through the middle of the spring and resists fast movement in both directions."]],
    basis=["Screw sizes are printed. The arms, spring and shock are estimated from plates 144, 192 and 193. The spring's wire size and number of turns have not been checked.",
           "The frame brackets and the spring seat are left out."],
    cut=("y", 1, 0), view=[.5, -1, .4],
)
M = SPEC["moves"]
for k in ("193:7", "193:6", "193:5"):
    M[k] = Z(1, {"193:7": -310, "193:6": -285, "193:5": -270}[k])
for k in ("193:4", "193:8", "193:1a", "193:2a", "193:3a"):
    M[k] = [Z(2, -420)]
M["193:1b"], M["193:2b"], M["193:3b"] = [2, 0, -150, 0], [2, 0, -75, 0], [2, 0, 95, 0]
M["193:8"] += [Z(3, -110)]
M["193:1a"] += [[3, 0, -130, 0]]; M["193:2a"] += [[3, 0, -65, 0]]; M["193:3a"] += [[3, 0, 80, 0]]
LOW = Z(6, -120)            # lower arm swung down
for k in ("20", "21a", "21b", "22", "1Lb", "2La", "2Lb", "3La", "3Lb"):
    M[k] = [LOW]
M["192:1"] = [[6, 0, 0, 10]]
M["13b"], M["18"], M["13a"], M["10"] = [4, 0, -95, 0], Z(4, -55), [4, 0, -95, 0], Z(4, -48)
M["16"], M["15"], M["14"], M["17"], M["19"] = [Z(5, -75), [5, 110, 0, 0]], [Z(5, 24), LOW], [Z(5, 48), LOW], [[5, 110, 0, -20]], [[5, 70, 0, 22]]
M["13b"] = [[4, 0, -95, 0], [5, 110, 0, -20]]; M["18"] = [Z(4, -55), [5, 110, 0, -20]]
M["15"] = [[5, 110, 0, 55]]; M["14"] = [[5, 110, 0, 80]]
M["4"], M["5"], M["8"], M["9"], M["11"], M["12"] = Z(7, 135), Z(7, 112), Z(7, 70), [7, -45, 0, 105], Z(7, -45), Z(7, -95)
M["10"] = [Z(4, -48), Z(7, -45)]; M["13a"] = [[4, 0, -95, 0], Z(7, -45)]
for t, off in (("L", [LOW]), ("U", [])):
    for i, s in (("a", 1), ("b", -1)):
        b = "22" if (t, i) == ("L", "a") else "1" + t + i
        M[b] = off + [[8, 0, s * 150, 0]]
        M["2" + t + i] = off + [[8, 0, s * 75, 0]]
        M["3" + t + i] = off + [[8, 0, -s * 40, 0]]
        M[("21" if t == "L" else "7") + i] = off + [[8, 0, s * 62, 0]]
for k in ("6",):
    M[k] = [[8, 0, 0, 0]]
