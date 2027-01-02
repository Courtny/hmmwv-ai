"""Shapes shared by the assembly models (build123d, millimetres, Z up).
Turned and bolted parts are drawn along X, then turned with to_y / to_z."""
import math
import numpy as np
from build123d import *

cos = lambda a: math.cos(math.radians(a))
sin = lambda a: math.sin(math.radians(a))
polar = lambda r, a: (r * cos(a), r * sin(a))
IN = 25.4


def rev(pts, y=0, z=0):
    """Revolve [(x, radius), ...] about the X line through (y, z)."""
    return Pos(0, y, z) * revolve(make_face(Polyline(*[(x, r) for x, r in pts], close=True)), Axis.X)


def ring(x0, x1, ri, ro, y=0, z=0):
    return rev([(x0, ri), (x1, ri), (x1, ro), (x0, ro)], y, z)


def cyl(x0, x1, r, y=0, z=0):
    return Pos((x0 + x1) / 2, y, z) * Rot(0, 90, 0) * Cylinder(r, abs(x1 - x0))


def ycyl(y0, y1, r, x=0, z=0):
    return Pos(x, (y0 + y1) / 2, z) * Rot(90, 0, 0) * Cylinder(r, abs(y1 - y0))


def zcyl(z0, z1, r, x=0, y=0):
    return Pos(x, y, (z0 + z1) / 2) * Cylinder(r, abs(z1 - z0))


def box(x0, x1, y0, y1, z0, z1):
    return Pos((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) * Box(abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))


def rod(a, b, r, r2=None):
    """Round bar (or cone) between two points."""
    a, b = Vector(*a), Vector(*b)
    d = b - a
    p = Plane(origin=a, z_dir=d)
    s = Cylinder(r, d.length, align=(Align.CENTER, Align.CENTER, Align.MIN)) if r2 is None else \
        Cone(r, r2, d.length, align=(Align.CENTER, Align.CENTER, Align.MIN))
    return p * s


def prism(points, x0, x1):
    """Extrude a (y, z) outline along X."""
    return Pos(x0, 0, 0) * extrude(make_face(Plane.YZ * Polyline(*points, close=True)), x1 - x0, dir=(1, 0, 0))


def slab(points, z0, z1):
    """Extrude an (x, y) outline along Z."""
    return Pos(0, 0, z0) * extrude(make_face(Polyline(*points, close=True)), z1 - z0, dir=(0, 0, 1))


def link(circles, z0, z1):
    """Plate along Z around a chain of (x, y, r) circles, joined by tangents."""
    s = None
    for c in circles:
        d = zcyl(z0, z1, c[2], c[0], c[1])
        s = d if s is None else s + d
    for (x, y, r), (u, v, q) in zip(circles, circles[1:]):
        L = math.hypot(u - x, v - y)
        if L <= abs(r - q):
            continue
        a, k = math.atan2(v - y, u - x), math.acos((r - q) / L)
        P = [(x + r * math.cos(a + k), y + r * math.sin(a + k)), (x + r * math.cos(a - k), y + r * math.sin(a - k)),
             (u + q * math.cos(a - k), v + q * math.sin(a - k)), (u + q * math.cos(a + k), v + q * math.sin(a + k))]
        s += slab(P, z0, z1)
    return s


def spline(n, r0, r1):
    """Outline of a splined shaft: n teeth between radii r0 and r1."""
    P, w = [], 2 * math.pi / n
    for i in range(n):
        for r, k in ((r0, -.32), (r1, -.18), (r1, .18), (r0, .32)):
            P.append((r * math.cos(i * w + k * w), r * math.sin(i * w + k * w)))
    return P


def threaded(x0, x1, r, pitch=2.0):
    """Ridged shank. Rings, not a helix: it reads as a thread and stays small."""
    n = max(2, int(abs(x1 - x0) / pitch))
    s = (x1 - x0) / n
    L = [(x0, 0), (x0, r * .88)]
    for i in range(n):
        L += [(x0 + s * (i + .5), r), (x0 + s * (i + 1), r * .88)]
    return rev(L + [(x1, 0)])


def hexagon(x0, x1, af):
    R = af / math.sqrt(3)
    return prism([polar(R, 60 * i) for i in range(6)], x0, x1)


def bolt(d, length, af=None, head=None, pitch=2.0, plain=0):
    """Hex screw: head from -head to 0, shank from 0 to length (+X)."""
    af, head = af or d * 1.5, head or d * .65
    s = hexagon(-head, 0, af)
    if plain:
        s += cyl(-.01, plain + .01, d / 2)
    return s + threaded(plain, length, d / 2, pitch)


