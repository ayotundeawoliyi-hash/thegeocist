"""Acting drawings of the vodka cast: small bodies under big tilted heads, thick ink, ring eyes and gritted teeth, laced
side-view boots, cuffed hands with fingers, one prop each. Designs and outfits come from vodka_cast.py.
Run: python3 vodka_poses.py OUTDIR   -> <name>.png + lineup.png + faces.png"""
import os, sys, subprocess, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vodka_cast as C
from vodka_cast import W, INK, mix, ink, clean_shape, GOLD, line, gloss
import mstyle as M
S = 0.84            # body scale under the head
SKIN = "#F8F5FA"
HANDC = "#F0CDB6"; HL = "#8A5A48"
REND = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../dipper-short/chars2d/render_svg.js")


# ---------------------------------------------------------------- faces (head centre 0,0; radius 103)
def brows(d, c, l, r, t=11):
    for x, (y, a) in ((-42, l), (28, r)):
        dx, dy = 23 * math.cos(a), 23 * math.sin(a)
        d.add(f'<path d="M {x-dx:.1f},{y-dy:.1f} Q {x},{y-4} {x+dx:.1f},{y+dy:.1f}" fill="none" stroke="{INK}" stroke-width="{t+3}" stroke-linecap="round"/><path d="M {x-dx:.1f},{y-dy:.1f} Q {x},{y-4} {x+dx:.1f},{y+dy:.1f}" fill="none" stroke="{c}" stroke-width="{t-4}" stroke-linecap="round"/>')
def ring(d, x, y, r=20, p=5, px=0, py=0): d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" {ink(6)}/><circle cx="{x+px}" cy="{y+py}" r="{p}" fill="{INK}"/>')
def lid(d, x, y, slant=0, look=0, h=17):
    d.add(f'<path d="M {x-15+look},{y-slant*.4} L {x+15+look},{y+slant*.4} Q {x+14+look},{y+h} {x+look},{y+h} Q {x-14+look},{y+h} {x-15+look},{y-slant*.4} Z" fill="{INK}"/><path d="M {x-25},{y-slant} L {x+25},{y+slant}" {ink(6)}/>')
def teeth(d, x, y, w=62, h=32, tilt=0):
    cid = d.clip(f'<rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{h*.46}"/>')
    d.add(f'<g transform="rotate({tilt} {x} {y})"><rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{h*.46}" fill="#fff"/><g clip-path="url(#{cid})"><path d="M {x-w/2},{y} L {x+w/2},{y} ' + " ".join(f"M {x-w/2+k*w/5},{y-h/2} L {x-w/2+k*w/5},{y+h/2}" for k in range(1, 5)) + f'" {ink(2.8)}/></g><rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{h*.46}" fill="none" {ink(6)}/></g>')
def mouth_open(d, x, y, w=54, h=34, smile=True):
    p = f"M {x-w/2},{y-h*.35} Q {x},{y-h*.12} {x+w/2},{y-h*.45} Q {x+w*.42},{y+h*.62} {x},{y+h*.62} Q {x-w*.42},{y+h*.62} {x-w/2},{y-h*.35} Z"
    cid = d.clip(f'<path d="{p}"/>')
    d.add(f'<path d="{p}" fill="#5A1420"/><g clip-path="url(#{cid})"><ellipse cx="{x+3}" cy="{y+h*.62}" rx="{w*.3}" ry="{h*.38}" fill="#E8707A"/><path d="M {x-w/2},{y-h*.55} L {x+w/2},{y-h*.55} L {x+w/2},{y-h*.12} Q {x},{y+h*.08} {x-w/2},{y-h*.05} Z" fill="#fff"/></g><path d="{p}" fill="none" {ink(6)}/>')
