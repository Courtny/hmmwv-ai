from cad import *
# X: axle line, rotor centred on the origin, +X toward the wheel. Caliper at the top.
# Printed sizes: rotor 10.5 x 0.87 in, piston 2.6 in.
RR, TH, RP = 10.5 * IN / 2, .87 * IN / 2, 2.6 * IN / 2


def build():
    p = {}
    r = ring(-TH, TH, 72, RR) - ring(-4, 4, 84, RR + 1)
    for i in range(36):
        r += Rot(10 * i, 0, 0) * box(-4.2, 4.2, -2.2, 2.2, 82, RR - .5)
    r += ring(-TH, -TH + 9, 46, 74)
    for i in range(6):
        r -= cyl(-20, 20, 5.3, *polar(58, 30 + 60 * i))
    p["13"] = r
    # pads: backing plate plus lining
    def pad(s):
        arc = [polar(a, t) for a, t in [(82, 90 + 33), (82, 90 + 22), (82, 90 + 11), (82, 90), (82, 90 - 11), (82, 90 - 22), (82, 90 - 33)]]
        top = [polar(130, t) for t in (90 - 24, 90 - 12, 90, 90 + 12, 90 + 24)]
        plate = prism(arc + top, s * (TH + 11), s * (TH + 11) + 5.5) if s > 0 else prism(arc + top, -TH - 16.5, -TH - 11)
        for y in (-1, 1):
            a, b = (TH + 11, TH + 16.5) if s > 0 else (-TH - 16.5, -TH - 11)
            plate += box(a, b, y * 44, y * 60, 96, 108)
        lin_arc = [polar(84, 90 + t) for t in (29, 20, 10, 0, -10, -20, -29)]
        lin_top = [polar(128, 90 + t) for t in (-22, -11, 0, 11, 22)]
        a, b = (TH + .2, TH + 11) if s > 0 else (-TH - 11, -TH - .2)
        return plate, prism(lin_arc + lin_top, a, b) - box(a - 1, b + 1, -1.5, 1.5, 70, 140)
    a, b = pad(-1)
    p["11a"], p["11b"] = a, b
    a, b = pad(1)
    p["11c"], p["11d"] = a, b
    # adapter: bolts to the differential, straddles the rotor edge and holds the pads
    ad = None
    for s in (1, -1):
        rail = box(-44, 32, s * 61, s * 84, 74, 148) - (cyl(-13.5, 13.5, RR + 2.5))
        rail -= box(TH + 10.4, TH + 17.1, s * 50, s * 61.2, 90, 112)
        ad = rail if ad is None else ad + rail
    low = prism([(-84, 78), (-84, 52), (-50, 24), (50, 24), (84, 52), (84, 78), (46, 60), (-46, 60)], -44, -32)
    ad += low
    for y in (-38, 38):
        ad += cyl(-44, -30, 17, y, 40)
        ad -= cyl(-50, -20, 8.3, y, 40)
    ad -= cyl(-32, -27, 74)
    for s in (1, -1):
        ad -= cyl(-50, -24, 4.7, s * 73, 88)
    p["12"] = ad
    p["14"] = at(Pos(-32, 0, 0) * flip(bolt(15.9, 38.1, 23.8, 10, 2.3)), (0, -38, 40), (0, 38, 40))
    # yoke: carries the two locating pins
    yk = None
    for s in (1, -1):
        arm = box(-56, -44.2, s * 60, s * 88, 70, 142)
        yk = arm if yk is None else yk + arm
    yk += prism([(-88, 84), (-88, 66), (-60, 50), (60, 50), (88, 66), (88, 84), (60, 72), (-60, 72)], -56, -44.2)
    yk -= cyl(-60, -40, 48.5, 0, 106)
    for s in (1, -1):
        yk -= cyl(-60, -40, 5.2, s * 73, 88)
        yk -= cyl(-60, -40, 5.0, s * 74, 128)
    p["15"] = yk
    p["17"] = at(Pos(-58, 0, 0) * bolt(9.5, 25.4, 14.3, 6.3, 1.6), (0, 73, 88), (0, -73, 88))
    p["16"] = at(Pos(-58, 0, 0) * washer(9.5), (0, 73, 88), (0, -73, 88))
    pin = rev([(-108, 0), (-108, 6.4), (-107, 7.4), (-58, 7.4), (-57, 4.8), (-45, 4.8), (-45, 0)])
    p["1"] = at(pin, (0, 74, 128), (0, -74, 128))
    p["4"] = at(ring(-96, -68, 7.6, 9.2), (0, 74, 128), (0, -74, 128))
    p["3"] = at(rev([(-103, 9.4), (-103, 14), (-98, 14), (-98, 11.4), (-66, 11.4), (-66, 14), (-61, 14), (-61, 9.4)]), (0, 74, 128), (0, -74, 128))
    # caliper
    Z = 106
    c = cyl(-94, -32, 45, 0, Z) + prism([(-46, 150), (-46, 128), (46, 128), (46, 150), (30, 164), (-30, 164)], -88, 45)
    c += prism([(-46, 152), (-50, 84), (-26, 84), (-20, 108), (20, 108), (26, 84), (50, 84), (46, 152)], TH + 16.8, 45)
    c -= box(-32, TH + 16.8, -60, 60, 60, RR + 7)
    for s in (1, -1):
        c += box(-98, -66, s * 30, s * 74, 118, 138) + cyl(-98, -66, 16, s * 74, 128)
        c -= cyl(-110, -50, 11.6, s * 74, 128)
    c -= cyl(-82, -30, RP + .15, 0, Z)
    c -= ring(-46, -40, RP, RP + 4, 0, Z)
    c -= ring(-37, -30, RP, RP + 6.5, 0, Z)
    c -= zcyl(150, 170, 3.9, -76, 0)
    c -= cyl(-100, -80, 5, 0, Z + 14)
    c -= box(-60, 30, -14, 14, 125, 170)
    p["7"] = c
    p["9"] = rev([(-81, 0), (-81, RP), (-TH - 16.7, RP), (-TH - 16.7, RP - 7), (-74, RP - 7), (-74, 0)], 0, Z)
    p["8"] = ring(-45.8, -40.2, RP + .1, RP + 3.8, 0, Z)
    p["10"] = rev([(-36.8, RP + 6.3), (-33, RP + 6.3), (-33, RP + 4), (-31, RP + 2), (-30.4, RP + 4), (-29.4, RP + 4), (-29.6, RP + .15), (-33, RP + .15), (-36.8, RP + 2)], 0, Z)
    bl = to_z(threaded(0, 13, 3.8, 1) + hexagon(13, 19, 9.5) + rev([(19, 0), (19, 3), (24, 3), (25, 4), (29, 3), (29, 0)]) - cyl(6, 30, 1))
    p["5"] = Pos(-76, 0, 151) * bl
    p["6"] = Pos(-76, 0, 171.5) * to_z(rev([(0, 4.2), (0, 6), (11, 6), (13, 4), (13, 0), (11, 0), (11, 4.2)]))
    return p


