from cad import *
# X: rearward. The transmission drives the input gear at -X; the rear propeller shaft leaves at +X.
# Main shaft on z = 0, front output shaft on z = -D. Model 242.
D = 165
RA = 80                                   # half width of the case


def oval(x0, x1, r):
    return cyl(x0, x1, r) + cyl(x0, x1, r, 0, -D) + box(x0, x1, -r + .001, r - .001, -D, 0)


def gear(x0, x1, n, r, bore, phase=0, twist=0):
    g = prism(gear_outline(n, r, .9, 1.15, phase, .15), x0, x1)
    return g - cyl(x0 - 1, x1 + 1, bore)


def sprocket(x0, x1, n, r, bore):
    P = []
    for i in range(n):
        a = 2 * math.pi * i / n
        w = math.pi / n
        for q, k in ((r - 5, -.75), (r + 1.5, -.3), (r + 1.5, .3), (r - 5, .75)):
            P.append((q * math.cos(a + k * w), q * math.sin(a + k * w)))
    return prism(P, x0, x1) - cyl(x0 - 1, x1 + 1, bore)


EDGE = [(0, 92, 0)] + [(s * 78, 44, 0) for s in (1, -1)] + [(s * 90, -40, 0) for s in (1, -1)] + [(s * 90, -D + 30, 0) for s in (1, -1)] + [(s * 64, -D - 64, 0) for s in (1, -1)] + [(0, -D - 90, 0)]