def dots(d, pts, c, r=3.2): d.add(f'<g opacity=".8">' + "".join(f'<ellipse cx="{x}" cy="{y}" rx="{r*(1.25 if i%2 else .8):.1f}" ry="{r*(.8 if i%3 else 1.1):.1f}" fill="{c}"/>' for i, (x, y) in enumerate(pts)) + "</g>")
STUB = [(-58, 60), (-48, 74), (-34, 84), (44, 74), (54, 58), (30, 86), (-66, 46), (60, 44), (12, 92), (-14, 92)]
FREC = [(-70, 28), (-60, 36), (-76, 38), (56, 26), (66, 34), (50, 36)]


def face(d, kind, brow):
    if kind == "smug": brows(d, brow, (-42, .12), (-54, -.22)); lid(d, -42, -12, 2, 5); lid(d, 28, -14, -2, 5); mouth_open(d, -2, 66, 50, 30)
    elif kind == "grit": brows(d, brow, (-32, .42), (-32, -.42), 12); lid(d, -42, -8, 9); lid(d, 28, -8, -9); teeth(d, -6, 66, 52, 25, -4)
    elif kind == "strain":
        brows(d, brow, (-42, .3), (-42, -.3), 12)
        d.add(f'<path d="M -62,-24 L -32,-8 L -62,8 M 50,-24 L 20,-8 L 50,8" fill="none" {ink(7)}/>'); teeth(d, -6, 66, 54, 25, 3)
        d.add('<path d="M -92,-6 q -14,20 0,26 q 13,-6 0,-26 Z M 84,-26 q -12,18 0,24 q 12,-6 0,-24 Z" fill="#8FD0EE" ' + ink(4.5) + '/>')
    elif kind == "shock": brows(d, brow, (-54, -.2), (-54, .2)); ring(d, -42, -10); ring(d, 28, -10); d.add(f'<ellipse cx="-6" cy="70" rx="15" ry="20" fill="#5A1420" {ink(6)}/><ellipse cx="-6" cy="81" rx="8" ry="6" fill="#E8707A"/>')
    elif kind == "deadpan": brows(d, brow, (-38, 0), (-38, 0)); lid(d, -42, -12, 0, 6, 15); lid(d, 28, -12, 0, 6, 15); d.add(f'<path d="M -24,70 L 16,67" fill="none" {ink(6)}/>')
    elif kind == "laugh":
        brows(d, brow, (-46, -.15), (-46, .15)); d.add(f'<path d="M -62,-2 Q -42,-28 -22,-2 M 8,-2 Q 28,-28 48,-2" fill="none" {ink(7)}/>'); mouth_open(d, -6, 64, 60, 40)
    elif kind == "yuck":
        brows(d, brow, (-34, .35), (-52, -.3)); d.add(f'<path d="M -62,-20 L -30,-8 L -62,4" fill="none" {ink(7)}/>'); ring(d, 28, -10, 19, 6, -4, 4)
        d.add(f'<path d="M -34,66 Q -16,54 -4,66 T 26,60" fill="none" {ink(6)}/><path d="M -14,62 L 12,64 L 10,86 Q -2,100 -13,86 Z" fill="#E8707A" {ink(6)}/><path d="M -1,68 L -1,84" stroke="#A8404C" stroke-width="4"/>')


def stache(d, kind, c):
    if kind == "pencil": d.add(f'<path d="M -10,36 Q -26,32 -46,44 M -2,36 Q 14,32 34,42" fill="none" stroke="{c}" stroke-width="9" stroke-linecap="round"/>')
    elif kind == "bushy": clean_shape(d, "M -6,28 C -26,14 -58,24 -64,50 C -46,48 -26,52 -6,44 C 14,52 34,48 52,50 C 46,24 14,14 -6,28 Z", c, light=.3, dark=.25)
    elif kind == "walrus": clean_shape(d, "M -6,24 C -34,12 -66,28 -72,66 C -54,54 -28,56 -6,48 C 16,56 42,54 60,66 C 54,28 22,12 -6,24 Z", c, light=.3, dark=.25)
    elif kind == "curl": d.add(f'<path d="M -6,38 Q -34,56 -58,40 Q -70,28 -60,20 M -6,38 Q 22,56 46,40 Q 58,28 48,20" fill="none" stroke="{c}" stroke-width="10" stroke-linecap="round"/>')
    elif kind == "brush": clean_shape(d, "M -34,28 Q -6,18 22,28 L 26,48 Q -6,40 -38,48 Z", c, light=.3, dark=.25)


