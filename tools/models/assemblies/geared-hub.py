"""Front geared hub. The first model of the set, drawn with its own small helpers."""
import math
import numpy as np
from build123d import *
# X = axle line (+X toward the wheel), Z up, Y fore and aft.
M=5.3; N1,N2=13,25; C=M*(N1+N2)/2; GW=22          # 25/13 = 1.923, TM ratio is 1.92:1
def rev(pts,z=0,y=0):                              # revolve [(x,r)...] about the X line at (y,z)
    f=make_face(Polyline(*[(x,r) for x,r in pts],close=True))
    return Pos(0,y,z)*revolve(f,Axis.X)
def ring(x0,x1,ri,ro,z=0,y=0): return rev([(x0,ri),(x1,ri),(x1,ro),(x0,ro)],z,y)
def cyl(x0,x1,r,z=0,y=0): return Pos((x0+x1)/2,y,z)*Rot(0,90,0)*Cylinder(r,abs(x1-x0))
def ycyl(y0,y1,r,x,z): return Pos(x,(y0+y1)/2,z)*Rot(90,0,0)*Cylinder(r,abs(y1-y0))
def zcyl(z0,z1,r,x,y): return Pos(x,y,(z0+z1)/2)*Cylinder(r,abs(z1-z0))
def box(x0,x1,y0,y1,z0,z1): return Pos((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)*Box(x1-x0,y1-y0,z1-z0)
def yz(points,x0,x1,z=0): # extrude YZ polygon
    f=make_face(Plane.YZ*Polyline(*points,close=True)); return Pos(x0,0,z)*extrude(f,x1-x0,dir=(1,0,0))
def hull(circles,x0,x1):  # two circles on the Z axis joined by tangents
    (_,a,r),(_,b,q)=circles; u=(r-q)/(b-a); k=math.sqrt(1-u*u)
    return cyl(x0,x1,r,a)+cyl(x0,x1,q,b)+yz([(-r*k,a+r*u),(r*k,a+r*u),(q*k,b+q*u),(-q*k,b+q*u)],x0,x1)
def rrect(h,r,x0,x1):
    g=box(x0,x1,-h-r,h+r,-h,h)+box(x0,x1,-h,h,-h-r,h+r)
    for y in(-h,h):
        for z in(-h,h): g+=cyl(x0,x1,r,z,y)
    return g
def gearpts(n,phase):
    rp=M*n/2; rb=rp*math.cos(math.radians(20)); ra=rp+M*.97; rf=rp-1.2*M
    inv=lambda r:math.tan(math.acos(min(1,rb/r)))-math.acos(min(1,rb/r))
    half=math.pi/(2*n)-.12/rp; hp=half+inv(rp); P=[]
    rs=np.linspace(max(rb,rf+.3),ra,7)
    for i in range(n):
        a=phase+2*math.pi*i/n
        q=[(rf,hp+.02)]+[(r,hp-inv(r)) for r in rs]
        P+=[(r*math.cos(a-t),r*math.sin(a-t)) for r,t in q]+[(r*math.cos(a+t),r*math.sin(a+t)) for r,t in q[::-1]]
    return P
def spl(n,r0,r1):
    P=[]
    for i in range(n):
        a=2*math.pi*i/n; w=2*math.pi/n
        for r,k in((r0,-.32),(r1,-.18),(r1,.18),(r0,.32)):P.append((r*math.cos(a+k*w),r*math.sin(a+k*w)))
    return P
def thread(x0,x1,r,p):   # ridged shank (rings, not a helix)
    n=max(2,int(abs(x1-x0)/p)); s=(x1-x0)/n; L=[(x0,0),(x0,r*.88)]
    for i in range(n): L+=[(x0+s*(i+.5),r),(x0+s*(i+1),r*.88)]
    return L+[(x1,0)]
def hexhead(x0,h,af,z=0,y=0):
    R=af/math.sqrt(3); g=yz([(R*math.cos(math.pi*i/3),R*math.sin(math.pi*i/3)) for i in range(6)],min(x0,x0+h),max(x0,x0+h))
    return Pos(0,y,z)*g
def bolt(af,h,r,L,p): # head from x=-h to 0, shank 0..L (+X)
    return hexhead(-h,h,af)+rev(thread(0,L,r,p))
def bearing(x0,x1,ri,ro,z,big_hi,n):
    """tapered roller: cup, cone+rollers. big_hi: large roller end at x1"""
    w=x1-x0; t=ro-ri; f=lambda u:(x0+u*w) if big_hi else (x1-u*w)
    cup=rev([(f(0),ro),(f(.84),ro),(f(.84),ri+t*.83),(f(0),ri+t*.66)],z)
    cone=rev([(f(.12),ri),(f(1),ri),(f(1),ri+t*.5),(f(.93),ri+t*.5),(f(.93),ri+t*.40),(f(.2),ri+t*.25),(f(.2),ri+t*.33),(f(.12),ri+t*.33)],z)
    a0,b0=f(.22),f(.91); r0=(ri+t*.25+ri+t*.695)/2; r1=(ri+t*.40+ri+t*.84)/2; d0=t*.205; d1=t*.205
    ang=math.atan2(r1-r0,b0-a0); ln=math.hypot(b0-a0,r1-r0)*.96
    rl=Pos((a0+b0)/2,0,(r0+r1)/2)*Rot(0,90-math.degrees(ang),0)*Cylinder(min(d0,(r0*math.pi/n)*.93),ln)
    rolls=[Pos(0,0,z)*Rot(360*i/n,0,0)*rl for i in range(n)]
    return cup,Compound(children=[cone]+rolls)
def copies(s,pts): return Compound(children=[Pos(0,y,z)*s for y,z in pts])


parts = {}
ang=lambda r,a:(r*math.cos(math.radians(a)),r*math.sin(math.radians(a)))
RB=[(52*math.cos(math.radians(a)),C+52*math.sin(math.radians(a))) for a in(45,135,225,315)]
SB=[(s*39,t*39) for s in(1,-1) for t in(1,-1)]
AB=[(-33,92),(0,92),(33,92),(-33,2),(33,2),(-33,-84),(0,-84),(33,-84)]   # side cover screws (x,z)

# ---- housing (7)
h=hull([(0,0,83.5),(0,C,55)],-35,35)
h+=rev([(30,0),(30,82),(58,72),(73,72),(73,0)])
h+=rev([(30,0),(30,55),(46,50),(54,46),(54,0)],C)
h+=cyl(-60,-30,47)+cyl(-44,-30,48,C)
for y,z in RB: h+=cyl(-44,-30,9.5,z,y)
for y,z in SB: h+=cyl(-60,-30,11.5,z,y)
h+=box(-42,42,-84,-52,-93,101)
# ball joint arms
up=Pos(-4,0,C+45)*Box(46,52,10); top=Pos(-46,0,188)*Box(34,34,26)
h+=loft([Face(Wire.make_polygon([(-30,-34,C+36),(28,-34,C+36),(28,34,C+36),(-30,34,C+36)])),Face(Wire.make_polygon([(-66,-17,178),(-30,-17,178),(-30,17,178),(-66,17,178)]))])
h+=zcyl(170,196,24,-52,0)
h+=loft([Face(Wire.make_polygon([(-34,-36,-52),(-34,36,-52),(-34,36,-86),(-34,-36,-86)])),Face(Wire.make_polygon([(-70,-20,-96),(-70,20,-96),(-70,20,-118),(-70,-20,-118)]))])
h+=zcyl(-122,-92,27,-74,0)+box(-88,-68,-38,0,-118,-98)
h+=zcyl(-95,-80,15,8,0)
h-=zcyl(168,198,11,-52,0); h-=zcyl(-124,-90,13,-74,0); h-=ycyl(-40,-16,6.3,-79,-108)
# cavities
h-=hull([(0,0,76.5),(0,C,44)],-24.5,24.5)
h-=box(-24.5,24.5,-90,0,-73,82)
h-=ring(-61,-20,0,40); h-=cyl(20,56,58); h-=cyl(56,75,61)
h-=cyl(-45,-20,42,C); h-=cyl(20,42,42,C); h-=cyl(40,55,19,C)
for y,z in RB: h-=cyl(-45,-24.6,4.6,z,y)
for y,z in SB: h-=cyl(-61,-32,6.2,z,y)
for x,z in AB: h-=ycyl(-85,-68,3.8,x,z)
h-=zcyl(-96,-70,8,8,0)
parts['7']=h
# ---- spindle line
sp=rev([(-80,0),(-80,15.5),(-79,16.5),(-57.9,16.5),(-57.9,21),(-22,21),(-22,22.6),(27.5,22.6),(27.5,32),(60,32),(60,42),(72,42),(74,44),(76,60),(76,97),(90,97),(90,54),(78,46),(66,30),(64,0)])
sp+=yz(spl(24,22.5,25),-22,27.5)
for i in range(8):
    y,z=ang(104,22.5+45*i); sp-=cyl(70,95,17,z,y)
    y,z=ang(82.55,45*i); sp-=cyl(70,95,7,z,y)
sp+=rev([(-79.9,0),(-79.9,16.2)]+[(-79.9+1.5*i+k*.75,16.5+k*.8) for i in range(12) for k in(0,1)]+[(-61.8,16.5),(-61.8,0)])
parts['31']=sp
stud=rev([(70,0),(70,9),(76,9),(76,7),(90,7)]+thread(90,118,7.1,2)[1:])
parts['32']=copies(stud,[ang(82.55,45*i) for i in range(8)])
parts['2']=rev([(62,61),(72,61),(72,45),(70,42.6),(67,42.6),(68,46),(70,57),(62,57)])
parts['3a'],parts['3b']=bearing(28,60,32,58,0,False,20)
parts['4']=ring(23.2,27.4,26,40)
g2=yz(gearpts(N2,math.pi/2+math.pi/N2),-GW,GW)+ring(-GW,GW+1,24,44)
g2-=ring(-GW-1,-12,46,57); g2-=ring(12,GW+2,46,57)
g2-=yz(spl(24,22.9,25.4),-GW-1,GW+2)
parts['29']=g2
parts['23']=rev([(-36,21.2),(-22,21.2),(-22,36),(-27,36),(-27,28),(-36,28)])
parts['22a'],parts['22b']=bearing(-58,-36,21.1,40,0,False,16)
parts['21']=ring(-61,-58,17.8,31)-box(-62,-57,-4,4,17,20)
kw=ring(-63,-61,17.8,27)
for i in range(13): kw+=Pos(0,0,0)*Rot(360*i/13,0,0)*box(-63,-61,-3.2,3.2,26,33)
kw+=Rot(0,0,0)*box(-69,-61,-3.2,3.2,31,33); parts['20']=kw
nut=ring(-75,-63,17.5,30.6)
for i in range(8): nut-=Rot(45*i,0,0)*box(-76,-62,-3.6,3.6,27,34)
parts['19']=nut
# steering arm cover, left (18)
cv=rrect(39,11.5,-72,-60)+rev([(-60,0),(-60,45),(-74,44),(-90,34),(-94,24),(-94,0)])
cv+=loft([Face(Wire.make_polygon([(-60,-44,-26),(-60,-44,26),(-82,-38,26),(-82,-38,-26)])),Face(Wire.make_polygon([(-78,-128,-18),(-78,-128,18),(-98,-128,18),(-98,-128,-18)]))])
cv+=Pos(-88,-136,0)*Cylinder(21,24)
cv-=Pos(-88,-136,0)*Cylinder(10,40); cv-=rev([(-59,0),(-59,38),(-74,37),(-84,28),(-86,0)])
for y,z in SB: cv-=cyl(-80,-59,6.6,z,y); cv-=cyl(-100,-72,13,z,y)
parts['18']=cv
parts['17']=copies(ring(-74.5,-72,6.8,13),SB)
parts['16']=copies(Pos(-74.5,0,0)*bolt(19,8,6.1,31,1.95),SB)
# ---- drive gear line
g1=yz(gearpts(N1,-math.pi/2),-GW,GW)+cyl(-44,42,23)
g1=Pos(0,0,C)*(g1-yz(spl(20,14.5,16.5),-45,36)-cyl(35.9,45,19))
parts['10']=g1
parts['8']=ring(36,40,6.5,18.6,C)
parts['9a'],parts['9b']=bearing(22,42,23,42,C,False,14)      # outboard
parts['9c'],parts['9d']=bearing(-42,-22,23,42,C,True,14)     # inboard
def plate(x0,x1,ri):
    p=ring(x0,x1,0,48,C)
    for y,z in RB: p+=cyl(x0,x1,9.5,z,y)
    p-=cyl(x0-1,x1+1,ri,C)
    for y,z in RB: p-=cyl(x0-1,x1+1,5,z,y)
    return p
parts['12']=plate(-45,-44,42.5)
rt=plate(-57,-45,31)+ring(-46,-42,35,41.8,C)-cyl(-46.5,-41,35,C); parts['13']=rt
parts['11']=rev([(-56,31),(-48,31),(-48,28.5),(-54,27),(-54,24.2),(-51,23.4),(-52,22.9),(-56,23.6)],C)
parts['14']=copies(ring(-59,-57,5.2,10),RB)
parts['15']=copies(Pos(-59,0,0)*bolt(14.3,6.4,4.6,25.4,1.6),RB)
# ---- plugs, side cover
parts['6']=ring(54,56.5,19.5,24,C)
parts['5']=Pos(56.5,0,C)*Rot(0,0,180)*bolt(30,9,18.7,14,2)+Pos(0,0,C)*cyl(56.5,59,23.5)
side=box(-42,42,-92,-84,-93,101); side=fillet(side.edges().filter_by(Axis.Y),9)
for x,z in AB: side-=ycyl(-93,-83,4.2,x,z)
side-=ycyl(-93,-83,8.2,6,-32); parts['24']=side
Ym=lambda s,x,y,z:Pos(x,y,z)*Rot(0,0,90)*s     # +X -> +Y
parts['28']=Compound(children=[Ym(ring(-1.6,0,4.2,8.7),x,-92,z) for x,z in AB])
parts['27']=Compound(children=[Ym(bolt(12.7,5.3,3.7,15.9,1.41),x,-93.6,z) for x,z in AB])
parts['25']=Ym(ring(-2.5,0,8.4,15),6,-92,-32)
parts['26']=Ym(bolt(22,9,8,12,1.6),6,-94.5,-32)
parts['30']=Pos(8,0,-96)*Rot(0,-90,0)*bolt(9,4,7.9,14,1.41)
parts['35']=Ym(hexhead(-10,10,19)-cyl(-11,1,6.3),-79,-38,-108)
parts['34']=Ym(bolt(19,8,6.1,38,1.95),-79,-62,-108)



def build():
    # drawn with the side cover at -Y, then mirrored to match the left-hand hub in the plate
    return {k: Compound(children=list(s.solids())).mirror(Plane.XZ) for k, s in parts.items()}


X = lambda step, v: [step, v, 0, 0]
Y = lambda step, v: [step, 0, v, 0]
SPEC = dict(
    title="Front geared hub", short="Geared hub", manual="tm-9-2320-280-24p-1", figure="142",
    fits="M998 series, basic and A1 trucks. Left front hub shown.",
    lede="The gearbox at each wheel. A small gear on top drives a bigger one below it, which slows the wheel, adds torque and lets the axle sit higher off the ground.",
    order="TM 9-2320-280-34, paragraph 9-6",
    steps=[
        "Assembled. Drag the slider to take it apart.",
        "Remove the eight capscrews and the side cover.",
        "Remove the four capscrews and the steering arm cover.",
        "Bend the lock tab away. Remove the retaining nut, key washer and washer.",
        "Lift the hub off the spindle.",
        "Remove the inner bearing, its spacer and the driven gear.",
        "Remove the outer spacer and outer bearing.",
        "Remove the retainer, shims, drive gear and its bearings.",
        "Remove the seals, plugs and small hardware.",
    ],
    items={
        "1": dict(name="Geared hub assembly, left", note="The whole hub, items 2 through 33. For the right side, cover 18 is swapped for cover 33."),
        "2": dict(name="Spindle seal", note="Keeps gear oil in where the spindle leaves the housing. Replaced every time the hub is opened."),
        "3": dict(name="Outer spindle bearing", note="The larger of the two tapered bearings the wheel end rides on."),
        "4": dict(name="Outer bearing spacer", note="Sits between the driven gear and the outer bearing."),
        "5": dict(name="Access plug", torque="8-13 lb-ft", note="Comes out to reach the capscrew that holds the half shaft in the hub."),
        "6": dict(name="Access plug washer", note="Goes under the access plug."),
        "7": dict(name="Hub housing (knuckle)", note="The casting that holds both gears. The upper and lower arms take the ball joints."),
        "8": dict(name="Retaining washer", note="Sits inside the shallow end of the drive gear. The half shaft capscrew goes through it."),
        "9": dict(name="Drive gear bearings", note="A matching pair, one at each end of the drive gear."),
        "10": dict(name="Drive gear", note="The half shaft slides into its splines and turns it. Replace it with item 29 as a matched set."),
        "11": dict(name="Input seal", note="Seals around the half shaft where it enters the hub. Replaced every time the hub is opened."),
        "12": dict(name="Shim gaskets", note="Added or removed to set drive gear end play at 0.001-0.006 in."),
        "13": dict(name="Drive gear retainer", note="Holds the drive gear and its inner bearing in place, and carries the input seal."),
        "14": dict(name="Retainer washers"),
        "15": dict(name="Retainer capscrews", torque="25-35 lb-ft"),
        "16": dict(name="Steering arm cover capscrews", torque="65 lb-ft"),
        "17": dict(name="Steering arm cover washers"),
        "18": dict(name="Steering arm cover, left", note="Closes the inner end of the spindle, and its arm is what the steering linkage pushes on."),
        "19": dict(name="Retaining nut", torque="40 lb-ft while turning the hub, then loosen and retighten to 23-27 lb-ft", note="Eight slots, so two lock tabs can be bent in."),
        "20": dict(name="Key washer (lock tabs)", note="Its tabs bend into the nut slots so the nut can't back off. Discarded at every teardown."),
        "21": dict(name="Washer", note="Sits between the key washer and the inner bearing."),
        "22": dict(name="Inner spindle bearing", note="The smaller of the two bearings the wheel end rides on."),
        "23": dict(name="Inner bearing spacer", note="Spaces the inner bearing off the driven gear."),
        "24": dict(name="Side cover", note="Opens the gear chamber. The driven gear comes out through here."),
        "25": dict(name="Side cover plug washer"),
        "26": dict(name="Side cover plug", note="Threads into the side cover."),
        "27": dict(name="Side cover capscrews", torque="8-13 lb-ft (TM -34) or 15 lb-ft (TM -20-2)", note="The two manuals give different torques."),
        "28": dict(name="Side cover washers"),
        "29": dict(name="Driven gear", note="Splined to the spindle, so it turns the wheel. Replace it with item 10 as a matched set."),
        "30": dict(name="Magnetic drain plug", note="Drains the hub. The magnet catches metal wear particles."),
        "31": dict(name="Wheel spindle", note="The output. The wheel bolts to its flange."),
        "32": dict(name="Wheel studs"),
        "33": dict(name="Steering arm cover, right", note="Used in place of item 18 on the right side."),
        "34": dict(name="Capscrew, lower arm", note="Listed with this figure but not as part of the hub assembly. One is shown here."),
        "35": dict(name="Nut, lower arm", note="Goes with item 34. One is shown here."),
    },
    moves={
        "27": Y(1, 325), "28": Y(1, 290), "26": Y(1, 325), "25": Y(1, 290), "24": Y(1, 250), "16": X(2, -345),
        "17": X(2, -300), "18": X(2, -240), "19": X(3, -182), "20": X(3, -160), "21": X(3, -142), "31": X(4, 290),
        "32": X(4, 222), "22b": X(5, -122), "22a": X(5, -92), "23": X(5, -66), "29": Y(5, 172), "3b": X(6, 116),
        "3a": X(6, 82), "4": X(6, 66), "15": X(7, -325), "14": X(7, -288), "13": X(7, -262), "12": X(7, -250),
        "11": X(7, -226), "9c": X(7, -226), "9d": X(7, -202), "10": X(7, -170), "9b": X(7, -140), "9a": X(7, -114),
        "8": X(7, -100), "2": X(8, 124), "5": X(8, 72), "6": X(8, 46), "30": [8, 0, 0, -42], "34": Y(8, 62),
        "35": Y(8, 34),
    },
    colors={"7": "olive", "24": "olive", "18": "olive", "13": "olive", "10": "hot", "29": "amber", "31": "steel", "2": "dark", "11": "dark", "12": "brass", "19": "slate", "20": "brass",
            "5": "slate", "26": "slate", "30": "slate"},
    how=[["The half shaft turns the small gear", "It slides into the splines of the drive gear (10), high up in the housing."],
         ["The small gear turns the big one", "The drive gear turns 1.92 times for each turn of the driven gear (29) below it."],
         ["The big gear turns the wheel", "It is splined to the spindle (31). The wheel turns slower than the half shaft, with more torque."],
         ["The axle line ends up higher", "The half shaft enters above the center of the wheel, so the differential can sit higher off the ground."]],
    basis=["The gears have 13 and 25 teeth because that gives the manual's 1.92:1 ratio. The real tooth counts have not been checked.",
           "Nearly all sizes are estimated from the drawings. Screw and thread sizes are printed. The housing casting is simplified."],
    cut=("y", -1, 0), view=[.5, 1, .45],
    spin=dict(note="Turn the gears", groups=[dict(keys=["10", "9b", "9d", "8"], axis="x", at=[0, 0, C], rate=-25 / 13),
                                              dict(keys=["29", "31", "32", "3b", "22b", "23", "4", "21", "20", "19"], axis="x", at=[0, 0, 0], rate=1)]),
    ghost=["7", "24"],
)