def nut(d, h=None, af=None, slots=0):
    """Nut from 0 to h (+X). slots=6 gives a slotted nut for a cotter pin."""
    h, af = h or d * .85, af or d * 1.5
    s = hexagon(0, h, af) - cyl(-1, h + 1, d / 2 + .15)
    for i in range(slots // 2):
        s -= Rot(60 * i + 30, 0, 0) * box(h * .68, h + 1, -d * .13, d * .13, -af, af)
    return s


def washer(d, t=None, od=None):
    return ring(0, t or max(1.6, d * .16), d / 2 + .4, (od or d * 2.05) / 2)


def lockwasher(d, t=None):
    t = t or d * .22
    return ring(0, t, d / 2 + .3, d * .86) - Rot(20, 0, 0) * box(-1, t + 1, 0, d, -d * .07, d * .07)


def cotter(d, length):
    """Cotter pin along X with its eye at the -X end."""
    s = cyl(0, length, d / 2) + Pos(-d * 1.1, 0, 0) * Rot(90, 0, 0) * Torus(d * 1.1, d * .42)
    return s


def fitting(d=6.35):
    """Grease fitting pointing +X, seated at 0."""
    return threaded(-6, 0, d / 2, 1) + hexagon(0, 3.5, d * 1.45) + rev([(3.4, 0), (3.4, d * .42), (7, d * .3), (8.5, d * .48), (10.5, d * .42), (11.5, d * .18), (11.5, 0)])


def taper_bearing(x0, x1, ri, ro, n, big_end=1):
    """(cup, cone with rollers). big_end=1: rollers' large end at x1."""
    w, t = x1 - x0, ro - ri
    f = (lambda u: x0 + u * w) if big_end > 0 else (lambda u: x1 - u * w)
    cup = rev([(f(0), ro), (f(.84), ro), (f(.84), ri + t * .83), (f(0), ri + t * .66)])
    cone = rev([(f(.12), ri), (f(1), ri), (f(1), ri + t * .5), (f(.93), ri + t * .5), (f(.93), ri + t * .4),
                (f(.2), ri + t * .25), (f(.2), ri + t * .33), (f(.12), ri + t * .33)])
    a, b = f(.22), f(.91)
    r0, r1 = ri + t * .4725, ri + t * .62
    roller = Pos((a + b) / 2, 0, (r0 + r1) / 2) * Rot(0, 90 - math.degrees(math.atan2(r1 - r0, b - a)), 0) * \
        Cylinder(min(t * .2, r0 * math.pi / n * .93), math.hypot(b - a, r1 - r0) * .96)
    return cup, group([cone] + [Rot(360 * i / n, 0, 0) * roller for i in range(n)])


def ball_bearing(x0, x1, ri, ro, n):
    """Deep groove bearing: outer ring, inner ring and balls as one item."""
    w, t, m = x1 - x0, ro - ri, (ri + ro) / 2
    R = min(w * .36, t * .31)
    c = (x0 + x1) / 2
    tor = Pos(c, 0, 0) * Rot(0, 90, 0) * Torus(m, R * 1.02)
    return group([ring(x0, x1, ro - t * .28, ro) - tor, ring(x0, x1, ri, ri + t * .28) - tor] +
                 [Rot(360 * i / n, 0, 0) * (Pos(c, 0, m) * Sphere(R * .98)) for i in range(n)])


def bellows(x0, x1, r0, r1, folds, t=1.8, depth=7):
    """Rubber boot: thin wall, r0 at x0 to r1 at x1, with folds between plain collars."""
    c = 9 * (1 if x1 > x0 else -1)
    a, b = x0 + c, x1 - c
    mid = []
    for i in range(folds * 2 + 1):
        u = i / (folds * 2)
        mid.append((a + (b - a) * u, r0 + (r1 - r0) * u + (depth * .55 if i % 2 else -depth * .15 if 0 < i < folds * 2 else 0)))
    line = [(x0, r0), (a, r0)] + mid[1:-1] + [(b, r1), (x1, r1)]
    return rev(line + [(x, r + t) for x, r in reversed(line)])


def clamp(x0, x1, ri, t=1.2):
    """Band clamp with its crimped ear."""
    s = ring(x0, x1, ri, ri + t)
    return s + box(x0 + 1, x1 - 1, -7, 7, ri + t * .5, ri + t + 4) - box(x0 - 1, x1 + 1, -4.5, 4.5, ri + t, ri + t + 2.6)


def group(shapes):
    out = []
    for s in shapes:
        out += list(s.solids())
    return Compound(children=out)


def at(shape, *places):
    """Copies of a shape at (x, y, z) places."""
    return group([Pos(*p) * shape for p in places])


def around(shape, n, start=0):
    """n copies turned about X."""
    return group([Rot(start + 360 * i / n, 0, 0) * shape for i in range(n)])


to_y = lambda s: Rot(0, 0, 90) * s        # +X becomes +Y
to_ny = lambda s: Rot(0, 0, -90) * s
to_z = lambda s: Rot(0, -90, 0) * s       # +X becomes +Z
to_nz = lambda s: Rot(0, 90, 0) * s
flip = lambda s: Rot(0, 0, 180) * s       # +X becomes -X


def gear_outline(n, r, add=.95, ded=1.2, phase=0.0, slack=.1):
    """Spur gear outline, n teeth on pitch radius r, involute flanks. phase in radians puts a tooth there."""
    m = 2 * r / n
    rb, ra, rf = r * cos(20), r + m * add, r - m * ded
    inv = lambda q: math.tan(math.acos(min(1, rb / q))) - math.acos(min(1, rb / q))
    half = math.pi / (2 * n) - slack / r + inv(r)
    rs = np.linspace(max(rb, rf + .2), ra, 5)
    P = []
    for i in range(n):
        a = phase + 2 * math.pi * i / n
        q = [(rf, min(half + .02, math.pi / n * .97))] + [(s, half - inv(s)) for s in rs]
        P += [(s * math.cos(a - t), s * math.sin(a - t)) for s, t in q] + [(s * math.cos(a + t), s * math.sin(a + t)) for s, t in q[::-1]]
    return P


def snapring(x0, x1, ri, ro, gap=7):
    return ring(x0, x1, ri, ro) - box(x0 - 1, x1 + 1, 0, ro + 2, -gap / 2, gap / 2)


def hose(points, r):
    """Round hose through a row of points, with rounded bends."""
    s = None
    for a, b in zip(points, points[1:]):
        e = rod(a, b, r)
        s = e if s is None else s + e
    for p in points[1:-1]:
        s += Pos(*p) * Sphere(r)
    return s