# ---------------------------------------------------------------- hands, arms, boots
def hand(d, x, y, a, kind="fist", cuff="#fff", flip=1):
    """a skin hand with separate fingers and a shirt cuff; a = the way the forearm points (deg, 0 = right)"""
    sk = d.lin([(0, mix(HANDC, "#ffffff", .35)), (1, mix(HANDC, "#C07A62", .35))], 0, 0, 0, 1)
    g = f'<g transform="translate({x},{y}) rotate({a}) scale({1.08},{flip*1.08})">'
    g += f'<path d="M -30,-15 L -12,-18 L -12,18 L -30,15 Z" fill="#fff" {ink(6)}/><path d="M -24,-15 L -24,15" stroke="{cuff}" stroke-width="5"/>'
    if kind == "fist":
        g += f'<path d="M -11,-15 Q 2,-24 16,-22 Q 31,-23 33,-14 Q 39,-9 36,-2 Q 39,5 34,10 Q 33,20 20,20 L -11,16 Z" fill="{sk}" {ink(6)}/>'
        g += f'<path d="M 34,-12 Q 22,-14 14,-10 M 36,-1 Q 22,-3 13,0 M 34,10 Q 22,8 14,10 M 14,-20 Q 8,-8 12,14" fill="none" stroke="{HL}" stroke-width="2.6" stroke-linecap="round"/><path d="M -2,-19 Q 14,-30 27,-24 Q 33,-19 26,-14 Q 14,-13 6,-6" fill="{sk}" {ink(5)}/>'
    elif kind == "point":
        g += f'<path d="M -11,-15 Q 4,-21 16,-18 L 54,-17 Q 62,-11 54,-5 L 30,-3 Q 36,2 32,8 Q 31,20 16,20 L -11,16 Z" fill="{sk}" {ink(6)}/><path d="M 30,-3 L 12,-3 M 32,8 Q 20,6 13,8 M 40,-15 L 40,-8" fill="none" stroke="{HL}" stroke-width="2.6" stroke-linecap="round"/><path d="M 0,8 Q 10,0 24,3" fill="none" {ink(4.5)}/>'
    elif kind == "open":
        for (fx, fy, r) in ((29, -20, -40), (38, -8, -14), (38, 5, 8), (31, 16, 30)): g += f'<rect x="{fx-20}" y="{fy-6}" width="34" height="12" rx="6" fill="{sk}" transform="rotate({r} {fx-14} {fy})" {ink(5.5)}/>'
        g += f'<path d="M -11,-15 Q 8,-24 20,-14 L 23,12 Q 12,21 -11,16 Z" fill="{sk}" {ink(5.5)}/><rect x="4" y="-12" width="19" height="22" fill="{mix(HANDC, "#ffffff", .1)}"/><path d="M 0,14 Q 8,34 20,34" fill="none" {ink(16)}/><path d="M 0,14 Q 8,34 20,34" fill="none" stroke="{HANDC}" stroke-width="9.5" stroke-linecap="round"/><path d="M 4,-4 Q 12,2 8,12" fill="none" stroke="{HL}" stroke-width="3"/>'
    d.add(g + "</g>")


def arm(d, p0, p1, p2, kind, cuff, flip=1):
    a = math.degrees(math.atan2(p2[1] - p1[1], p2[0] - p1[0])); ax, ay = p2
    r = math.radians(a); wx, wy = ax - 22 * math.cos(r), ay - 22 * math.sin(r)
    d.add(f'<path d="M {p0[0]},{p0[1]} Q {p1[0]},{p1[1]} {wx:.1f},{wy:.1f}" fill="none" {ink(15)}/>')
    hand(d, ax, ay, a, kind, cuff, flip)


