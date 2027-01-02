from cad import *
# X across the truck (+X = driver's left), Y forward, Z up. Centre link along X.
HALF = 300


def ball_end(stud, d=15.9):
    """Ball housing at the origin with its stud pointing +X."""
    s = Sphere(21) + rev([(0, 0), (0, 21), (11, 19), (15, 15), (19, 11), (19, 0)])
    s += rev([(18, 0), (18, 9.6), (stud - 22, 7.9), (stud - 22, 0)]) + Pos(stud - 23, 0, 0) * threaded(0, 23, 7.9, 1.4)
    return s - Pos(stud - 5, 0, 0) * Cylinder(2, 30)


def tie(s):
    """One tie rod, s = +1 left or -1 right. Returns pieces already in place."""
    a = Vector(s * (HALF + 62), 0, 0)                      # inner ball, stud points back at the centre link
    b = Vector(s * (HALF + 62 + 300), -36, 22)             # outer ball, stud points at the hub
    d = (b - a).normalized()
    pl = Plane(origin=a, x_dir=Vector(0, 0, 1).cross(d), z_dir=d)
    along = lambda q, t=0: pl * (Pos(0, 0, t) * to_z(q))    # a shape drawn along +X, moved t along the rod
    L = (b - a).length
    o = {}
    inner = Pos(*a) * (flip(ball_end(62)) if s > 0 else ball_end(62)) + along(rev([(14, 0), (14, 12.5), (34, 9.6), (34, 0)])) + along(threaded(33, 108, 9.5, 1.6))
    outer = Pos(*b) * to_y(ball_end(62)) + pl * (Pos(0, 0, L) * to_nz(rev([(14, 0), (14, 12.5), (34, 9.6), (34, 0)]))) + pl * (Pos(0, 0, L) * to_nz(threaded(33, 108, 9.5, 1.6)))
    o["inner"], o["outer"] = inner, outer
    tube = ring(44, L - 44, 9.9, 15.5)
    for t in (44, L - 44 - 40):
        tube -= box(t - 1 if t < 100 else t, t + 40 if t < 100 else t + 41, -1.6, 1.6, 0, 30)
    o["tube"] = along(tube)
    cl, nu, sc = [], [], []
    for t in (52, L - 52 - 18):
        k = ring(t, t + 18, 15.7, 19.5) + box(t, t + 18, -7.5, 7.5, 16, 38) - box(t - 1, t + 19, -2, 2, 14, 40)
        k -= cyl(t, t + 18, 15.7)
        k -= Pos(t + 9, 0, 29) * Rot(90, 0, 0) * Cylinder(5.7, 30)
        cl.append(along(k))
        sc.append(along(Pos(t + 9, -7.6, 29) * to_y(bolt(11.1, 40, 15.9, 7, 1.8))))
        nu.append(along(Pos(t + 9, 7.6, 29) * to_y(nut(11.1, 9.5, 15.9))))
    o["clamps"], o["screws"], o["nuts"] = group(cl), group(sc), group(nu)
    gi = Pos(*a) * Pos(0, 0, 20.6) * to_z(fitting())
    go = Pos(*b) * Pos(0, 0, 20.6) * to_z(fitting())
    o["fi"], o["fo"] = gi, go
    o["inner"] -= Pos(*a) * zcyl(14, 30, 3.3)
    o["outer"] -= Pos(*b) * zcyl(14, 30, 3.3)
    o["ni"] = Pos(s * (HALF + 62 - 40.5), 0, 0) * (flip(nut(15.9, 14, 23.8, 6)) if s > 0 else nut(15.9, 14, 23.8, 6))
    o["wo"] = Pos(*b) * Pos(0, 36.5, 0) * to_y(washer(15.9, 2.6))
    o["no"] = Pos(*b) * Pos(0, 39.3, 0) * to_y(nut(15.9, 14, 23.8, 6))
    c = Pos(-20, 0, 0) * cotter(3.2, 38)
    o["ci"] = Pos(s * (HALF + 5), 0, 0) * to_z(c)
    o["co"] = Pos(*b) * Pos(0, 57, 0) * to_z(c)
    return o