X = lambda step, v: [step, v, 0, 0]
UP = [1, 0, 0, 200]      # caliper and yoke lift off together
SPEC = dict(
    title="Service brake", short="Service brake", manual="tm-9-2320-280-24p-1", figure="158",
    fits="All four corners on trucks 1 through 44824, and the front on later ones. Front left caliper shown.",
    lede="Humvee brakes sit inboard, bolted to the differential instead of inside the wheels. A single piston squeezes two pads against a vented rotor that turns with the half shaft.",
    order="TM 9-2320-280-20-2, paragraphs 7-11, 7-12 and 7-19",
    steps=["Assembled. Drag the slider to take it apart.",
           "Remove the two capscrews and washers. The caliper and yoke come off the adapter together.",
           "Lift the two brake pads out of the adapter.",
           "Slide the caliper off the yoke and its two locating pins.",
           "Unbolt the half shaft, then take the rotor off the output flange.",
           "Unbolt the adapter from the differential housing.",
           "Inside the caliper: dust boot, piston and seal. The unit manual replaces the whole caliper instead of opening it."],
    items={
        "1": dict(name="Locating pins", torque="25-35 lb-ft", note="Screw into the yoke. The caliper slides on them, which is how one piston can press both pads. Two per caliper."),
        "2": dict(name="Caliper assembly, front left", pn="103700-02", use="FRONT,L.H", note="The complete caliper, items 3 through 10."),
        "3": dict(name="Pin bushings"), "4": dict(name="Pin sleeves"),
        "5": dict(name="Bleeder valve", note="Opened to let air out of the brake fluid. Wear eye protection."), "6": dict(name="Bleeder cap"),
        "7": dict(name="Caliper housing, front left", pn="103706-06", use="FRONT,L.H"),
        "8": dict(name="Piston seal", note="Holds the fluid in. It also pulls the piston back slightly when you let off the pedal."),
        "9": dict(name="Piston", note="2.6 in across."),
        "10": dict(name="Dust boot", note="Replace the caliper if it is torn."),
        "11": dict(name="Brake pads", pn="106397-04", note="Basic trucks are listed with 106397-03. Linings face the rotor. Replace both sides of the axle together when a pad is under 1/8 in, or under 3/16 in for wet and muddy use."),
        "12": dict(name="Adapter, front left", pn="5578809", note="Bolts to the differential and holds the pads."),
        "13": dict(name="Rotor", pn="106980-02", note="10.5 in across and 0.87 in thick when new. Turns with the half shaft."),
        "14": dict(name="Adapter capscrews", note="Two per caliper."),
        "15": dict(name="Yoke"),
        "16": dict(name="Yoke washers", note="Two per caliper."),
        "17": dict(name="Yoke capscrews", torque="30-40 lb-ft", note="Two per caliper. These are the ones you remove to change pads."),
    },
    moves={"17": X(1, -110), "16": X(1, -80), "15": [UP, X(3, -60)], "1": [UP, X(3, -60)], "4": [UP, X(3, -95)], "3": [UP, X(3, -130)],
           "7": [UP, X(3, 40)], "5": [UP, X(3, 40), [6, 0, 0, 30]], "6": [UP, X(3, 40), [6, 0, 0, 52]],
           "9": [UP, X(3, 40), [6, 50, 0, -85]], "8": [UP, X(3, 40), [6, 22, 0, -85]], "10": [UP, X(3, 40), [6, 85, 0, -85]],
           "11a": X(2, -95), "11b": X(2, -95), "11c": X(2, 150), "11d": X(2, 150), "13": X(4, 75), "12": X(5, -45), "14": X(5, 12)},
    colors={"13": "steel", "7": "olive", "12": "slate", "15": "olive", "11a": "dark", "11b": "hot", "11c": "dark", "11d": "hot", "9": "brass", "8": "dark", "10": "rubber", "6": "rubber"},
    how=[["Fluid pushes the piston", "Brake fluid behind the piston presses the inner pad against the rotor."],
         ["The caliper slides", "The same push moves the caliper the other way on its two pins, so it pulls the outer pad in."],
         ["The rotor slows the shaft", "The rotor is clamped between the half shaft and the differential, so slowing it slows the wheel."],
         ["The hub multiplies it", "The brake works ahead of the 1.92:1 geared hub, so its torque is almost doubled at the wheel."]],
    basis=["The rotor diameter and thickness, the piston diameter and the screw sizes are printed. The shapes of the caliper, yoke and adapter are estimated from the plate."],
    cut=("y", 1, 0), view=[-.8, -1, .45],
    spin=dict(note="Turn the rotor", groups=[dict(keys=["13"], axis="x", at=[0, 0, 0], rate=1)]),
)