def boot(d, x, y, c, dirn=1, rot=0, shadow=True):
    """a laced boot with depth: an open oval top, the toe coming at the viewer, a sole wrapping under it; (x, y) = the ankle"""
    out = "M -27,-30 C -27,-46 27,-46 27,-30 L 28,4 C 34,20 41,34 40,54 C 38,80 14,86 0,84 C -20,83 -31,70 -29,50 C -28,34 -27,20 -27,4 Z"
    top = "M -18,-23 C -10,-15 10,-15 18,-23 L 18,6 C 24,22 30,34 29,50 C 27,68 12,72 2,71 C -12,70 -20,60 -19,46 C -18,30 -18,18 -18,6 Z"
    dk, lt = mix(c, INK, .55), mix(c, "#ffffff", .4)
    g = d.lin([(0, dk), (.3, c), (.55, mix(c, "#ffffff", .2)), (1, dk)]); ball = d.rad([(0, lt), (.45, c), (1, dk)], .42, .3, .62); cid = d.clip(f'<path d="{top}"/>')
    sole = d.lin([(0, "#3A3440"), (.45, INK), (1, "#0E0C12")])
    if shadow: d.add(f'<ellipse cx="{x+8*dirn}" cy="{y+70}" rx="58" ry="19" fill="#241C38" opacity=".5" {d.blur(9)}/>')
    X = "".join(f'<path d="M -9,{k} L 10,{k+12} M 10,{k} L -9,{k+12}" stroke="{INK}" stroke-width="6" stroke-linecap="round" opacity=".55" transform="translate(1,2.5)"/><path d="M -9,{k} L 10,{k+12} M 10,{k} L -9,{k+12}" stroke="#F8E6C8" stroke-width="3.2" stroke-linecap="round"/>' for k in (-11, 1, 13, 25))
    d.add(f'<g transform="translate({x},{y}) rotate({rot}) scale({dirn},1)"><path d="{out}" fill="{sole}" {ink(5)}/><path d="{top}" fill="{g}"/><g clip-path="url(#{cid})"><ellipse cx="5" cy="50" rx="33" ry="30" fill="{ball}"/><path d="M -20,30 Q 4,20 28,32" fill="none" stroke="{dk}" stroke-width="7" opacity=".5" {d.blur(2)}/><path d="{top}" fill="none" stroke="{INK}" stroke-width="12" opacity=".45" {d.blur(5)}/></g>{X}'
          f'<path d="M 0,37 L -1,46" stroke="#F8E6C8" stroke-width="3" stroke-linecap="round"/><ellipse cx="9" cy="52" rx="8" ry="4.5" fill="#fff" opacity=".42" transform="rotate(24 9 52)" {d.blur(2)}/><path d="M -20,72 Q 0,83 26,74" fill="none" stroke="#6A6078" stroke-width="3" stroke-linecap="round" opacity=".8"/>'
          f'<ellipse cx="0" cy="-30" rx="18" ry="7.5" fill="{dk}"/><ellipse cx="0" cy="-32" rx="16" ry="5" fill="#0E0C12"/><path d="M -14,-26 Q 0,-20 14,-26" fill="none" stroke="{lt}" stroke-width="2.6" opacity=".7"/></g>')


def pipe(d, pts, c="#4FA3A0", w=24):
    p = f"M {pts[0][0]},{pts[0][1]} " + " ".join(f"Q {a[0]},{a[1]} {b[0]},{b[1]}" for a, b in zip(pts[1::2], pts[2::2]))
    d.add(f'<path d="{p}" fill="none" {ink(w+13)}/><path d="{p}" fill="none" stroke="{c}" stroke-width="{w}"/><path d="{p}" fill="none" stroke="{mix(c, "#ffffff", .5)}" stroke-width="5" transform="translate(-3,-6)"/>')