def build():
    p = {}
    # ---- centre link: a cranked bar with four tapered eyes
    path = [(-HALF - 32, 26, 0), (-HALF + 20, 31, 0), (-HALF + 100, 22, 0), (HALF - 100, 22, 0), (HALF - 20, 31, 0), (HALF + 32, 26, 0)]
    c = None
    for a, b in zip(path, path[1:]):
        q = rod(a, b, 12.5) + Pos(*b) * Sphere(12.5)
        c = q if c is None else c + q
    AX = 165                                     # pitman and idler arm joints, either side of centre
    for s in (1, -1):
        c += cyl(s * (HALF + 22), s * (HALF + 42), 19)
        c += zcyl(-16, 16, 20, s * AX, 22)
        c -= cyl(s * (HALF + 15), s * (HALF + 50), 9.8)
        c -= zcyl(-30, 30, 9.8, s * AX, 22)
    p["6"] = c
    # ---- pitman arm (driver's side): splined to the steering gear, stud down into the link
    px, py = AX, 22
    pt = Pos(px, py, 60) * to_nz(ball_end(74)) + Pos(px, py, 60) * zcyl(0, 22, 21)
    pt += link([(px, py, 19), (px - 10, py - 90, 20), (px - 15, py - 140, 27)], 46, 70)
    pt -= slab(spline(28, 15.2, 16.8), 30, 90).moved(Location((px - 15, py - 140, 0)))
    p["7"] = pt - Pos(px, py + 20.6, 62) * Rot(90, 0, 0) * Cylinder(3.3, 14)
    p["8"] = Pos(px, py + 20.8, 62) * to_y(fitting())
    p["9"] = Pos(px, py, -16.3) * to_nz(nut(15.9, 14, 23.8, 6))
    # ---- idler arm (other side): bolts to the frame, pivots on its own post, stud up into the link
    ix, iy = -AX, 22
    idl = Pos(ix, iy, -60) * to_z(ball_end(74)) + Pos(ix, iy, -60) * zcyl(-22, 0, 21)
    idl += link([(ix, iy, 19), (ix + 10, iy - 90, 18), (ix + 15, iy - 140, 26)], -70, -48)
    post = zcyl(-48, 20, 16, ix + 15, iy - 140)
    for z in (-44, -32, -20, -8):
        post += zcyl(z, z + 9, 24, ix + 15, iy - 140)
    idl += post
    idl += prism([(iy - 152, 12), (iy - 128, 12), (iy - 142, 60), (iy - 142, 150), (iy - 156, 150), (iy - 156, 60)], ix - 5, ix + 35)
    for z in (88, 128):
        idl -= ycyl(iy - 180, iy - 120, 5.8, ix + 15, z)
    p["2"] = idl - Pos(ix, iy + 20.6, -62) * Rot(90, 0, 0) * Cylinder(3.3, 14) - zcyl(-80, -60, 3.3, ix + 15, iy - 140)
    p["4"] = Pos(ix, iy + 20.8, -62) * to_y(fitting())
    p["5"] = Pos(ix + 15, iy - 140, -70.2) * to_nz(fitting())
    p["3"] = Pos(ix, iy, 16.3) * to_z(nut(15.9, 14, 23.8, 6))
    fr = lambda q: at(q, (ix + 15, 0, 88), (ix + 15, 0, 128))
    # the frame rail between the capscrew head and the idler bracket is left out
    p["21"] = fr(Pos(0, iy - 244, 0) * to_y(bolt(11.1, 120.6, 15.9, 7, 1.8, 84)))
    p["22"] = fr(group([Pos(0, iy - 243.8, 0) * to_y(washer(11.1)), Pos(0, iy - 141.8, 0) * to_y(washer(11.1))]))
    p["23"] = fr(Pos(0, iy - 139.8, 0) * to_y(nut(11.1, 9.5, 15.9)))
    cp = Pos(-20, 0, 0) * cotter(3.2, 38)
    p["1p"] = Pos(px, py, -29) * to_y(cp)
    p["1i"] = Pos(ix, iy, 29) * to_y(cp)
    # ---- tie rods
    for s, t in ((1, "l"), (-1, "r")):
        o = tie(s)
        p["11" + t], p["17" + t], p["10" + t] = o["inner"], o["outer"], o["tube"]
        p["16" + t], p["15" + t], p["14" + t] = o["clamps"], o["screws"], o["nuts"]
        p["12" + t], p["18" + t] = o["fi"], o["fo"]
        p["13" + t], p["19" + t], p["20" + t] = o["ni"], o["no"], o["wo"]
        p["1" + t + "1"], p["1" + t + "2"] = o["ci"], o["co"]
    return p


