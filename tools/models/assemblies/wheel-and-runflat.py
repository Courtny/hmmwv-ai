from cad import *
# X: axle line, +X outboard. 12-bolt radial wheel. Rim 16.5 in diameter.
R = 16.5 * IN / 2


def build():
    p = {}
    studs = [polar(168, 15 + 30 * i) for i in range(12)]
    lugs = [polar(82.55, 45 * i) for i in range(8)]
    inner = rev([(-130, R + 19), (-122, R + 19), (-118, R), (-64, R - 3), (-54, R - 14), (60, R - 14), (60, 148), (50, 148), (50, R - 21), (-58, R - 21), (-70, R - 10), (-122, R - 8), (-130, R + 8)])
    inner -= ring(44, 47.6, R - 17.2, R - 10)
    for y, z in studs:
        inner -= cyl(40, 70, 6.5, y, z)
    inner -= cyl(40, 70, 16, 0, R - 42)
    p["14"] = inner
    outer = rev([(60.3, 70), (69, 70), (69, R - 24), (76, R - 10), (118, R - 8), (128, R + 8), (130, R + 19), (122, R + 19), (116, R), (72, R - 2), (60.3, R - 14)])
    for y, z in studs:
        outer -= cyl(55, 80, 6.8, y, z)
    for y, z in lugs:
        outer -= cyl(55, 80, 7.6, y, z)
    for i in range(4):
        y, z = polar(122, 45 + 90 * i + 22.5)
        outer -= cyl(55, 80, 17, y, z)
    vy, vz = polar(R - 42, 90)
    outer -= cyl(55, 80, 7.6, vy, vz)
    p["19"] = outer
    p["15"] = at(cyl(47, 50, 10) + cyl(50, 62, 6.3) + Pos(62, 0, 0) * threaded(0, 26, 6.3, 1.4), *[(0, y, z) for y, z in studs])
    p["20"] = at(Pos(69, 0, 0) * nut(12.7, 11, 19), *[(0, y, z) for y, z in studs])
    p["16"] = Pos(45.8, 0, 0) * Rot(0, 90, 0) * Torus(R - 15.3, 1.75)
    p["17"] = rev([(-50, R - 12), (48, R - 12), (54, R + 20), (44, R + 92), (30, R + 104), (-32, R + 104), (-46, R + 92), (-56, R + 20)])
    p["18"] = ring(56, 94, R + .5, R + 14)
    half = [(97, R + 15), (97, R + 1), (115, R + 1), (117.5, R + 21), (134, R + 22), (158, R + 90), (158, R + 150), (146, R + 226), (124, R + 250)]
    inside = [(108, R + 236), (136, R + 200), (144, R + 120), (112, R + 34)]
    t = rev(half + [(-x, r) for x, r in reversed(half)] + [(-x, r) for x, r in reversed(inside)] + inside)
    tread = []
    for i in range(36):
        for x0, x1, a in ((-142, -62, 0), (-52, -4, 5), (4, 52, 0), (62, 142, 5)):
            tread.append(Rot(10 * i + a, 0, 0) * box(x0, x1, -25, 25, R + 244, R + 261))
    for b in tread:
        t += b
    p["168:1"] = t
    p["10"] = at(Pos(69.2, 0, 0) * flip(Pos(-18, 0, 0) * (hexagon(0, 12, 22.2) + rev([(12, 0), (12, 10.5), (18, 8), (18, 0)]) - cyl(-1, 20, 7.3))), *[(0, y, z) for y, z in lugs])
    V = lambda s: Pos(0, vy, vz) * s
    p["25"] = V(Pos(58.3, 0, 0) * Rot(0, 90, 0) * Torus(9, 1.6))
    p["24"] = V(rev([(50, 4.3), (50, 12), (56.5, 12), (56.5, 7.2), (84, 7.2), (84, 4.3)]))
    p["26"] = V(Pos(69.1, 0, 0) * nut(14.6, 8, 20.6))
    p["23"] = V(rev([(72, 2.6), (72, 4.1), (85, 4.1), (85, 8), (91, 8), (91, 4), (112, 3.9), (112, 2.6)]))
    p["22"] = V(cyl(88, 109, 1.1) + cyl(92, 99, 2.4))
    p["21"] = V(rev([(102, 4.1), (102, 5.4), (114, 5.4), (116, 4), (116, 0), (113.5, 0), (113.5, 4.1)]))
    return p