# ---------------------------------------------------------------- the body: a soft bent tube
def bend_at(y, top, bot, b): return b * math.sin(math.pi * max(0, min(1, (y - top) / (bot - top))))
def tube(top, bot, wt, wb, b, rt=40, rb=62):
    """a narrow bean: round top hidden by the head, almost straight sides, a full round bottom, the spine bent by b"""
    L, R, n = [], [], 90
    for k in range(n + 1):
        u = .5 - .5 * math.cos(math.pi * k / n); y = top + u * (bot - top); e = u * u * (3 - 2 * u); hw = (wt + (wb - wt) * e) / 2
        if y < top + rt: t = (top + rt - y) / rt; hw -= .7 * hw * (1 - math.sqrt(max(0, 1 - t * t)))
        if y > bot - rb: t = (y - bot + rb) / rb; hw -= .82 * hw * (1 - math.sqrt(max(0, 1 - t * t)))
        c = bend_at(y, top, bot, b); L.append(f"{c-hw:.1f},{y:.1f}"); R.append(f"{c+hw:.1f},{y:.1f}")
    return "M " + " L ".join(L + R[::-1]) + " Z"
def bent_fit(d, q, top, bot):
    """the outfit, squeezed to the tube, turned a little and bent along the spine in thin slices"""
    k = len(d.body); q["fit"](d, top, bot); art = "".join(d.body[k:]); del d.body[k:]; g = d.uid("fit")
    d.defs.append(f'<g id="{g}"><g transform="translate({q["turn"]},0) scale({q["sq"]},1)">{art}</g></g>')
    y = top - 20
    while y < bot + 30:
        c = d.clip(f'<rect x="-260" y="{y}" width="520" height="3.8"/>'); d.add(f'<g transform="translate({bend_at(y+1.5, top, bot, q["bend"]):.2f},0)"><g clip-path="url(#{c})"><use href="#{g}"/></g></g>'); y += 3


# ---------------------------------------------------------------- the cast
#   coat, outfit, widths, hat, hat-behind, face, brow, stache kind+colour, marks, head (dx, dy, tilt), body lean, boots, legs
P = {
    "planner": dict(coat="#7E2430", fit=C.leather, w=(122, 158), bot=330, bend=-15, sq=.77, turn=-7, hat=C.swim_cap, face="smug", brow="#2A2028", st=("pencil", "#2A2028"), marks=("F", "#D99A8A"), head=(6, 0, 7), lean=-3, boots="#8A5A30", cuff="#C9CED6",
                    legs=[((-32, 0), (-52, 72), -1), ((30, 0), (44, 72), 1)]),
    "partner": dict(coat="#EFE3C6", fit=C.waders, w=(158, 212), bot=322, bend=20, sq=.74, turn=-8, hat=lambda d: W.beanie(d, "#E8702A", band="#F2934E", pom=True), face="strain", brow="#B5562A", st=("bushy", "#C4622A"), marks=("S", "#C98A6A"), head=(-20, 6, -12), lean=7, boots="#5C7A3E", cuff="#EFE3C6",
                    legs=[((-36, 0), (-70, 68), -1), ((44, 0), (88, 50), 1)]),
    "guard": dict(coat="#4E617E", fit=C.greatcoat, w=(130, 164), bot=346, bend=-10, sq=.75, turn=-8, hat=C.guard_hat, face="grit", brow="#4A3A30", st=("walrus", "#5A4638"), marks=None, head=(-14, 2, -6), lean=3, boots="#2B2A30", cuff="#3E8A5A",
                  legs=[((-34, 0), (-56, 66), -1), ((34, 0), (52, 66), 1)]),
    "brother": dict(coat="#F4EFE2", fit=C.braces, w=(134, 180), bot=326, bend=-12, sq=.76, turn=-6, hat=lambda d: W.bald(d, "#6A4A30"), face="deadpan", brow="#6A4A30", st=("brush", "#6A4A30"), marks=("S", "#A9A0A8"), head=(0, 4, 4), lean=0, boots="#7A4A28", cuff="#F4EFE2",
                    legs=[((-34, 0), (-44, 72), -1), ((34, 0), (44, 72), 1)]),
    "customer": dict(coat="#6E3A92", fit=C.waistcoat, w=(116, 148), bot=332, bend=17, sq=.76, turn=-8, hat=C.slick, face="yuck", brow="#2A2028", st=("curl", "#2A2028"), marks=None, head=(-16, 2, -10), lean=6, boots="#3A2A44", cuff="#FBF7EC",
                     legs=[((-30, 0), (-34, 72), -1), ((30, 0), (62, 66), 1)]),
}