def build():
    p = {}
    F = "129:"
    # ================= front half
    h = cyl(0, 168, 74) + cyl(0, 12, 88) + oval(160, 215, RA)
    h += rev([(112, 0), (112, 46), (150, 54), (165, 66), (165, 0)], 0, -D)
    h += prism([(-40, -60), (40, -60), (30, -D), (-30, -D)], 60, 162)
    h += box(60, 142, -104, -40, -72, 22)
    for y, z, _ in EDGE:
        h += cyl(200, 215, 11, y, z)
    studs = [polar(80, 30 + 60 * i) for i in range(6)]
    h -= cyl(-1, 26, 46) + cyl(24, 160, 66) + oval(166, 220, RA - 7)
    h -= cyl(156, 170, 66)
    h -= cyl(30, 112, 52, 0, -D)
    h -= cyl(100, 170, 33, 0, -D) + cyl(112, 125, 31, 0, -D) + cyl(124, 142, 37.1, 0, -D) + cyl(140, 170, 38, 0, -D)
    h -= box(68, 134, -97, -30, -64, 14) & (box(68, 134, -97, -60, -64, 14) + cyl(60, 140, 66))
    h -= ring(20.4, 22.8, 40, 50)
    h -= ring(137.8, 140.4, 30, 40, 0, -D)
    for y, z in studs:
        h -= cyl(-1, 13, 4.9, y, z)
    for a in (45, 135, 225, 315):
        h -= cyl(-1, 15, 3.9, *polar(57, a))
    for y, z, _ in EDGE:
        h -= cyl(190, 220, 4.9, y, z)
    h -= Pos(101, 0, -24) * ycyl(-120, -90, 8.2)
    h -= zcyl(-90, -50, 6.2, 101, -80)
    h -= cyl(50, 75, 8, -80, -40)
    p[F + "8"] = h
    p[F + "7"] = at(Pos(-14, 0, 0) * (threaded(0, 14, 4.7, 1.5) + cyl(13.9, 26, 4.6)), *[(0, y, z) for y, z in studs])
    r = ring(-5, -.2, 30, 66) + ring(-24, -5, 38, 44) + ring(-24, -21, 31, 44)
    for a in (45, 135, 225, 315):
        r -= cyl(-10, 2, 4.3, *polar(57, a))
    p[F + "4"] = r
    p[F + "1"] = at(Pos(-5, 0, 0) * bolt(7.94, 18, 12.7, 5.3, 1.4), *[(0, *polar(57, a)) for a in (45, 135, 225, 315)])
    lip = lambda x, ri, ro: rev([(x, ro), (x + 10, ro), (x + 10, ro - 2), (x + 3, ro - 2), (x + 3, ri + 3), (x + 8, ri), (x, ri + 1)])
    p[F + "3"] = lip(-20, 28.3, 37.9)
    p[F + "6"] = ball_bearing(2, 20, 28.2, 45.9, 11)
    p[F + "5"] = snapring(20.5, 22.6, 42, 49.8, 12)
    # input gear and low range planetary
    g = prism(gear_outline(30, 34, .9, 1.15, math.pi / 30, .15), 48, 72) + ring(-16, 49, 12, 28) + ring(40, 48.2, 12, 30)
    g -= prism(spline(24, 17.5, 19.5), -20, 46) + cyl(45, 80, 22.2) + prism(spline(30, 23.6, 25.6), 62, 80)
    p[F + "14"] = g
    p[F + "15"] = group([ring(47, 61, 20.6, 22.1)] + [Rot(20 * i, 0, 0) * cyl(48, 60, 1.25, 0, 19.3) for i in range(18)])
    c = ring(40, 49, 30.4, 64) + ring(74.6, 86, 24, 64) + ring(46, 76, 58.5, 64)
    for i in range(6):
        a = 60 * i
        c -= Rot(a, 0, 0) * box(49, 73, -12.5, 12.5, 50, 70)
    for i in range(6):
        c += cyl(40, 86, 4, *polar(45.3, 90 + 60 * i))
    c -= prism(spline(36, 30.5, 33), 80, 90)
    c -= cyl(39, 46.8, 40) + cyl(46, 50, 36.6)
    low = [c]
    for i in range(6):
        y, z = polar(45.3, 90 + 60 * i)
        pin = Pos(0, y, z) * (prism(gear_outline(10, 34 / 3, .9, 1.15, math.radians(-90 + 60 * i), .15), 50, 72) - cyl(40, 80, 4.1))
        low.append(pin)
    p[F + "19"] = group(low)
    th = lambda x, t, ri=30.2, ro=36: ring(x, x + t, ri, ro) 
    p[F + "12a"], p[F + "12b"] = th(44.9, 1.7, 30.5, 39.5) , th(72.3, 1.8, 24.5, 33)
    p[F + "11"] = th(42.6, 2.1, 30.5, 39.5)
    p[F + "10"] = snapring(40.6, 42.4, 31, 39.8, 12)
    # range clutch hub on the main shaft, its washer and ring
    s = ring(88, 112, 30, 38) - ring(100, 106, 34, 40)
    s += prism(spline(36, 29.9, 32.6), 82, 89) - cyl(80, 90, 28.5)
    p[F + "18"] = s
    p[F + "17"] = snapring(92, 94, 18.3, 23)
    p[F + "16"] = ring(94.2, 96.4, 18.4, 26)
    # front output: bearing, seal, yoke
    p[F + "21"] = Pos(0, 0, -D) * ball_bearing(124.5, 137.5, 20.1, 37, 9)
    p[F + "20"] = Pos(0, 0, -D) * snapring(138, 140.2, 34, 39.8, 12)
    p[F + "31"] = Pos(0, 0, -D) * lip(113.5, 24.2, 30.9)
    yk = rev([(86, 0), (86, 30), (96, 28), (102, 24), (123.8, 24), (123.8, 0)])
    for q in (1, -1):
        yk += box(50, 94, q * 22, q * 44, -16, 16)
    yk -= Pos(54, 0, 0) * Rot(90, 0, 0) * Cylinder(13.6, 120)
    yk -= cyl(40, 90, 20) + prism(spline(28, 14.9, 16.6), 80, 130)
    p[F + "34"] = Pos(0, 0, -D) * yk
    p[F + "33"] = Pos(0, 0, -D) * rev([(103, 24.2), (106, 24.2), (106, 34), (111, 41), (109.5, 42), (103, 35)])
    p[F + "35"] = Pos(0, 0, -D) * (ring(88, 89.6, 11.2, 18) )
    p[F + "36"] = Pos(0, 0, -D) * (Pos(74, 0, 0) * (nut(21, 13.5, 30) + ring(11, 13.9, 10.7, 17.5)))
    # shift sector, lever and detent
    sec = Pos(101, 0, -24) * (ycyl(-94, -88, 24) + ycyl(-116, -88, 8) + ycyl(-88, -76, 7))
    for i in range(4):
        x, z = polar(25.5, -124 + 23 * i)
        sec -= Pos(101 + x, 0, -24 + z) * ycyl(-96, -86, 4.2)
    sec -= Pos(101, 0, -24) * (ycyl(-97, -80, 30) & box(-40, 40, -97, -87, 9, 40))
    sec += Pos(101, -115.9, -24) * to_ny(threaded(0, 14, 4.7, 1.5))
    p[F + "9"] = sec
    Y = lambda q, y: Pos(101, y, -24) * to_ny(q)
    p[F + "26"] = Pos(101, -105, -24) * Rot(90, 0, 0) * Torus(9.6, 1.4)
    p[F + "25"] = Y(ring(0, 2, 8.2, 13), -106.6)
    lv = Pos(101, 0, -24) * Rot(90, 0, 0) * (link([(0, 0, 13), (0, 62, 10)], 109, 115.5) - zcyl(100, 120, 8.1, 0, 0) - zcyl(100, 120, 5, 0, 62))
    p[F + "24"] = lv
    p[F + "23"], p[F + "22"] = Y(washer(9.5), -115.9), Y(nut(9.5, 9, 14.3), -117.9)
    Zd = lambda q, z: Pos(101, -80, z) * to_nz(q)
    # the detent plunger rides on the edge of the sector
    p[F + "30"] = Pos(101, -80, 0) * (zcyl(-74, -56, 6) + Pos(0, 0, -56) * Sphere(6))
    p[F + "29"] = Pos(101, -80, -88) * coil_z(3.9, 1.3, 13.6, 5)
    p[F + "28"] = Pos(101, -80, -90.4) * Torus(7.4, 1.3)
    p[F + "27"] = Pos(101, -80, -92) * to_z(hexagon(-6, 0, 16) + ring(-.1, 2.4, 0, 6) - cyl(-.2, -.1, 1))
    p[F + "38"] = ring(169, 175, 6, 14, 0, -D - 57)
    # ================= main shaft line
    R = "130:"
    ms = rev([(50, 0), (50, 18), (90, 18), (92, 17), (94, 17), (94, 18.2), (150, 18.2), (152, 25.4), (222, 25.4), (222, 25.6), (253.5, 25.6), (253.6, 22), (300, 22), (301, 20.5), (303, 20.5), (303, 22), (318.5, 22), (324, 20),
              (328, 18.5), (330, 18.5), (330, 20), (356, 20), (356, 18.5), (358, 18.5), (358, 20), (470, 20), (470, 0)])
    ms -= prism(spline(26, 13.6, 15.6), 380, 480)
    p[R + "18"] = ms
    k = prism(gear_outline(26, 24.4, .8, 1.1, 0, .2), 98, 148) - cyl(90, 150, 18.5)
    p[R + "15"] = k
    sl = prism(gear_outline(36, 36, .9, 1.1, 0, .15), 118, 140) - ring(126, 132, 32, 42)
    sl -= prism(gear_outline(26, 24.4, 1.0, 1.0, 0, -.2), 110, 145)
    p[R + "16"] = sl
    p[R + "17"] = snapring(148.4, 149.8, 18.6, 26)
    # differential: two carriers, two sun gears, three pairs of pinions
    short = [polar(42.5, 90 + 120 * i) for i in range(3)]
    lng = [polar(46, 90 + 120 * i + 34) for i in range(3)]
    posts = [polar(50, 90 + 120 * i - 42) for i in range(3)]
    fc = ring(153, 165, 26, 64) - prism(gear_outline(36, 36, 1.0, 1.0, 0, -.2), 150, 158)
    fc += ring(150.4, 153, 48, 64)
    for y, z in short:
        fc += cyl(160, 206, 5, y, z)
    for y, z in lng:
        fc += cyl(160, 206, 5, y, z)
    for y, z in posts:
        fc += cyl(164, 205.8, 8, y, z)
        fc -= cyl(150, 210, 4.2, y, z)
        fc -= cyl(148, 155, 8, y, z)
    p[R + "3a"] = fc
    rc = ring(206, 217, 30, 64)
    for y, z in short + lng:
        rc -= cyl(205, 220, 5.1, y, z)
    for y, z in posts:
        rc -= cyl(205, 214, 3.6, y, z)
    p[R + "3b"] = rc
    p[R + "2"] = at(Pos(155, 0, 0) * bolt(7.94, 54, 12.7, 5.3, 1.4), *[(0, y, z) for y, z in posts])
    p[R + "9"] = gear(168, 184, 24, 30, 25.7)
    p[R + "10"] = gear(187, 204, 24, 31.5, 25.8)
    pi = lambda x0, x1, r, n, pts, t: at(prism(gear_outline(n, r, .8, 1.05, t, .25), x0, x1) - cyl(x0 - 1, x1 + 1, 7.4), *[(0, y, z) for y, z in pts])
    p[R + "6"] = pi(167.8, 184, 11.2, 9, short, 0)
    p[R + "8"] = pi(186.6, 204, 12.4, 10, lng, 0)
    p[R + "4"] = at(group([ring(165.2, 167, 5.2, 11), ring(184.6, 186, 5.2, 11)]), *[(0, y, z) for y, z in short])
    p[R + "7"] = at(group([ring(184.6, 186, 5.2, 11), ring(204.3, 205.8, 5.2, 11)]), *[(0, y, z) for y, z in lng])
    nb = lambda x0, x1, pts: [at(cyl(x0, x1, 1.05, *polar(6.2, 40 * i)), *[(0, y, z) for y, z in pts]) for i in range(9)]
    p[R + "5"] = group(nb(169, 183, short) + nb(188, 203, lng))
    # chain drive
    p[R + "46a"], p[R + "46b"] = ring(218.5, 220.5, 25.8, 36), ring(251.4, 253.4, 25.8, 36)
    p[R + "45"] = group([Rot(360 * i / 53, 0, 0) * cyl(222, 250, 1.45, 0, 27.3) for i in range(53)])
    sp = sprocket(224, 248, 36, 62, 29)
    sp += ring(220.8, 224.5, 29, 40)
    p[R + "47"] = sp
    lo = sprocket(224, 248, 36, 62, 20.5)
    for i in range(6):
        lo -= cyl(220, 250, 7, *polar(42, 60 * i))
    p[R + "43"] = Pos(0, 0, -D) * lo
    links = []
    pitch = 9.72
    L = 2 * D + 2 * math.pi * 65.5
    m = round(L / pitch)
    for i in range(m):
        t = L * i / m
        if t < D:
            y, z, a = 65.5, -t, -90
        elif t < D + math.pi * 65.5:
            b = (t - D) / 65.5
            y, z, a = 65.5 * math.cos(b), -D - 65.5 * math.sin(b), -90 - math.degrees(b)
        elif t < 2 * D + math.pi * 65.5:
            y, z, a = -65.5, -D + (t - D - math.pi * 65.5), 90
        else:
            b = (t - 2 * D - math.pi * 65.5) / 65.5
            y, z, a = -65.5 * math.cos(b), 65.5 * math.sin(b), 90 - math.degrees(b)
        links.append(Pos(0, y, z) * Rot(a, 0, 0) * box(224 + (i % 2) * 2, 246 + (i % 2) * 2, -4.5, 4.5, -1.6, 4.2))
    p[R + "48"] = group(links)
    p[R + "42"] = snapring(253.8, 255.6, 22.3, 31)
    fo = rev([(73, 0), (73, 10.4), (90, 10.4), (91.6, 14.6), (123.9, 14.6), (123.9, 20), (222, 20), (222, 26), (224, 26), (224, 20), (249, 20), (249, 18), (251, 18), (251, 16), (279, 16), (279, 0)], 0, -D)
    fo += prism(spline(28, 14.6, 16.3), 92, 123).moved(Location((0, 0, -D)))
    p[R + "44"] = fo
    p[R + "41"] = Pos(0, 0, -D) * snapring(249.2, 250.8, 18.3, 26)
    # ================= rear half, retainer, pump, extension
    q = oval(215.2, 282, RA) - oval(210, 274, RA - 7)
    for y, z, _ in EDGE:
        q += cyl(215.2, 226, 11, y, z)
    q += cyl(262, 290, 30, 0, -D) + cyl(274, 288, 68)
    q -= cyl(270, 295, 50) + cyl(260, 281.5, 22.1, 0, -D)
    for y, z, _ in EDGE:
        q -= cyl(210, 230, 5.1, y, z)
    for a in (45, 135, 225, 315):
        q -= cyl(270, 292, 3.9, *polar(59.5, a))
    q -= rod((262, 24, -50), (290, 24, -41), 7.6)
    for z in (-70, -D - 50):
        q -= cyl(270, 290, 9.5, -52, z)
    p[R + "39"] = q
    p[R + "38"] = Pos(0, 0, -D) * group([ring(263, 279, 20, 22)] + [Rot(20 * i, 0, 0) * cyl(264, 278, 1.7, 0, 18) for i in range(18)])
    sc = Pos(226.2, 0, 0) * flip(bolt(9.5, 30, 14.3, 6.3, 1.6))
    p[R + "21a"] = at(sc, *[(0, y, z) for y, z, _ in EDGE])
    p[R + "25"] = at(Pos(282.2, 0, 0) * flip(bolt(19, 9, 24, 7, 1.6)), (0, -52, -70), (0, -52, -D - 50))
    rr = rev([(288.3, 50.2), (288.3, 68), (296, 68), (300, 58), (372, 52), (372, 62), (380, 62), (380, 46), (301, 46), (301, 50.2)])
    for a in (45, 135, 225, 315):
        rr -= cyl(280, 300, 4.3, *polar(59.5, a))
        rr -= cyl(295.9, 330, 7.6, *polar(59.5, a))
    for a in (90, 210, 330):
        rr -= cyl(365, 385, 4.1, *polar(56, a))
    p[R + "20"] = rr
    p[R + "19"] = at(Pos(296, 0, 0) * flip(bolt(7.94, 22, 12.7, 5.3, 1.4)), *[(0, *polar(59.5, a)) for a in (45, 135, 225, 315)])
    pu = ring(282.5, 299.5, 22.4, 48) - ring(286, 296, 30, 42)
    pu += ring(286.2, 295.8, 30.1, 35.5)
    for i in range(3):
        pu += Rot(120 * i, 0, 0) * box(288.5, 296, -7, 7, 46, 49.5)
    p[R + "40"] = pu
    p[R + "35"] = snapring(301.1, 302.9, 20.8, 28)
    p[R + "36"] = ball_bearing(303.2, 318.4, 22.1, 45.9, 11)
    p[R + "34a"], p[R + "34b"] = snapring(328.1, 329.9, 18.7, 25), snapring(356.1, 357.9, 18.7, 25)
    wg = cyl(330.3, 355.7, 29)
    for i in range(8):
        wg -= Rot(45 * i, 0, 0) * rod((326, 30.5, -12), (360, 30.5, 12), 3.2)
    p[R + "33"] = wg - cyl(320, 360, 20.1)
    ex = rev([(380.3, 32), (380.3, 62), (388, 62), (392, 46), (462, 32), (486, 32), (486, 22.6), (452, 22.6), (452, 25.2), (400, 30)])
    for i in range(8):
        ex += Rot(45 * i, 0, 0) * prism([(-2, 33), (2, 33), (2, 43), (-2, 43)], 389, 430)
    ex -= cyl(474, 490, 27) 
    for a in (90, 210, 330):
        ex -= cyl(375, 390, 4.3, *polar(56, a))
        ex -= cyl(387.9, 410, 8, *polar(56, a))
    p[R + "32"] = ex
    p[R + "21b"] = at(Pos(388, 0, 0) * flip(bolt(7.94, 20, 12.7, 5.3, 1.4)), *[(0, *polar(56, a)) for a in (90, 210, 330)])
    p[R + "31"] = ring(454, 472, 20.3, 22.5)
    p[R + "30"] = lip(475, 21, 26.9)
    # oil pickup
    t = [(281, 24, -44), (262, 24, -50), (262, 24, -98)]
    tb = None
    for a, b in zip(t, t[1:]):
        e = rod(a, b, 4.5) + Pos(*b) * Sphere(4.5)
        tb = e if tb is None else tb + e
    inner = None
    for a, b in zip(t, t[1:]):
        e = rod(a, b, 3) + Pos(*b) * Sphere(3)
        inner = e if inner is None else inner + e
    p[R + "12"] = tb - inner - zcyl(-111, -98, 6, 262, 24)
    p[R + "11"] = Pos(279, 24, -44.6) * Rot(0, 90 - 17, 0) * Torus(6, 1.3)
    p[R + "13"] = zcyl(-112, -92, 7.5, 262, 24) - zcyl(-116, -86, 4.6, 262, 24)
    st = box(254, 270, 4, 44, -128, -114) + zcyl(-114.1, -99, 4.4, 262, 24)
    for i in range(5):
        st -= box(250, 275, 9 + 7 * i, 11 + 7 * i, -129, -119)
    p[R + "14"] = st
    return p