C = lambda step, x: [step, x, 0, 0]
SPEC = dict(
    title="Wheel, tire and runflat", short="Wheel and runflat", manual="tm-9-2320-280-24p-1", figure="167",
    fits="Radial tire on the 12-bolt wheel (3,400 lb), basic and A1 trucks.",
    lede="A two-piece wheel bolted together around a solid rubber runflat insert. The insert lets the truck keep rolling after the tire loses its air.",
    order="TM 9-2320-280-20-2, paragraph 8-5",
    danger="Let all the air out before you touch the wheel locknuts. The manual warns that the halves can separate under pressure and cause serious injury or death. Work from the full procedure, not this page.",
    steps=["Assembled. Drag the slider to take it apart.",
           "Remove the eight lug nuts and take the wheel off the truck.",
           "Remove the valve cap and core and let all the air out.",
           "Only when the tire is completely flat: remove the twelve wheel locknuts.",
           "Lift off the outer rim half.",
           "If the valve is damaged, remove the valve, insert, O-ring and locknut.",
           "Lift the tire off the inner rim half and take out the runflat spacer. Remove and cut the rim O-ring so it can't be reused.",
           "Squeeze the runflat with a runflat compressor and work it out of the tire."],
    items={
        "10": dict(name="Lug nuts", note="Eight per wheel. They hold the wheel to the studs on the geared hub's spindle."),
        "13": dict(name="Wheel and runflat assembly", pn="12342641", note="The complete 3,400 lb wheel, items 14 through 26. The tire is listed separately."),
        "14": dict(name="Inner rim half", pn="12342642"),
        "15": dict(name="Rim studs", pn="90297", note="Pressed into the inner rim half. Never use a wheel with damaged studs."),
        "16": dict(name="Rim O-ring", pn="12342633", note="Seals the two rim halves. Cut and discarded every time the wheel is opened."),
        "17": dict(name="Runflat insert", pn="12342638", note="Solid rubber ring. It carries the truck when the tire is flat."),
        "18": dict(name="Runflat spacer (beadlock)", pn="12342639", note="Fills the gap beside the runflat and holds the tire bead against the rim."),
        "19": dict(name="Outer rim half", pn="12342640"),
        "20": dict(name="Wheel locknuts", torque="85 lb-ft first, then 125 lb-ft, in the manual's sequence", note="Check the torque before putting any air in the tire."),
        "21": dict(name="Valve cap", pn="TYIV/CL1/TRVC8"), "22": dict(name="Valve core", pn="TYV/CL2/TR C1"),
        "23": dict(name="Valve", torque="25-30 lb-ft"), "24": dict(name="Valve insert"), "25": dict(name="Insert O-ring"),
        "26": dict(name="Insert locknut", torque="40-60 lb-in"),
        "168:1": dict(name="Tire, 37 x 12.50R16.5", pn="GP3STYLXTYRACLO/O/37-12.50R16.50", note="From the next plate, figure 168."),
    },
    moves={"10": C(1, 560), "21": C(2, 520), "22": C(2, 480), "20": C(3, 440), "19": C(4, 340), "26": C(5, 400), "23": C(5, 440), "24": C(5, 250), "25": C(5, 275),
           "168:1": C(6, 760 - 1000), "18": C(6, 200), "17": C(7, 90), "16": C(6, 40), "14": C(6, -620), "15": C(6, -560)},
    colors={"14": "olive", "19": "olive", "17": "amber", "18": "hot", "168/1": "rubber", "16": "dark", "25": "dark", "24": "brass", "23": "brass", "21": "dark"},
    how=[["Two halves, one seal", "The rim bolts together with twelve locknuts. An O-ring between the halves keeps the air in."],
         ["The runflat waits inside", "With air in the tire, the insert never touches the road."],
         ["No air, still rolling", "When the tire goes flat it drops onto the insert, which then carries that corner of the truck."],
         ["The spacer pins the bead", "It fills the space beside the runflat so the tire bead can't slip off the rim."]],
    basis=["The 16.5 in rim size is the tire's printed size. Wheel width, tire shape and tread are estimated from the plates.", "The tread blocks are a simple pattern, not a copy of any tire."],
    cut=("y", 1, 0), view=[.75, -1, .4],
)