def head(d, q, fkind):
    d.add('<g>'); cid = d.clip('<ellipse cx="0" cy="0" rx="106" ry="102"/>')
    d.add(f'<g clip-path="url(#{cid})"><ellipse cx="0" cy="0" rx="106" ry="102" fill="{SKIN}"/><ellipse cx="0" cy="0" rx="108" ry="104" fill="none" stroke="#9A8FC0" stroke-width="40" opacity=".62" {d.blur(14)}/><ellipse cx="-16" cy="-12" rx="112" ry="108" fill="none" stroke="#7E74A0" stroke-width="26" opacity=".45" {d.blur(9)}/><path d="M -110,-60 Q 0,-20 110,-60 L 110,-120 L -110,-120 Z" fill="#8F86A8" opacity=".35" {d.blur(9)}/>')
    if fkind == "yuck": d.add(f'<ellipse cx="0" cy="50" rx="110" ry="60" fill="#A9D08A" opacity=".55" {d.blur(14)}/>')
    if fkind == "strain": d.add(f'<ellipse cx="0" cy="20" rx="110" ry="70" fill="#F08A7A" opacity=".38" {d.blur(14)}/>')
    d.add(f'</g><ellipse cx="0" cy="0" rx="106" ry="102" fill="none" {ink(11.5)}/>')
    if q["marks"]: dots(d, FREC if q["marks"][0] == "F" else STUB, q["marks"][1])
    dy = {"#7E2430": 11, "#EFE3C6": 9, "#4E617E": 9}.get(q["coat"], 0)
    d.add(f'<g transform="translate(0,{dy}) scale(.96)">'); face(d, fkind, q["brow"]); stache(d, *q["st"]); d.add("</g>")
    if q["fit"] is C.braces: d.add(f'<g fill="none"><circle cx="-42" cy="-8" r="30" {ink(7)}/><circle cx="28" cy="-8" r="30" {ink(7)}/><path d="M -12,-10 Q -7,-16 -2,-10 M 58,-12 L 98,-20 M -72,-12 L -98,-18" {ink(7)}/><path d="M -58,-20 L -48,-30 M 12,-20 L 22,-30" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>')
    d.add(f'<g transform="translate(0,{-12 if q["hat"] is C.swim_cap else -6 if q["hat"] in (C.slick, C.guard_hat) else -12 if q["hat"] is not P["brother"]["hat"] else -4}) scale({1.17 if q["hat"] is C.swim_cap else 1.0 if q["hat"] is C.slick else 1.04 if q["hat"] is C.guard_hat else 1.1 if q["hat"] is not P["brother"]["hat"] else 1.04})">'); q["hat"](d); d.add('</g></g>')