def coil_z(r, d, h, turns):
    x = Helix(h / turns, h, r)
    return sweep(Plane(x @ 0, z_dir=x % 0) * Circle(d / 2), path=x)


SPEC = dict(
    title="Transfer case, model 242", short="Transfer case", manual="tm-9-2320-280-24p-1", figure="130",
    fits="New Process model 242 on A1 trucks and M1097. Part numbers are for transfer case 12342643-1. Shown without the shift forks, rail and oil cooler.",
    lede="The gearbox behind the transmission. It splits the engine's power between the front and rear axles, and it has a low range for slow, hard pulling.",
    order="TM 9-2320-280-34, paragraph 18-4",
    steps=["Assembled. Drag the slider to take it apart.",
           "Remove the nut, lockwasher, front output yoke and seal.",
           "Remove the three capscrews and the rear extension with its seal.",
           "Remove the snap rings and the speedometer drive gear. Remove the four capscrews and the rear retainer.",
           "Remove the screws around the case and lift off the rear half.",
           "Take the pickup tube, oil screen and oil pump out of the rear half.",
           "Remove the drive sprocket, chain, driven sprocket and front output shaft.",
           "Remove the shift lever, the detent parts and the sector. Lift out the main shaft.",
           "Slide the mode sleeve, clutch shaft and differential off the main shaft.",
           "Remove the front bearing retainer, then the input gear and low range gears.",
           "Take the screws out of the differential and lift out its pinions and sun gears."],
    items={
        "2": dict(name="Differential case bolts", pn="11797", use="12342643-1", note="The parts list prints three for this case, as shown. The repair manual removes six."),
        "3": dict(name="Differential carrier halves", note="Driven by the main shaft's clutch. The pinions turn on its pins."),
        "4": dict(name="Short pinion washers"), "5": dict(name="Pinion needle bearings", note="54 loose needles, nine per pinion."),
        "6": dict(name="Short pinions"), "7": dict(name="Long pinion washers"), "8": dict(name="Long pinions", note="Drawn beside the short ones to keep the gears readable. On the real part each pair meshes."),
        "9": dict(name="Main shaft sun gear", note="Turns the rear output."), "10": dict(name="Sprocket sun gear", note="Turns the chain sprocket, which drives the front output."),
        "11": dict(name="Oil tube O-ring"), "12": dict(name="Oil pickup tube"), "13": dict(name="Pickup hose"), "14": dict(name="Oil screen"),
        "15": dict(name="Intermediate clutch shaft", pn="21065"), "16": dict(name="Mode sleeve", note="Slides to pick full-time four-wheel drive or to lock the differential."),
        "17": dict(name="Differential retaining ring"), "18": dict(name="Main shaft", pn="17565"),
        "19": dict(name="Rear retainer screws", note="Six are printed. The four that hold the retainer are shown.", pn="11500831", torque="26-34 lb-ft"),
        "20": dict(name="Rear retainer", pn="17584"), "21": dict(name="Case and extension screws", pn="11503428", torque="26-34 lb-ft"),
        "25": dict(name="Drain and fill plugs"), 
        "30": dict(name="Rear output seal", pn="16104"), "31": dict(name="Extension bushing", pn="16081"), "32": dict(name="Rear extension", pn="16223"),
        "33": dict(name="Speedometer drive gear"), "34": dict(name="Speedometer gear snap rings"),
        "35": dict(name="Bearing snap ring", pn="15574"), "36": dict(name="Rear main shaft bearing", pn="15720"),
        "38": dict(name="Front output rear bearing"), "39": dict(name="Rear half case"),
        "40": dict(name="Oil pump", note="Turned by the main shaft, so the case is oiled whenever the truck rolls."),
        "41": dict(name="Driven sprocket snap ring"), "42": dict(name="Drive sprocket snap ring"),
        "43": dict(name="Driven sprocket"), "44": dict(name="Front output shaft"), "45": dict(name="Sprocket needle bearings", note="53 loose needles."),
        "46": dict(name="Sprocket thrust washers"), "47": dict(name="Drive sprocket"), "48": dict(name="Drive chain", note="Carries power down to the front output."),
        "129:1": dict(name="Front retainer screws", torque="12-20 lb-ft"), "129:3": dict(name="Input seal"), "129:4": dict(name="Front bearing retainer"),
        "129:5": dict(name="Input bearing ring"), "129:6": dict(name="Input bearing", pn="17718"), "129:7": dict(name="Mounting studs", note="Bolt the case to the transmission."),
        "129:8": dict(name="Front half case", pn="21063"), "129:9": dict(name="Shift sector", pn="5743744", note="Turned by the lever. It moves the shift forks, which are not shown."),
        "129:10": dict(name="Input gear snap ring"), "129:11": dict(name="Input gear retainer"), "129:12": dict(name="Input gear thrust washers"),
        "129:14": dict(name="Input gear", pn="16538", note="Splined to the transmission output."), "129:15": dict(name="Pilot bearing", note="Holds the front of the main shaft inside the input gear."),
        "129:16": dict(name="Clutch shaft washer"), "129:17": dict(name="Clutch shaft snap ring"), "129:18": dict(name="Range sleeve", pn="5714229", note="Slides to choose high or low range."),
        "129:19": dict(name="Low range gear", pn="17869", note="A planetary gear set. In low lock the output turns once for every 2.73 turns of the input."),
        "129:20": dict(name="Front output bearing ring"), "129:21": dict(name="Front output bearing"), "129:22": dict(name="Shift lever nut", torque="20-25 lb-ft"),
        "129:23": dict(name="Shift lever washer"), "129:24": dict(name="Shift lever"), "129:25": dict(name="O-ring retainer"), "129:26": dict(name="Shift shaft O-ring"),
        "129:27": dict(name="Detent plug", torque="12-18 lb-ft"), "129:28": dict(name="Detent O-ring"), "129:29": dict(name="Detent spring"), "129:30": dict(name="Detent plunger", note="Snaps into the sector's notches to hold each range."),
        "129:31": dict(name="Front output seal", pn="19016"), "129:33": dict(name="Dirt deflector"), "129:34": dict(name="Front output yoke", note="The front propeller shaft bolts here."),
        "129:35": dict(name="Yoke lockwasher", note="Discarded at teardown."), "129:36": dict(name="Yoke nut", torque="90-130 lb-ft"), "129:38": dict(name="Chip magnet"),
    },
    moves={},
    colors={"129/8": "olive", "39": "olive", "20": "olive", "32": "olive", "129/4": "olive", "129/14": "hot", "129/19": "amber", "18": "steel", "47": "amber", "43": "amber", "48": "dark", "44": "steel",
            "3": "slate", "6": "brass", "8": "brass", "9": "hot", "10": "amber", "16": "hot", "129/18": "brass", "33": "brass", "40": "slate", "30": "dark", "129/3": "dark", "129/31": "dark", "129/34": "slate",
            "129/33": "slate", "13": "rubber", "129/28": "dark", "129/26": "dark", "11": "dark", "129/24": "slate"},
    how=[["Power comes in at the front", "The transmission turns the input gear."],
         ["Low range multiplies it", "In low, a planetary gear set turns the output once for every 2.73 turns of the input."],
         ["A differential splits it", "It sends power to both axles and lets the front and rear turn at slightly different speeds. Lock it, and both turn together."],
         ["A chain reaches the front", "The sprocket, chain and front output shaft carry power to the front propeller shaft."]],
    basis=["Screw sizes, ratios and needle counts are printed. Nearly all shapes and sizes are estimated from plates 129 and 130, and gear and sprocket teeth are not true counts.",
           "The shift forks, rail, oil cooler and alignment dowels are left out. The input gear's loose fit in the low range gears is simplified."],
    cut=("y", 1, 0), view=[-.55, -1, .42], ghost=["129/8", "39", "20"],
    allow=[("129:14", "129:19"), ("130:9", "130:6"), ("130:10", "130:8"), ("129:8", "129:26"), ("130:3b", "130:2")],
)
M = SPEC["moves"]
X = lambda step, v: [step, v, 0, 0]
B = "129:"
# front output side
for k, v in (("36", -165), ("35", -135), ("34", -115), ("33", -92), ("31", -62)):
    M[B + k] = X(1, v)