SPEC = dict(
    title="Steering linkage", short="Steering linkage", manual="tm-9-2320-280-24p-1", figure="170",
    fits="M998 series, basic and A1 trucks. Seen without the frame, steering gear or hubs.",
    lede="The rods and arms between the steering gear and the front wheels. The steering gear swings one arm, and a center link carries that motion to both tie rods.",
    order="TM 9-2320-280-20-2, paragraphs 8-14 through 8-18",
    steps=["Assembled. Drag the slider to take it apart.",
           "Remove the cotter pins. They are never reused.",
           "Remove the slotted nut and washer where each tie rod meets the geared hub.",
           "Remove the slotted nut where each tie rod meets the center link, and pull the tie rods off.",
           "Remove the slotted nuts at the pitman arm and idler arm. Pull the center link free.",
           "Remove the two nuts, washers and capscrews that hold the idler arm to the frame.",
           "Loosen the clamps and unscrew the tie rod ends from the adjusting sleeves. Count the exposed threads first."],
    items={
        "1": dict(name="Cotter pins", note="Never loosen a slotted nut to line up its cotter pin."),
        "2": dict(name="Idler arm", pn="L-20-MA-133-A-11", note="Bolts to the frame and holds up the far end of the center link."),
        "3": dict(name="Slotted nut, idler arm", torque="80 lb-ft"), "4": dict(name="Grease fitting, idler ball joint"), "5": dict(name="Grease fitting, idler pivot", pn="9417901"),
        "6": dict(name="Center link", pn="12338622", note="The parts list calls it a drag link."),
        "7": dict(name="Pitman arm", pn="L-20-MA-132-A-11", torque="185 lb-ft at the steering gear nut", note="Splined to the steering gear shaft. The gear swings it side to side."),
        "8": dict(name="Grease fitting, pitman arm"), "9": dict(name="Slotted nut, pitman arm", torque="80 lb-ft"),
        "10": dict(name="Tie rods", pn="L-18-VT-5276-B-11", note="The complete rods, items 11 through 19. The adjusting sleeve is shown under this number."),
        "11": dict(name="Tie rod ends, inner", note="The list prints this end as R.H. and item 17 as L.H."), "12": dict(name="Grease fittings, inner"),
        "13": dict(name="Slotted nuts, inner", torque="70 lb-ft"), "14": dict(name="Clamp nuts"), "15": dict(name="Clamp capscrews"),
        "16": dict(name="Clamps", note="Squeeze the slotted sleeve onto the threads."),
        "17": dict(name="Tie rod ends, outer"), "18": dict(name="Grease fittings, outer"), "19": dict(name="Slotted nuts, outer", torque="70 lb-ft"),
        "20": dict(name="Tie rod washers", note="Under the nuts at the geared hubs."),
        "21": dict(name="Idler arm capscrews"), "22": dict(name="Idler arm washers"), "23": dict(name="Idler arm nuts", torque="60 lb-ft"),
    },
    moves={},
    colors={"6": "olive", "7": "hot", "2": "amber", "10": "slate", "1": "brass"},
    how=[["The steering gear swings one arm", "Turning the wheel rotates the gear's shaft, which swings the pitman arm left or right."],
         ["The center link follows", "The pitman arm pushes one end. The idler arm holds the other end level."],
         ["Tie rods reach the hubs", "Each one pushes or pulls the steering arm on its geared hub."],
         ["Turning a sleeve sets toe-in", "The two ends screw in with opposite threads, so turning the sleeve makes the rod longer or shorter."]],
    basis=["Screw sizes are printed. The shapes and lengths are estimated from the plate.", "The plate draws one tie rod. Both are shown here."],
    cut=None, view=[.4, 1, .7],
)
M = SPEC["moves"]
for t, s in (("l", 1), ("r", -1)):
    OFF = [3, s * 75, 0, 0]
    M["1" + t + "1"], M["1" + t + "2"] = [1, 0, 0, 62], [1, 0, 0, 62]
    OUT = [6, s * 130, -16, 9]
    M["19" + t], M["20" + t] = [[2, 0, 78, 0], OFF, OUT], [[2, 0, 42, 0], OFF, OUT]
    M["1" + t + "2"] = [[1, 0, 0, 62], [2, 0, 78, 0], OFF, OUT]
    M["13" + t] = [3, -s * 8, 0, 48]
    M["11" + t] = [OFF, [6, 0, 0, 0]]
    M["12" + t] = [OFF, [6, 0, 0, 28]]
    for k, v in (("10", 65), ("16", 65), ("17", 130)):
        M[k + t] = [OFF, [6, s * v, -v * .12, v * .07]]
    M["16" + t] += [[6, 0, 0, 48]]
    M["15" + t] = [OFF, [6, s * 65, 46, 52]]
    M["14" + t] = [OFF, [6, s * 65, -40, 52]]
    M["18" + t] = [OFF, [6, s * 130, -16, 36]]
M["1p"], M["1i"] = [1, 0, 70, 0], [1, 0, 70, 0]
M["9"], M["3"] = [4, 0, 0, -70], [4, 0, 0, 70]
M["7"] = [4, 0, 0, 85]
M["8"] = [[4, 0, 0, 85], [5, 0, 26, 0]]
M["2"] = [4, 0, 0, -85]
M["4"], M["5"] = [[4, 0, 0, -85], [5, 0, 26, 0]], [[4, 0, 0, -85], [5, 0, 0, -26]]
M["21"], M["22"], M["23"] = [[4, 0, 0, -85], [5, 0, -75, 0]], [[4, 0, 0, -85], [5, 0, -36, 0]], [[4, 0, 0, -85], [5, 0, 40, 0]]
