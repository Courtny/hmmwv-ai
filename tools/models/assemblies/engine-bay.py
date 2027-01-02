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


def _unit(a, b):
    d = [b[i] - a[i] for i in range(3)]
    n = math.sqrt(sum(v * v for v in d)) or 1
    return [v / n for v in d]


def H(points, r, ends=(1, 1), band=3.5):
    """A hose with a clamp band near each end."""
    s = hose(points, r)
    for on, a, b in ((ends[0], points[0], points[1]), (ends[1], points[-1], points[-2])):
        if on:
            u = _unit(a, b)
            s += rod([a[i] + u[i] * 8 for i in range(3)], [a[i] + u[i] * 22 for i in range(3)], r + band)
    return s


def ribbed(points, r, pitch=22, rib=5):
    """A corrugated air tube: ribs along every straight run."""
    s = hose(points, r)
    for a, b in zip(points, points[1:]):
        L = math.dist(a, b)
        u = _unit(a, b)
        for k in range(int(L // pitch)):
            t = pitch * (k + .5)
            s += rod([a[i] + u[i] * t for i in range(3)], [a[i] + u[i] * (t + 8) for i in range(3)], r + rib)
    return s


def loop(circles, x0, x1, t=7):
    """A belt around pulleys given as (y, z, r), lying between x0 and x1."""
    def plate(extra):
        c = [(y, z, r + extra) for y, z, r in circles]
        return link(c + c[:1], x0, x1) + slab([(y, z) for y, z, _ in circles], x0, x1)
    return Rot(0, 0, 90) * (Rot(90, 0, 0) * (plate(1 + t) - plate(1)))


def channel(x0, x1, y0, y1, z0, z1, open_side):
    """A frame rail: a C section, open toward the middle of the truck."""
    t = 10
    cut = box(x0 - 1, x1 + 1, y0 + t, y1 + 1, z0 + t, z1 - t) if open_side > 0 else box(x0 - 1, x1 + 1, y0 - 1, y1 - t, z0 + t, z1 - t)
    return box(x0, x1, y0, y1, z0, z1) - cut


def build():
    p = {}
    # ---- engine and transmission: plain outside shapes, with the crankshaft pulley on the front
    p["1:2"] = prism([(-150, -110), (150, -110), (190, 60), (330, 330), (230, 420), (60, 300), (-60, 300), (-230, 420), (-330, 330), (-190, 60)], 0, 720) + cyl(-100, 0, 95)
    p["4:22"] = box(40, 700, -140, 140, -260, -111)
    p["104:1"] = rev([(722, 0), (722, 230), (800, 230), (880, 150), (1150, 140), (1150, 0)])
    p["2:7"] = group([box(340, 420, s * 215, s * 300, -95, -35) for s in (1, -1)])
    # ---- air and exhaust
    p["8:7"] = prism([(-60, 302), (60, 302), (190, 401), (190, 440), (-190, 440), (-190, 401)], 260, 600)
    p["8:10"] = box(140, 680, 300, 345, 160, 230)
    p["8:11"] = box(140, 680, -345, -300, 160, 230)
    AY, AZ = 480, 500                                  # air cleaner: a drum lying fore and aft on the right, just behind the radiator
    can = cyl(60, 380, 140, AY, AZ)
    p["12:23"] = can + cyl(46, 60, 147, AY, AZ) + cyl(30, 46, 60, AY, AZ) + ring(135, 155, 140, 145, AY, AZ) + ring(290, 310, 140, 145, AY, AZ) \
        + zcyl(AZ - 175, AZ - 139, 24, 100, AY)
    p["12:8"] = H([(380, AY, AZ), (440, 420, 520), (470, 330, 545)], 55, ends=(1, 1), band=5) - p["12:23"]
    p["12:10"] = hose([(470, 330, 545), (485, 240, 550), (520, 120, 550), (530, 0, 530), (530, 0, 441)], 52) - box(300, 620, -100, 100, 300, 440.5) - p["12:8"]
    p["12:6"] = ribbed([(612, 600, 762), (612, 600, 650), (480, 590, 610), (330, 560, 612)], 36) - p["12:23"]
    p["12:3"] = Pos(612, 600, 762) * to_z(rev([(0, 0), (0, 52), (18, 85), (40, 85), (62, 40), (62, 0)]))
    p["7:3"] = zcyl(441, 500, 45, 380, 110)
    # ---- fuel
    p["10:2"] = box(112, 250, -55, 55, 305, 400) + cyl(112, 250, 50, 0, 400)
    p["9:1"] = box(20, 90, 195, 262, -60, 40)
    FX, FY = 610, -150                                 # fuel filter, on the cowl at the left rear
    p["19:1"] = zcyl(470, 585, 42, FX, FY) + zcyl(585, 600, 47, FX, FY) + box(FX - 45, FX + 45, FY - 45, FY + 45, 600, 632) + zcyl(632, 650, 9, FX, FY - 25)
    p["19:10"] = zcyl(448, 470, 10, FX, FY) + box(FX - 4, FX + 4, FY - 18, FY + 18, 452, 458)
    p["19:12"] = hose([(FX, FY, 447), (FX, FY, 440), (FX, -360, 440), (FX, -390, 330), (FX, -390, -100)], 7) - p["19:10"]
    p["10:10"] = hose([(FX - 54, FY, 616), (470, -160, 600), (300, -120, 500), (232, -42, 432)], 8) - p["10:2"]
    p["21:15"] = hose([(654, -60, 520), (520, -90, 500), (300, -90, 470), (240, 20, 452), (240, 20, 440)], 4) - p["10:2"]
    # ---- oil
    p["6:7"] = zcyl(-120, 20, 48, 620, -240) + zcyl(-132, -120, 30, 620, -240)
    p["3:2"] = hose([(230, -200, -100), (230, -362, 110), (230, -362, 300), (230, -310, 550)], 7)
    p["3:4"] = zcyl(551, 566, 16, 230, -310) + Pos(230, -310, 578) * Rot(90, 0, 0) * Torus(13, 4)
    p["4:2"] = zcyl(300, 520, 22, 85, -30)
    p["4:1"] = zcyl(520, 546, 33, 85, -30) + box(70, 100, -62, 2, 546, 552)
    p["103:9"] = hose([(900, 150, 130), (760, 300, 200), (740, 300, 400), (640, 225, 570)], 7) - p["104:1"]
    p["103:8"] = zcyl(572, 586, 16, 640, 225) + Pos(640, 225, 598) * Rot(90, 0, 0) * Torus(13, 4) - p["103:9"]
    # ---- cooling
    core = box(-55, 55, -380, 380, -320, 320)
    tanks = box(-62, 62, -425, -380, -335, 335) + box(-62, 62, 380, 425, -335, 335)
    rad = R(core + tanks + group([box(-59, -55, -376, 376, z, z + 5) for z in range(266, 316, 12)]))
    p["26:1"] = rad
    cool = box(-104, -64, -350, 350, -290, 260)
    p["5:2"] = R(cool + group([box(-109, -104, -340, 340, z, z + 6) for z in range(-282, 252, 20)]) + box(-112, -60, -368, -350, -120, 120))
    p["28:5"] = shroud() - rad
    blade = Pos(-214, 0, 0) * (Rot(0, 0, 28) * box(-4, 4, -46, 46, 78, 250))
    p["32:1"] = Pos(0, 0, FZ) * (cyl(-240, -188, 80) + group([Rot(360 * i / 10, 0, 0) * blade for i in range(10)]))
    p["34:2"] = cyl(-186, -101, 74, 0, FZ) + cyl(-262, -240, 26, 0, FZ)
    p["34:21"] = cyl(-100, -20, 92, 0, FZ)
    p["31:3"] = box(-18, 0, -110, 110, 100, 300) + cyl(-20, -18, 50, 0, FZ)
    p["30:18"] = box(5, 55, -215, 215, 422, 462)
    p["30:3"] = rod((30, -60, 462), (-40, -90, 520), 24) - p["30:18"]
    p["30:14"] = H([(-12, 60, 300), (-12, 75, 370), (20, 90, 421)], 10) - p["31:3"] - p["30:18"]
    p["29:2"] = H([(-40, -90, 520), (-70, -330, 640), W(140, -402, 270), W(62, -402, 250)], 26) - rad - p["30:3"]
    out = W(150, 402, -290)                            # radiator outlet, low on the right
    p["29:7"] = H([W(62, 402, -300), out, (-450, 400, 40)], 26) - rad
    p["29:10"] = hose([(-450, 400, 40), (-120, 380, 20), (-80, 200, 40)], 24) - p["29:7"]
    p["29:9"] = zcyl(-32, -4, 9, -250, 385) + box(-264, -236, 382, 388, -36, -30) - p["29:10"]
    p["29:12"] = H([(-80, 200, 40), (-25, 200, 60), (-25, 135, 130), (-25, 111, 130)], 20, ends=(0, 1)) - p["31:3"] - p["29:10"]
    TX, TZ, TY = 592, 600, 360                         # surge tank: a small drum lying across the truck at the cowl, between the intake cap and the air horn
    tank = ycyl(TY - 70, TY + 70, 58, TX, TZ)
    p["27:3"] = tank + zcyl(TZ + 56, TZ + 76, 24, TX, TY)
    p["27:2"] = zcyl(TZ + 76, TZ + 92, 31, TX, TY) + box(TX - 38, TX + 38, TY - 6, TY + 6, TZ + 92, TZ + 98)
    p["27:9"] = H([(TX, TY, TZ - 57), (560, 400, 300), (0, 400, 120), (-100, 385, 42)], 12, ends=(1, 0)) - p["27:3"] - p["29:10"]
    p["27:5"] = group([hose([(TX - 50, TY - 40, TZ + 28), (500, 260, 700), (-60, 200, 700), W(-62, 402, 300)], 8) - p["27:3"] - rad,
                       hose([(TX - 50, TY + 30, TZ + 28), (500, 330, 725), (150, 200, 725), (40, 150, 461)], 8) - p["27:3"] - p["30:18"]])
    p["27:15"] = hose([(TX + 22, TY, TZ + 66), (TX + 50, TY + 90, TZ + 20), (640, 455, 300), (640, 455, -100)], 6) - p["27:3"]
    # ---- belts (V-belt trucks): two matched sets, one behind the other
    CR, WP, PS, AL = (0, 0, 95), (0, FZ, 92), (-330, 130, 70), (-290, 520, 45)
    p["32:2"] = loop([CR, PS, WP], -56, -28)
    p["35:1"] = loop([CR, PS, AL, WP], -96, -66)
    # ---- electrical: plain outside shapes
    p["35:6"] = cyl(10, 190, 85, -290, 520) + cyl(-98, -62, 45, -290, 520) + cyl(-62, 10, 20, -290, 520)
    p["44:2"] = cyl(500, 715, 55, 245, -40) + cyl(560, 700, 28, 245, 45)
    p["68:5"] = rev([(-400, 0), (-400, 55), (-390, 62), (-372, 62), (-364, 30), (-364, 0)], -200, 150)
    p["68:2"] = box(-364, -331, -215, -185, 135, 165)
    # ---- steering and brakes
    pump = cyl(-20, 110, 60, -330, 130)
    p["174:5"] = pump
    p["176:2"] = box(20, 110, -395, -315, 185, 262) - pump
    p["176:1"] = zcyl(262, 284, 20, 65, -355)
    p["174:11"] = cyl(-100, -22, 70, -330, 130)
    gear = box(-330, -150, -375, -265, -230, -90) + rod((-150, -322, -160), (-122, -325, -146), 16)
    p["171:1"] = gear
    s0, s1 = (-120, -325, -145), (650, -450, 300)
    p["169:17"] = rod(s0, s1, 11) + Pos(*s0) * Sphere(18) + Pos(*s1) * Sphere(18) - gear
    tubes = R(ycyl(-330, 330, 14, -128, -250) + ycyl(-330, 330, 14, -128, -200) + box(-142, -114, 318, 346, -264, -186))
    p["178:13"] = tubes + R(group([box(-150, -110, y - 2, y + 2, -272, -228) for y in range(-300, 301, 40)] + [box(-150, -110, y - 2, y + 2, -222, -178) for y in range(-300, 301, 40)]))
    MY, MZ = -435, 510                                 # master cylinder on the hydro-booster, on the cowl at the left
    res = box(300, 440, MY - 42, MY + 42, MZ + 22, MZ + 66)
    bail = hose([(370, MY - 46, MZ + 30), (370, MY - 46, MZ + 72), (370, MY + 46, MZ + 72), (370, MY + 46, MZ + 30)], 2.5)
    p["163:7"] = cyl(290, 440, 26, MY, MZ) + res + box(300, 440, MY - 38, MY + 38, MZ + 66, MZ + 72) + (bail - res - box(300, 440, MY - 38, MY + 38, MZ + 66, MZ + 72))
    boost = cyl(440, 600, 62, MY, MZ) + cyl(470, 590, 34, MY + 85, MZ - 30)
    p["164:1"] = boost
    valve = cyl(240, 310, 22, -570, 430) + box(255, 295, -592, -548, 452, 470)
    p["177:5"] = valve
    # hoses, in the order the fluid runs (TM 9-2320-280-20-2, paras 8-25 to 8-27 and 3-68)
    p["178:11"] = hose([(108, -350, 150), (180, -440, 260), (250, -440, 330), (470, -440, 420), (470, MY, 452)], 10) - pump - boost - p["176:2"]
    p["177:9"] = hose([(490, -470, 462), (380, -520, 150), (-40, -520, -110), (-40, -400, -125), (-150, -350, -125)], 10) - boost - gear
    p["177:7"] = hose([(520, MY, 570), (350, -400, 620), (150, -400, 600), (70, -400, 320), (65, -385, 259)], 10) - boost - p["176:2"]
    p["178:12"] = hose([(-280, -374, -130), (-300, -450, -100), (-330, -450, 100), W(-128, -450, -250), W(-128, -344, -250)], 9) - gear - tubes
    p["178:7"] = hose([W(-128, -344, -200), W(-128, -540, -200), (-150, -590, 430), (241, -570, 430)], 9) - tubes - valve
    p["177:1"] = hose([(275, -570, 409), (200, -520, 380), (95, -440, 300), (95, -380, 259)], 9) - valve - p["176:2"]
    p["178:26"] = hose([(290, -548, 462), (100, -540, 480), (-60, -530, 480), (-200, -522, 470), (-300, -343, 450)], 8) - valve - p["28:5"]
    p["178:18"] = hose([(-300, -335, 450), (-290, -150, 300), (-263, 0, FZ)], 8) - p["28:5"] - p["34:2"]
    p["327:32"] = box(390, 560, -680, -530, 402, 520) + zcyl(520, 540, 30, 520, -640)
    # ---- oil cooler lines, from the filter adapter forward along the left frame rail
    p["5:10"] = hose([(600, -287, -30), (450, -250, -108), (-380, -250, -108), (-383, -400, -98), (-443, -500, 227), W(-86, -500, 60), W(-86, -369, 60)], 9) - p["5:2"] - p["6:7"]
    p["5:11"] = hose([(640, -287, 0), (640, -287, -135), (450, -250, -135), (-380, -250, -135), (-410, -400, -125), (-470, -500, 200), W(-86, -500, -40), W(-86, -369, -40)], 9) - p["5:2"] - p["6:7"]
    # ---- frame rails, airlift brackets and radiator supports
    p["179:2"] = channel(-800, 900, -475, -385, -300, -150, 1)
    p["179:15"] = channel(-800, 900, 385, 475, -300, -150, -1)
    post = lambda y: box(-140, -90, y - 25, y + 25, -150, 640) + Pos(-115, y, 640) * Rot(0, 90, 0) * Rot(90, 0, 0) * Torus(25, 8)
    p["181:17"] = post(470)
    p["181:4"] = post(-470)
    strap = lambda s: rod(W(0, s * 432, 150), (-115, s * 437, 560), 7)
    p["26:3"] = strap(1) - rad - p["181:17"]
    p["26:3b"] = strap(-1) - rad - p["181:4"]
    # ---- the body around it, for bearings only
    p["ctx:cowl"] = box(655, 665, -700, 700, 380, 760) + box(655, 900, -700, 700, 370, 380) - rod((740, 300, 400), (640, 225, 570), 12)
    p["ctx:body"] = group([box(-720, 655, s * 700 - 5, s * 700 + 5, 250, 640) for s in (1, -1)]) + box(-100, 655, -700, -500, 392, 400) + box(-100, 655, 630, 700, 392, 400) + box(-900, -850, -760, 760, -330, -150)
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
        "12:23": dict(name="Air cleaner", note="A black drum on the right side, just behind the radiator. The filter element is inside.", links=[["Air cleaner and dust unloader", "/manuals/tm-9-2320-280-20-2/3-12-air-cleaner-assembly-and-dust-unloader/"], ["Servicing the filter element", "/manuals/tm-9-2320-280-20-2/3-13-air-cleaner-filter-element-servicing/"]]),
        "12:8": dict(name="Air cleaner hose", pn="12338380"), "12:10": dict(name="Air horn", note="The long tan duct that runs from the back of the air cleaner across to the intake at the rear of the engine. It is marked NO STEP."),
        "12:6": dict(name="Air intake tube", pn="CPR104420-1-28"), "12:3": dict(name="Air intake cap", note="The mushroom cap that pokes through the hood at the right rear, behind the air cleaner."),
        "7:3": dict(name="CDR valve", note="Crankcase depression regulator. It pulls crankcase fumes back into the intake.", links=[["CDR valve and bracket", "/manuals/tm-9-2320-280-20-2/3-9-crankcase-depression-regulator-cdr-valve-and-bracket-maintenance/"]]),
        "10:2": dict(name="Fuel injection pump", pn="DB2829-4879", note="In the valley on top of the engine, under the air horn."),
        "9:1": dict(name="Fuel lift pump", note="Mechanical pump low on the right front of the engine. It feeds the fuel filter.", links=[["Replacing it", "/manuals/tm-9-2320-280-20-2/3-23-fuel-pump-replacement/"]]),
        "19:1": dict(name="Fuel filter and water separator", note="On the cowl at the left rear. Drain the water from it with the drain valve below it.", links=[["Fuel filter maintenance", "/manuals/tm-9-2320-280-20-2/3-32-fuel-filter-maintenance/"], ["Changing the element", "/manuals/tm-9-2320-280-20-2/3-33-fuel-filter-element-maintenance/"]]),
        "6:7": dict(name="Oil filter", links=[["Oil service", "/manuals/tm-9-2320-280-20-2/3-5-engine-oil-service/"]]), "3:2": dict(name="Engine oil dipstick tube"), "3:4": dict(name="Engine oil dipstick", note="On the left side, behind the alternator."),
        "4:2": dict(name="Oil filler neck"), "4:1": dict(name="Oil filler cap", note="At the front of the engine."),
        "103:9": dict(name="Transmission dipstick tube"), "103:8": dict(name="Transmission dipstick", pn="12339167", note="At the right rear, by the cowl."),
        "26:1": dict(name="Radiator", note="Lies back on top of the fan shroud. Air comes down through the hood grille.", links=[["Removing the radiator and shroud", "/manuals/tm-9-2320-280-20-2/3-61-radiator-and-fan-shroud-assembly-maintenance/"]]),
        "5:2": dict(name="Oil cooler", note="Bolted on top of the radiator. It cools both engine oil and transmission fluid.", links=[["Oil cooler maintenance", "/manuals/tm-9-2320-280-20-2/3-8-engine-and-transmission-oil-cooler-assembly-maintenance/"]]),
        "5:10": dict(name="Oil cooler line", note="Runs from the oil filter adapter forward along the left frame rail to the cooler. The list does not say which line is supply and which is return."),
        "5:11": dict(name="Oil cooler line", note="The second of the two engine oil lines. The transmission cooler lines are not drawn."),
        "28:5": dict(name="Fan shroud", pn="5935356", note="A box under the radiator that ends in a ring around the fan. The fan pulls air down through the radiator and blows it back over the engine."),
        "32:1": dict(name="Fan", links=[["Fan drive and fan blade", "/manuals/tm-9-2320-280-20-2/3-78-fan-drive-and-fan-blade-maintenance/"]]), "34:2": dict(name="Fan clutch", note="Hydraulic. Power steering fluid pressure releases it, so with no pressure the fan runs all the time.", links=[["Fan drive and fan blade", "/manuals/tm-9-2320-280-20-2/3-78-fan-drive-and-fan-blade-maintenance/"]]),
        "34:21": dict(name="Fan pulley", pn="12338781"),
        "31:3": dict(name="Water pump", pn="251-591"), "30:18": dict(name="Water crossover", pn="23500012", note="Joins the two cylinder heads at the front. The thermostat sits in it."),
        "30:3": dict(name="Water outlet"), "29:2": dict(name="Upper radiator hose", note="From the water outlet to the radiator."),
        "29:7": dict(name="Lower radiator hose", note="From the radiator to the lower tube."),
        "29:10": dict(name="Lower radiator tube", note="A metal tube bolted to the frame, with the coolant draincock on it."),
        "29:12": dict(name="Water pump inlet hose", note="From the lower tube up to the water pump."),
        "27:9": dict(name="Surge tank hose", note="Feeds coolant from the surge tank into the lower radiator tube."),
        "27:5": dict(name="Surge tank vent hoses", note="One vents the radiator and one vents the water crossover, both back to the surge tank."),
        "27:3": dict(name="Coolant surge tank", note="Check and top up the coolant here, not at the radiator. At the right rear by the cowl, between the intake cap and the air horn.", links=[["Replacing it", "/manuals/tm-9-2320-280-20-2/3-64-surge-tank-replacement/"], ["Draining and filling", "/manuals/tm-9-2320-280-20-2/3-60-cooling-system-servicing/"]]),
        "35:6": dict(name="Alternator, 60 amp", note="High on the left front of the engine. Other trucks carry a 100 or 200 amp unit in the same place.", links=[["60 ampere alternator", "/manuals/tm-9-2320-280-20-2/4-2-60-ampere-alternator-maintenance/"]]),
        "44:2": dict(name="Starter", note="Low on the right side, at the back of the engine.", links=[["Replacing it", "/manuals/tm-9-2320-280-20-2/4-8-starter-replacement/"]]),
        "174:5": dict(name="Power steering pump", note="Low on the left front. One pump feeds the brake booster, the steering gear and the fan clutch.", links=[["Pump, pulley and bracket", "/manuals/tm-9-2320-280-20-2/8-24-power-steering-pump-pulley-and-bracket-maintenance-6-2l/"]]),
        "174:11": dict(name="Power steering pump pulley"),
        "171:1": dict(name="Steering gear", note="Bolted to the left frame rail.", links=[["Steering gear in 3D", "/models/steering-gear/"], ["Steering linkage in 3D", "/models/steering-linkage/"]]),
        "178:13": dict(name="Power steering cooler", note="A loop of finned tube bolted across the oil cooler. Bent fins cool less, which can damage the pump or gear.", links=[["Replacing it", "/manuals/tm-9-2320-280-20-2/8-28-power-steering-cooler-replacement/"]]),
        "177:5": dict(name="Fan clutch control valve", note="A solenoid valve in the return line, on the left side behind the alternator. It sends or cuts the fluid pressure that releases the fan clutch.", links=[["Control valve maintenance", "/manuals/tm-9-2320-280-20-2/8-26-power-steering-system-hydraulic-control-valve-maintenance/"]]),
        "178:11": dict(name="Pressure hose, pump to hydro-booster"),
        "177:9": dict(name="Pressure hose, hydro-booster to steering gear", note="Has an O-ring at each end."),
        "177:7": dict(name="Return hose, hydro-booster to pump", note="Clamped to the alternator bracket on the way."),
        "178:12": dict(name="Cooler hose, steering gear to cooler", note="The list does not say which of the two cooler hoses is which. The shorter one is drawn here."),
        "178:7": dict(name="Cooler hose, cooler to control valve", pn="12338330-7"),
        "177:1": dict(name="Return hose, control valve to pump"),
        "178:26": dict(name="Fan clutch hose, control valve to shroud", note="Ends at a fitting in the wall of the fan shroud."),
        "178:18": dict(name="Fan drive hose", pn="12338591", note="Inside the shroud, from the wall fitting to a quick-disconnect on the front of the fan clutch."),
        "163:7": dict(name="Brake master cylinder", note="On the left side of the cowl. Check the brake fluid here.", links=[["Master cylinder maintenance", "/manuals/tm-9-2320-280-20-2/7-13-master-cylinder-maintenance/"]]),
        "164:1": dict(name="Hydro-booster", pn="5939396", note="Brake booster run by power steering fluid instead of engine vacuum.",
                      links=[["Service brake in 3D", "/models/service-brake/"]]),
        "327:32": dict(name="Windshield washer reservoir", note="The white jug on the left side, marked NO STEP."),
        "32:2": dict(name="Drivebelts, water pump and power steering", pn="43-5791", note="A matched set. It runs around the crankshaft, water pump and power steering pump pulleys. Replace the set together, never one belt.",
                     links=[["Replacing these belts", "/manuals/tm-9-2320-280-20-2/3-80-power-steering-drivebelt-set-replacement/"], ["Adjusting the belts", "/manuals/tm-9-2320-280-20-2/3-82-drivebelts-adjustment/"]]),
        "35:1": dict(name="Drivebelts, alternator", pn="12339359-12", note="The second matched set, in front of the first. It also runs around the alternator pulley.",
                     links=[["Replacing these belts", "/manuals/tm-9-2320-280-20-2/3-81-alternator-drivebelt-set-replacement/"]]),
        "30:14": dict(name="Thermostat bypass hose", pn="23500084", note="A short hose from the water crossover down to the water pump.", links=[["Replacing it", "/manuals/tm-9-2320-280-20-2/3-67-thermostat-bypass-hose-replacement/"]]),
        "29:9": dict(name="Coolant draincock", note="On the lower radiator tube. Open it to drain the cooling system.", links=[["Draining and filling", "/manuals/tm-9-2320-280-20-2/3-60-cooling-system-servicing/"]]),
        "27:2": dict(name="Surge tank cap", note="A 15 psi pressure cap. Never open it hot."),
        "27:15": dict(name="Surge tank overflow hose", links=[["Replacing it", "/manuals/tm-9-2320-280-20-2/3-74-surge-tank-overflow-hose-replacement/"]]),
        "19:10": dict(name="Fuel filter drain valve", note="Open it to let water out of the bottom of the filter.", links=[["Drain hose and valve", "/manuals/tm-9-2320-280-20-2/3-34-fuel-filter-drain-hose-and-valve/"]]),
        "19:12": dict(name="Fuel filter drain hose", note="The parts list names it only as a 26 inch hose. It is drawn here as the drain hose, which runs down from the drain valve."),
        "10:10": dict(name="Fuel hose to the injection pump", note="The parts list names it only as a 22 inch hose in the injection pump and fuel filter lines. Its path is estimated."),
        "21:15": dict(name="Accelerator cable", note="From the pedal, through the cowl, to the injection pump lever.", links=[["Accelerator linkage", "/manuals/tm-9-2320-280-20-2/3-42-accelerator-linkage-maintenance/"]]),
        "68:5": dict(name="Horn", note="Faces forward, low at the front and a little to the driver's side of center. The manuals do not say where it mounts. This place comes from owners' descriptions.", links=[["Replacing it", "/manuals/tm-9-2320-280-20-2/4-22-horn-replacement/"]]),
        "68:2": dict(name="Horn bracket"),
        "176:2": dict(name="Power steering reservoir", note="Part of the pump. Check the fluid with the dipstick in its cap."),
        "176:1": dict(name="Power steering dipstick cap"),
        "169:17": dict(name="Intermediate steering shaft", note="Joins the steering column at the cowl to the steering gear, with a universal joint at each end.",
                       links=[["Replacing it", "/manuals/tm-9-2320-280-20-2/8-20-intermediate-steering-shaft-replacement/"]]),
        "181:17": dict(name="Airlift bracket, right", pn="12342362", note="The lifting loop that stands up through the hood. The fan shroud and radiator supports bolt to it."),
        "181:4": dict(name="Airlift bracket, left"),
        "26:3": dict(name="Radiator support, right", pn="12339165-2", links=[["Replacing it", "/manuals/tm-9-2320-280-20-2/3-63-radiator-support-replacement/"]]),
        "26:3b": dict(name="Radiator support, left", pn="12339165-1", links=[["Replacing it", "/manuals/tm-9-2320-280-20-2/3-63-radiator-support-replacement/"]]),
        "179:2": dict(name="Frame rail, left"), "179:15": dict(name="Frame rail, right"),
    },
    layers=[
        dict(label="Checks", note="What you open the hood to check: oil, coolant, transmission fluid, power steering fluid, brake fluid, washer fluid, the fuel filter drain and the belts.",
             keys=["3:4", "3:2", "4:1", "4:2", "27:3", "103:8", "103:9", "163:7", "327:32", "19:1", "12:23", "27:2", "176:1", "176:2", "19:10", "32:2", "35:1"]),
        dict(label="Cooling", note="Coolant leaves the engine at the water outlet, crosses the radiator, and comes back through the lower hose, tube and inlet hose to the water pump. The surge tank is the fill point.",
             keys=["26:1", "28:5", "32:1", "34:2", "34:21", "31:3", "30:18", "30:3", "29:2", "29:7", "29:10", "29:12", "27:3", "27:9", "27:5", "27:2", "27:15", "30:14", "29:9", "26:3", "26:3b", "32:2"]),
        dict(label="Air and exhaust", note="Air comes in at the cap, through the air cleaner and across the air horn to the intake manifold.",
             keys=["12:3", "12:6", "12:23", "12:8", "12:10", "8:7", "7:3", "8:10", "8:11"]),
        dict(label="Fuel", note="The lift pump pulls fuel from the tank and pushes it through the filter to the injection pump. The accelerator cable works the pump lever.", keys=["9:1", "19:1", "10:2", "10:10", "19:10", "19:12", "21:15"]),
        dict(label="Oil", note="Two lines carry engine oil from the filter adapter to the cooler on top of the radiator and back.", keys=["4:22", "6:7", "5:10", "5:11", "5:2", "3:2", "3:4", "4:2", "4:1"]),
        dict(label="Electrical", note="The alternator is belt driven from the crankshaft. The batteries are not here. They sit under the right front seat.", keys=["35:6", "44:2", "35:1", "68:5", "68:2"]),
        dict(label="Steering and brakes", note="One pump does three jobs. Fluid goes from the pump to the hydro-booster, on to the steering gear, through the cooler and the control valve, and back to the pump. The control valve also feeds the fan clutch.",
             keys=["174:5", "178:11", "164:1", "177:9", "171:1", "178:12", "178:13", "178:7", "177:5", "177:1", "177:7", "178:26", "178:18", "34:2", "163:7", "174:11", "176:2", "176:1", "169:17", "32:2"]),
    ],
    tags=["26:1", "12:23", "27:3", "35:6", "163:7", "19:1", "174:5", "171:1", "28:5", "12:3", "164:1", "177:5", "44:2", "1:2", "104:1", "5:2", "327:32", "6:7", "178:13"],
    moves={},
    colors={"1:2": "slate", "104:1": "slate", "4:22": "slate", "2:7": "rubber", "8:7": "steel", "8:10": "dark", "8:11": "dark",
            "12:23": "dark", "12:8": "rubber", "12:10": "brass", "12:6": "olive", "12:3": "olive", "7:3": "steel",
            "10:2": "hot", "9:1": "hot", "19:1": "hot", "6:7": "brass", "3:2": "brass", "3:4": "amber", "4:2": "brass", "4:1": "amber", "103:9": "steel", "103:8": "amber",
            "26:1": "dark", "5:2": "brass", "28:5": "dark", "32:1": "amber", "34:2": "steel", "34:21": "steel", "31:3": "steel", "30:18": "steel", "30:3": "steel",
            "29:2": "rubber", "29:10": "steel", "29:7": "rubber", "27:3": "olive", "35:6": "dark", "44:2": "dark", "174:5": "hot", "174:11": "steel", "171:1": "olive",
            "178:13": "steel", "177:5": "amber", "178:11": "hot", "177:9": "hot", "177:7": "rubber", "178:12": "rubber", "178:7": "rubber", "177:1": "rubber", "178:26": "amber", "178:18": "amber",
            "29:12": "rubber", "27:9": "rubber", "27:5": "rubber", "5:10": "brass", "5:11": "brass", "163:7": "amber", "164:1": "olive", "327:32": "steel", "179:2": "olive", "179:15": "olive",
            "32:2": "rubber", "35:1": "rubber", "30:14": "rubber", "29:9": "brass", "27:2": "amber", "27:15": "rubber", "19:10": "amber", "19:12": "rubber", "10:10": "hot", "21:15": "steel",
            "68:5": "dark", "68:2": "steel", "176:2": "hot", "176:1": "amber", "169:17": "steel", "181:17": "olive", "181:4": "olive", "26:3": "steel", "26:3b": "steel"},
    how=[["Front is at the radiator", "The radiator leans back over the fan at the front. The cowl and windshield are at the back."],
         ["Right side is air and coolant", "The air cleaner drum is on the passenger side behind the radiator. The intake cap, surge tank and transmission dipstick are behind it at the cowl."],
         ["Left side is steering and brakes", "The alternator, power steering pump and steering gear are at the left front. The master cylinder, hydro-booster and fuel filter are at the left rear, and the washer jug sits outboard of them."],
         ["The engine reaches under the cowl", "Its back cylinders are hard to get at from above."]],
    basis=["Every part is a simple shape that shows where it sits and roughly what to look for. Places come from the replacement drawings in TM 9-2320-280-20-2 and the operator manual, which say what connects to what and which side each part is on, checked against photographs of three M998 engine bays. Sizes and exact positions are estimated.",
           "Which hose joins which two parts is printed, and so is which pulleys each belt set runs around. The path each hose takes between them is estimated. Most fuel lines, the transmission cooler lines, the brake lines, wiring and the hood are not drawn.",
           "The engine, transmission, alternator and starter are plain outside shapes. Their repair manuals have the real drawings."],
    cut=None, view=[-.62, -.6, .7], ghost=[],
)