# front of the case
M[B + "1"], M[B + "4"], M[B + "3"], M[B + "5"], M[B + "6"], M[B + "7"] = X(9, -135), X(9, -75), X(9, -100), X(9, -38), X(9, -50), X(9, -14)
# shift gear, toward the viewer
for k, v in (("22", -150), ("23", -132), ("24", -112), ("25", -86), ("26", -72), ("9", -42)):
    M[B + k] = [7, 0, v, 0]
for k, v in (("27", -105), ("28", -82), ("29", -62), ("30", -30)):
    M[B + k] = [7, 0, 0, v]
# everything else leaves through the back, in a row: (pieces, step, front edge, back edge)
row = [([B + "10"], 9, 40.6, 42.4), ([B + "11"], 9, 42.6, 44.7), ([B + "12a"], 9, 44.9, 46.6), ([B + "14"], 9, -16, 72), ([B + "15"], 9, 47, 61), ([B + "12b"], 9, 72.3, 74.1), ([B + "19"], 9, 40, 86),
       ([B + "18"], 8, 82, 112), ([B + "17"], 8, 92, 94), ([B + "16"], 8, 94, 96.4), (["15"], 8, 98, 148), (["16"], 8, 118, 140), (["17"], 8, 148, 150),
       (["2"], 10, 150, 209), (["3a"], 8, 150, 206), (["9"], 10, 168, 184), (["4", "6"], 10, 165, 186), (["5"], 10, 169, 203), (["7", "8"], 10, 184, 206), (["10"], 10, 187, 204), (["3b"], 8, 206, 217),
       ]