def draw(n, fkind=None, only_head=False):
    q = P[n]; d = M.Doc(n + (fkind or ""), seed=9); d.vb = (-310, -235, 620, 775) if not only_head else (-150, -215, 300, 340)
    d.clean = False; d.defs[0] = d.defs[0].replace('scale="3.2"', 'scale="0.9"')
    if only_head: head(d, q, fkind); return d
    top, bot = 90, q["bot"]; wt, wb = q["w"]; hy = top + (bot - top) * S
    for (hx, _), (fx, fy), t in q["legs"]:
        x0, y0 = hx * .68, hy - 4; x1, y1 = fx * .86, hy + fy + 62
        lift = n == "partner" and t == 1; rot = -22 if lift else -3 * t; a = math.radians(rot)
        boot(d, x1, y1, q["boots"], t, rot, not lift); ex, ey = x1 + 29 * math.sin(a), y1 - 29 * math.cos(a)   # the leg drops into the boot's opening
        d.add(f'<path d="M {x0:.1f},{y0:.1f} C {x0+t*3:.1f},{y0+34:.1f} {ex+34*math.sin(a):.1f},{ey-34*math.cos(a):.1f} {ex:.1f},{ey:.1f}" fill="none" {ink(13)}/>')
    front = []
    # arms behind the body
    d.add(f'<g transform="rotate({q["lean"]} 0 {hy}) translate(0,{top}) scale({S}) translate(0,{-top})">')
    path = tube(top, bot, wt, wb, q["bend"]); d.add(f'<path d="{path}" fill="{INK}" {ink(17)} transform="translate(-4,3)"/>')
    M.painted(d, path, q["coat"], rim="#E4ECF8", rim_op=.3, inner=lambda d: bent_fit(d, q, top, bot))
    cid = d.clip(f'<path d="{path}"/>'); d.defs.append(f'<filter id="{d.cid}_cloth" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.55 0.18" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .08  0 0 0 0 .06  0 0 0 0 .1  1.6 0 0 0 -.62"/></filter><filter id="{d.cid}_worn" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .96  0 0 0 0 .9  0 2.4 0 0 -1.15"/></filter>')
    d.add(f'<g clip-path="url(#{cid})"><rect x="-200" y="60" width="400" height="340" filter="url(#{d.cid}_cloth)" opacity=".5"/><rect x="-200" y="60" width="400" height="340" filter="url(#{d.cid}_worn)" opacity=".12"/><ellipse cx="0" cy="{top-6}" rx="{wt*.62}" ry="52" fill="{INK}" opacity=".5" {d.blur(9)}/></g>')
    rc = d.clip('<path d="M 6,120 L 300,120 L 300,420 L 20,420 Z"/>')   # the crisp white edge light on the lit side
    d.add(f'<g clip-path="url(#{cid})"><g clip-path="url(#{rc})"><path d="{path}" fill="none" stroke="#FBF6EA" stroke-width="26" opacity=".92"/></g></g>')
    d.add(f'<path d="{path}" fill="none" {ink(14.5)}/></g>')
    if n == "planner": arm(d, (-34, 142), (-164, 190), (-168, 56), "point", q["cuff"])
    if n == "guard": arm(d, (40, 140), (150, 170), (62, 212), "fist", q["cuff"], -1)
    if n == "customer": arm(d, (38, 142), (134, 168), (146, 70), "open", q["cuff"], -1)
    if n == "planner":   # the pipe's end on his shoulder, fist round it
        pipe(d, [(120, 330), (190, 260), (128, 196), (90, 130), (150, 60)]); d.add(f'<ellipse cx="152" cy="54" rx="21" ry="12" transform="rotate(20 152 54)" fill="#1F4746" {ink(7)}/>')
        arm(d, (30, 146), (44, 214), (120, 178), "fist", q["cuff"])
    if n == "partner":
        pipe(d, [(-262, 56), (-180, 130), (-80, 180), (20, 230), (110, 226), (190, 222), (262, 168)], w=30); d.add(f'<ellipse cx="-264" cy="54" rx="13" ry="22" transform="rotate(42 -264 54)" fill="#1F4746" {ink(7)}/><ellipse cx="264" cy="167" rx="13" ry="22" transform="rotate(-37 264 167)" fill="#1F4746" {ink(7)}/>')
        for x, y in ((-172, 122), (176, 212)): d.add(f'<path d="M {x-12},{y-24} L {x+8},{y+26} M {x+2},{y-26} L {x+22},{y+22}" {ink(14)}/><path d="M {x-12},{y-24} L {x+8},{y+26} M {x+2},{y-26} L {x+22},{y+22}" stroke="#D9A24A" stroke-width="7"/>')
        arm(d, (-46, 136), (-150, 200), (-96, 172), "fist", q["cuff"], -1); arm(d, (52, 138), (160, 166), (92, 226), "fist", q["cuff"], -1)
    if n == "guard":
        bm = d.lin([(0, "#FFF3C0"), (1, "#FFE9A0")]); d.add(f'<path d="M -190,132 L -290,96 L -290,212 L -190,174 Z" fill="{bm}" opacity=".55" {d.blur(5)}/>')
        d.add(f'<rect x="-168" y="140" width="76" height="24" rx="6" fill="#3A3D44" {ink(7)}/><path d="M -168,136 L -196,126 L -196,178 L -168,168 Z" fill="#C8352B" {ink(7)}/>')
        arm(d, (-24, 146), (-46, 206), (-122, 158), "fist", q["cuff"], -1)
    if n == "brother":   # a mug in one hand, the other on his hip
        arm(d, (-38, 140), (-156, 176), (-62, 222), "fist", q["cuff"]); arm(d, (34, 144), (110, 226), (112, 142), "fist", q["cuff"])
        d.add(f'<path d="M 100,82 L 154,82 L 150,136 L 104,136 Z" fill="#C8352B" {ink(8)}/><path d="M 154,92 q 28,2 24,20 q -4,16 -27,14" fill="none" {ink(9)}/><ellipse cx="127" cy="83" rx="26" ry="7" fill="#4A2A1A" {ink(5)}/><path d="M 116,66 q -10,-14 0,-26 q 8,-12 0,-22 M 138,66 q -10,-14 0,-26" fill="none" stroke="#B9B4C6" stroke-width="7" stroke-linecap="round"/>')
    if n == "customer":
        d.add(f'<path d="M -176,104 L -120,104 L -128,158 L -168,158 Z" fill="#DCEFF6" fill-opacity=".85" {ink(7)}/><path d="M -172,126 L -124,126 L -130,154 L -166,154 Z" fill="#EADFA0"/><path d="M -168,110 L -164,146" stroke="#fff" stroke-width="6"/>')
        arm(d, (-22, 146), (-50, 226), (-140, 172), "fist", q["cuff"], -1)
        d.add('<path d="M -184,84 l -14,-16 M -148,82 l 0,-22 M -114,86 l 12,-16" stroke="#7FA64E" stroke-width="7" stroke-linecap="round"/>')
    hx, hy2, t = q["head"]; d.add(f'<g transform="translate({hx},{hy2+16}) rotate({t} 0 90) scale(.9)">'); head(d, q, fkind or q["face"]); d.add('</g>')
    return d


if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); args = []
    F = ["smug", "shock", "grit", "laugh", "strain"]
    jobs = [(n, draw(n)) for n in P] + [(f"f_{k}", draw("planner", f, True)) for k, f in enumerate(F)]
    for n, d in jobs: open(f"{out}/{n}.svg", "w").write(d.svg()); args += [f"{out}/{n}.svg", f"{out}/{n}.png"]
    subprocess.run(["node", REND, "1.5"] + args, check=True)
    from PIL import Image
    def sheet(names, fn, h, bg):
        im = [Image.open(f"{out}/{n}.png").convert("RGBA") for n in names]; im = [i.resize((round(i.width * h / i.height), h)) for i in im]
        s = Image.new("RGBA", (sum(i.width for i in im), h), bg); x = 0
        for i in im: s.alpha_composite(i, (x, 0)); x += i.width
        s.convert("RGB").save(f"{out}/{fn}")
    sheet(list(P), "lineup.png", 800, "#E9D9B8"); sheet([f"f_{k}" for k in range(5)], "faces.png", 480, "#E9D9B8"); print("done")