# the main shaft and its sprocket get a row of their own, above
top = [(["18"], 7, 50, 470), (["46a"], 6, 218, 221), (["45"], 6, 222, 250), (["46b"], 6, 251, 254), (["47"], 6, 221, 248), (["42"], 6, 254, 256)]
ends = []
for line, lift in ((row, 0), (top, 165)):
    at_x = 240.0
    for keys, step, a, b in line:
        gap = 9 if b - a < 12 else 15
        for k in keys:
            M[k] = [X(step, at_x + gap - a), [8, 0, 0, lift]] if lift else X(step, at_x + gap - a)
        at_x += gap + (b - a)
    ends.append(at_x)
END = max(ends)
# the differential opens last: its pieces first leave with the carrier, then spread
for k in ("2", "9", "4", "6", "5", "7", "8", "10"):
    full = M[k][1]
    M[k] = [X(8, M["3a"][1]), X(10, full - M["3a"][1])]
M["44"], M["43"], M["41"], M["48"] = X(6, 165), X(6, 262), X(6, 285), [X(6, 395), [8, 0, 0, -130]]
S = END + 25 - 215
M["21a"], M["39"] = [X(4, S), [4, 42, 0, 0]], X(4, S)
M["25"] = [X(4, S), X(4, 40)]
M["38"] = [X(4, S), X(5, -60)]
M["12"], M["11"], M["13"], M["14"] = [X(4, S), [5, -75, 0, 0]], [X(4, S), [5, -52, 0, 0]], [X(4, S), [5, -75, 0, -22]], [X(4, S), [5, -75, 0, -48]]
M["40"], M["35"], M["36"] = [X(4, S), X(5, 62)], X(4, S + 72), X(4, S + 82)
M["20"], M["19"] = X(3, S + 118), X(3, S + 155)
M["34a"], M["33"], M["34b"] = X(3, S + 178), X(3, S + 186), X(3, S + 196)
M["32"], M["21b"], M["31"], M["30"] = X(2, S + 192), X(2, S + 228), X(2, S + 232), X(2, S + 258)
SPEC["moves"] = {(k if k.startswith(B) else "130:" + k): v for k, v in M.items()}
