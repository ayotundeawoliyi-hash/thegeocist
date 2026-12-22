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
    for x, (y, a) in ((-42, l), (31, r)):
        dx, dy = 22 * math.cos(a), 22 * math.sin(a)
        d.add(f'<path d="M {x-dx:.1f},{y-dy:.1f} Q {x},{y-3} {x+dx:.1f},{y+dy:.1f}" fill="none" stroke="{mix(c, INK, .45)}" stroke-width="{t*.8:.1f}" stroke-linecap="round"/>')
FI = "#2A1C22"
def fl(w): return f'stroke="{FI}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'
def ring(d, x, y, r=21, p=4.6, px=0, py=0): d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" {fl(4.6)}/><circle cx="{x+px}" cy="{y+py}" r="{p}" fill="{FI}"/>')
def lid(d, x, y, slant=0, look=0, h=27):
    """a bold flat lid with a tall drop of a pupil hanging from it; both pupils sit to the same side, so the look has a direction"""
    a = math.degrees(math.atan2(slant, 25)); o = 2 + look * .5
    d.add(f'<g transform="translate({x},{y}) rotate({a:.1f})"><path d="M {o-14.5},0 L {o+14.5},0 C {o+15},12 {o+10},{h} {o+1},{h} C {o-9},{h} {o-15},12 {o-14.5},0 Z" fill="{FI}"/><path d="M -28,0 L 28,-1" {fl(8)}/></g>')
def teeth(d, x, y, w=62, h=32, tilt=0):
    cid = d.clip(f'<rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{h*.46}"/>')
    d.add(f'<g transform="rotate({tilt} {x} {y})"><rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{h*.46}" fill="#fff"/><g clip-path="url(#{cid})"><path d="M {x-w/2},{y} L {x+w/2},{y} ' + " ".join(f"M {x-w/2+k*w/5},{y-h/2} L {x-w/2+k*w/5},{y+h/2}" for k in range(1, 5)) + f'" {ink(2.8)}/></g><rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{h*.46}" fill="none" {fl(4.6)}/></g>')
def mouth_open(d, x, y, w=54, h=34, smile=True):
    p = f"M {x-w/2},{y-h*.35} Q {x},{y-h*.12} {x+w/2},{y-h*.45} Q {x+w*.42},{y+h*.62} {x},{y+h*.62} Q {x-w*.42},{y+h*.62} {x-w/2},{y-h*.35} Z"
    cid = d.clip(f'<path d="{p}"/>')
    d.add(f'<path d="{p}" fill="#5A1420"/><g clip-path="url(#{cid})"><ellipse cx="{x+3}" cy="{y+h*.62}" rx="{w*.3}" ry="{h*.38}" fill="#E8707A"/><path d="M {x-w/2},{y-h*.55} L {x+w/2},{y-h*.55} L {x+w/2},{y-h*.12} Q {x},{y+h*.08} {x-w/2},{y-h*.05} Z" fill="#fff"/></g><path d="{p}" fill="none" {fl(4.6)}/>')
def dots(d, pts, c, r=3.2): d.add(f'<g opacity=".95">' + "".join(f'<ellipse cx="{x}" cy="{y}" rx="{r*(1.25 if i%2 else .8):.1f}" ry="{r*(.8 if i%3 else 1.1):.1f}" fill="{c}"/>' for i, (x, y) in enumerate(pts)) + "</g>")
STUB = [(-58, 60), (-48, 74), (-34, 84), (44, 74), (54, 58), (30, 86), (-66, 46), (60, 44), (12, 92), (-14, 92)]
FREC = [(-80, 24), (-72, 23), (-66, 31), (-76, 34), (-57, 30), (-78, 42), (62, 12), (70, 16), (66, 23), (77, 11), (75, 24), (84, 18)]


def face(d, kind, brow):
    if kind == "smug": lid(d, -42, -12, 2.2, 4, 28); lid(d, 31, -15, -3.4, 4, 28); d.add('<g transform="rotate(-7 0 64)">'); mouth_open(d, 2, 64, 66, 36); d.add("</g>")
    elif kind == "grit": brows(d, brow, (-32, .42), (-32, -.42), 12); lid(d, -42, -8, 9); lid(d, 31, -8, -9); teeth(d, -6, 67, 60, 27, -4)
    elif kind == "strain":
        brows(d, brow, (-42, .3), (-42, -.3), 12)
        d.add(f'<path d="M -66,-25 L -28,-8 L -66,9 M 56,-25 L 18,-8 L 56,9" fill="none" {fl(8)}/>'); teeth(d, -6, 68, 62, 27, 3)
        d.add('<path d="M -92,-6 q -14,20 0,26 q 13,-6 0,-26 Z M 84,-26 q -12,18 0,24 q 12,-6 0,-24 Z" fill="#8FD0EE" ' + ink(4.5) + '/>')
    elif kind == "shock": brows(d, brow, (-54, -.2), (-54, .2)); ring(d, -42, -10); ring(d, 31, -10); d.add(f'<ellipse cx="-6" cy="70" rx="15" ry="20" fill="#5A1420" {fl(4.6)}/><ellipse cx="-6" cy="81" rx="8" ry="6" fill="#E8707A"/>')
    elif kind == "deadpan": brows(d, brow, (-38, 0), (-38, 0)); lid(d, -42, -12, 0, 4, 21); lid(d, 31, -12, 0, 4, 21); d.add(f'<path d="M -24,70 L 16,67" fill="none" {fl(4.6)}/>')
    elif kind == "laugh":
        brows(d, brow, (-46, -.15), (-46, .15)); d.add(f'<path d="M -66,-2 Q -43,-42 -20,-2 M 8,-2 Q 31,-42 54,-2" fill="none" {fl(8)}/>'); mouth_open(d, -4, 62, 68, 42)
    elif kind == "yuck":
        brows(d, brow, (-34, .35), (-52, -.3)); d.add(f'<path d="M -66,-23 L -28,-8 L -66,7" fill="none" {fl(8)}/>'); ring(d, 31, -10, 19, 6, -4, 4)
        d.add(f'<path d="M -34,66 Q -16,54 -4,66 T 26,60" fill="none" {fl(4.6)}/><path d="M -14,62 L 12,64 L 10,86 Q -2,100 -13,86 Z" fill="#E8707A" {fl(4.6)}/><path d="M -1,68 L -1,84" stroke="#A8404C" stroke-width="4"/>')


def stache(d, kind, c):
    c = mix(c, INK, .18 if c.startswith("#C") else .45)
    P_ = {"pencil": "M -5,36 C -16,26 -34,30 -46,44 C -32,40 -18,42 -5,39 C 6,41 20,38 34,40 C 24,27 6,25 -5,36 Z",
          "bushy": "M -5,30 C -24,16 -50,24 -60,52 C -44,46 -24,50 -5,45 C 14,50 34,45 50,49 C 41,21 14,15 -5,30 Z",
          "walrus": "M -5,28 C -28,15 -56,26 -66,62 C -50,52 -26,52 -5,47 C 16,52 40,50 57,60 C 48,24 18,14 -5,28 Z",
          "curl": "M -5,40 C -22,30 -36,46 -50,40 C -60,35 -60,24 -52,20 C -70,18 -72,42 -56,50 C -36,58 -18,54 -5,46 C 8,54 26,57 46,48 C 62,40 60,17 42,19 C 50,24 50,35 40,39 C 26,45 12,30 -5,40 Z",
          "brush": "M -30,30 Q -5,20 20,30 L 24,47 Q -5,40 -34,48 Z"}[kind]
    g = d.lin([(0, mix(c, "#ffffff", .1)), (1, mix(c, INK, .35))], 0, 0, 1, 1)
    d.add(f'<g transform="rotate(-4 -5 40)"><path d="{P_}" fill="{g}" stroke="{mix(c, INK, .5)}" stroke-width="2.4" stroke-linejoin="round"/></g>')


# ---------------------------------------------------------------- hands, arms, boots
OPT = {"hands": "ball", "stache": True, "goggles": True}
def hand(d, x, y, a, kind="fist", cuff="#fff", flip=1):
    if OPT["hands"] == "skin":   # a soft mitten fist with a white cuff
        sk = d.lin([(0, "#FBE0CC"), (1, "#D9A488")], 0, 0, 0, 1); f = -1 if 90 < abs(a) else 1
        d.add(f'<g transform="translate({x},{y}) rotate({a:.1f}) scale(1.05,{1.05*f})"><path d="M -31,-16 L -15,-19 L -15,19 L -31,16 Z" fill="#fff" {ink(7)}/><path d="M -13,-16 C 0,-25 20,-25 28,-15 C 35,-6 34,10 26,17 C 16,24 -2,21 -13,16 Z" fill="{sk}" {ink(7)}/><path d="M 29,-7 L 18,-6 M 31,2 L 19,3 M 27,11 L 18,11" stroke="#8A5444" stroke-width="3" stroke-linecap="round"/><path d="M -4,-17 C 6,-14 12,-8 8,0" fill="none" stroke="#8A5444" stroke-width="3" stroke-linecap="round"/></g>'); return
    """a solid black ball with a faint soft light so it reads round"""
    d.add(f'<circle cx="{x}" cy="{y}" r="20" fill="{INK}"/><ellipse cx="{x-7}" cy="{y-9}" rx="7" ry="5" fill="#8A8298" opacity=".45" {d.blur(2)}/>')


def arm(d, p0, p1, p2, kind, cuff, flip=1):
    a = math.degrees(math.atan2(p2[1] - p1[1], p2[0] - p1[0])); ax, ay = p2
    r = math.radians(a); wx, wy = ax, ay
    mx, my = (p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2; e = (mx + (p1[0] - mx) * .74, my + (p1[1] - my) * .74)
    def tow(q, k=20): L = math.hypot(q[0] - e[0], q[1] - e[1]) or 1; k = min(k, L * .45); return f"{e[0]+(q[0]-e[0])*k/L:.1f},{e[1]+(q[1]-e[1])*k/L:.1f}"
    d.add(f'<path d="M {p0[0]},{p0[1]} L {tow(p0)} Q {e[0]:.1f},{e[1]:.1f} {tow(p2)} L {wx:.1f},{wy:.1f}" fill="none" {ink(13)}/>')
    hand(d, ax, ay, a, kind, cuff, flip)


def boot(d, x, y, c, dirn=1, rot=0, shadow=True):
    """a slim laced boot seen from the front and above: an even black border, an oval top showing the lining, a flat
    leather front with one soft shade, thin crossed laces, the toe drifting outward; (x, y) = the ankle"""
    out = "M -20,-19 C -20,-30 20,-30 20,-19 L 21,12 C 24,22 25,36 23,48 C 20,66 11,79 0,82 C -9,84 -20,82 -27,75 C -33,69 -33,58 -30,44 C -28,34 -22,24 -21,14 Z"
    top = "M -14,-7 Q 0,-1 14,-7 L 15.5,14 C 17,26 16,38 12,50 C 8,62 0,70 -9,71 C -18,71 -24,65 -23.5,56 C -23,44 -19,32 -15,20 Z"
    dk, lt = mix(c, INK, .4), mix(c, "#ffffff", .16); g = d.lin([(0, lt), (.55, c), (1, dk)], .2, 0, .9, 1)
    if shadow: d.add(f'<ellipse cx="{x-4*dirn}" cy="{y+56}" rx="46" ry="17" fill="#120C20" opacity=".72" {d.blur(9)}/>')
    X = "".join(f'<path d="M {-7+o},{k} L {8+o},{k+11} M {8+o},{k} L {-7+o},{k+11}" stroke="#F6DFC0" stroke-width="2.7" stroke-linecap="round"/>' for k, o in ((-2, 0), (9, 0), (20, -1), (31, -2.5)))
    d.add(f'<g transform="translate({x},{y}) rotate({rot}) scale({-dirn*.86},.86)"><path d="{out}" fill="{INK}" {ink(3)}/><path d="{top}" fill="{g}" stroke="{g}" stroke-width="5" stroke-linejoin="round"/>{X}<path d="M -3,43 L -7,53" stroke="{mix(c, "#F6DFC0", .55)}" stroke-width="2.7" stroke-linecap="round"/><ellipse cx="0" cy="-14" rx="11" ry="4.6" fill="{mix(c, INK, .25)}"/></g>')


def pipe(d, pts, c="#4FA3A0", w=24):
    p = f"M {pts[0][0]},{pts[0][1]} " + " ".join(f"Q {a[0]},{a[1]} {b[0]},{b[1]}" for a, b in zip(pts[1::2], pts[2::2]))
    d.add(f'<path d="{p}" fill="none" {ink(w+13)}/><path d="{p}" fill="none" stroke="{c}" stroke-width="{w}"/><path d="{p}" fill="none" stroke="{mix(c, "#ffffff", .5)}" stroke-width="5" transform="translate(-3,-6)"/>')


# ---------------------------------------------------------------- the body: a soft bent tube
def bend_at(y, top, bot, b): return b * math.sin(math.pi * max(0, min(1, (y - top) / (bot - top))))
def tube(top, bot, wt, wb, b, rt=40, rb=66):
    """a narrow bean: round top hidden by the head, almost straight sides, a full round bottom, the spine bent by b"""
    L, R, n = [], [], 90
    for k in range(n + 1):
        u = .5 - .5 * math.cos(math.pi * k / n); y = top + u * (bot - top); e = u * u * (3 - 2 * u); hw = (wt + (wb - wt) * e) / 2
        if y < top + rt: t = (top + rt - y) / rt; hw -= .7 * hw * (1 - math.sqrt(max(0, 1 - t * t)))
        if y > bot - rb: t = (y - bot + rb) / rb; hw -= .74 * hw * (1 - math.sqrt(max(0, 1 - t * t)))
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
    "planner": dict(coat="#7E2430", fit=C.leather, w=(122, 164), bot=346, bend=0, sq=.88, turn=-15, hat=C.swim_cap, face="smug", brow="#2A2028", st=("pencil", "#2A2028"), marks=("F", "#D98A52"), head=(3, 0, 6), lean=0, boots="#7C4628", cuff="#C9CED6",
                    legs=[((-32, 0), (-52, 72), -1), ((30, 0), (44, 72), 1)]),
    "partner": dict(coat="#EFE3C6", fit=C.waders, w=(162, 222), bot=338, bend=0, sq=.86, turn=-8, hat=lambda d: W.beanie(d, "#E8702A", band="#F2934E", pom=True), face="strain", brow="#B5562A", st=("bushy", "#C4622A"), marks=("S", "#C98A6A"), head=(-8, 4, -9), lean=0, boots="#5C7A3E", cuff="#EFE3C6",
                    legs=[((-36, 0), (-70, 68), -1), ((44, 0), (88, 50), 1)]),
    "guard": dict(coat="#4E617E", fit=C.greatcoat, w=(132, 174), bot=358, bend=0, sq=.86, turn=-8, hat=C.guard_hat, face="grit", brow="#4A3A30", st=("walrus", "#5A4638"), marks=None, head=(-6, 2, -5), lean=0, boots="#4A4854", cuff="#3E8A5A",
                  legs=[((-34, 0), (-56, 66), -1), ((34, 0), (52, 66), 1)]),
    "brother": dict(coat="#F4EFE2", fit=C.braces, w=(136, 186), bot=340, bend=0, sq=.84, turn=-6, hat=lambda d: W.bald(d, "#6A4A30"), face="deadpan", brow="#6A4A30", st=("brush", "#6A4A30"), marks=("S", "#A9A0A8"), head=(0, 4, 4), lean=0, boots="#7A4A28", cuff="#F4EFE2",
                    legs=[((-34, 0), (-44, 72), -1), ((34, 0), (44, 72), 1)]),
    "customer": dict(coat="#6E3A92", fit=C.waistcoat, w=(114, 154), bot=348, bend=0, sq=.86, turn=-8, hat=C.slick, face="yuck", brow="#2A2028", st=("curl", "#2A2028"), marks=None, head=(-6, 2, -8), lean=0, boots="#5A3F6C", cuff="#FBF7EC",
                     legs=[((-30, 0), (-34, 72), -1), ((30, 0), (62, 66), 1)]),
}


def head(d, q, fkind):
    d.add('<g>'); cid = d.clip('<ellipse cx="0" cy="0" rx="106" ry="102"/>')
    d.add(f'<g clip-path="url(#{cid})"><ellipse cx="0" cy="0" rx="106" ry="102" fill="{SKIN}"/><ellipse cx="0" cy="0" rx="108" ry="104" fill="none" stroke="#9A8FC0" stroke-width="40" opacity=".62" {d.blur(14)}/><ellipse cx="-16" cy="-12" rx="112" ry="108" fill="none" stroke="#7E74A0" stroke-width="26" opacity=".3" {d.blur(9)}/><rect x="-120" y="-120" width="240" height="240" fill="{d.lin([(0, "#FFE9C4"), (.42, "#FFFDF8"), (1, "#C9BEEA")], 0, .1, 1, .8)}" opacity=".55"/><path d="M -110,-60 Q 0,-20 110,-60 L 110,-120 L -110,-120 Z" fill="#8F86A8" opacity=".35" {d.blur(9)}/>')
    if fkind == "yuck": d.add(f'<ellipse cx="0" cy="50" rx="110" ry="60" fill="#A9D08A" opacity=".55" {d.blur(14)}/>')
    if fkind == "strain": d.add(f'<ellipse cx="0" cy="20" rx="110" ry="70" fill="#F08A7A" opacity=".38" {d.blur(14)}/>')
    d.add(f'</g><ellipse cx="0" cy="0" rx="106" ry="102" fill="none" {ink(10.5)}/>')
    if q["marks"] and q["marks"][0] == "F": d.add(f'<ellipse cx="-62" cy="52" rx="13" ry="9" fill="#6E6680" opacity=".4" {d.blur(5)}/>')
    if q["marks"]: dots(d, FREC if q["marks"][0] == "F" else STUB, q["marks"][1] if q["marks"][0] == "F" else "#6A5A60", 3.2 if q["marks"][0] == "F" else 2.1)
    dy = {"#7E2430": -5, "#EFE3C6": 8, "#4E617E": 9}.get(q["coat"], 0)
    d.add(f'<g transform="translate(0,{dy}) scale({(.86 if OPT["stache"] else .98) if q["hat"] is C.swim_cap else .92})">'); face(d, fkind, q["brow"]); stache(d, *q["st"]) if OPT["stache"] else None; d.add("</g>")
    if q["fit"] is C.braces: d.add(f'<g fill="none"><circle cx="-39" cy="-8" r="31" {ink(5)}/><circle cx="31" cy="-8" r="31" {ink(5)}/><path d="M -8,-10 Q -4,-15 0,-10 M 62,-12 L 100,-18 M -73,-12 L -98,-18" {ink(5.5)}/><path d="M -58,-20 L -48,-30 M 15,-20 L 25,-30" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>')
    d.add(f'<g transform="translate(0,{-12 if q["hat"] is C.swim_cap else -6 if q["hat"] in (C.slick, C.guard_hat) else -12 if q["hat"] is not P["brother"]["hat"] else -4}) scale({1.17 if q["hat"] is C.swim_cap else 1.0 if q["hat"] is C.slick else 1.04 if q["hat"] is C.guard_hat else 1.1 if q["hat"] is not P["brother"]["hat"] else 1.04})">'); C.GOGGLES = OPT["goggles"]; q["hat"](d); d.add('</g></g>')


def draw(n, fkind=None, only_head=False):
    q = P[n]; d = M.Doc(n + (fkind or ""), seed=9); d.vb = (-310, -235, 620, 815) if not only_head else (-150, -215, 300, 340)
    d.clean = False; d.defs[0] = d.defs[0].replace('scale="3.2"', 'scale="0.9"')
    if only_head: head(d, q, fkind); return d
    top, bot = 90, q["bot"]; wt, wb = q["w"]; hy = top + (bot - top) * S
    for (hx, _), (fx, fy), t in q["legs"]:
        x0, y0 = hx * .68, hy - 4; x1, y1 = fx * .86, hy + fy + 70 - (9 if t < 0 and n != "partner" else 0)
        lift = n == "partner" and t == 1; rot = -22 if lift else (20 if t < 0 and n != "partner" else -3 * t); a = math.radians(rot)
        boot(d, x1, y1, q["boots"], t, rot, not lift); ex, ey = x1 + 20 * math.sin(a), y1 - 20 * math.cos(a)   # the leg drops into the boot's opening
        d.add(f'<path d="M {x0:.1f},{y0:.1f} C {x0+t*3:.1f},{y0+34:.1f} {ex+34*math.sin(a):.1f},{ey-34*math.cos(a):.1f} {ex:.1f},{ey:.1f}" fill="none" {ink(11.5)}/>')
    front = []
    # arms behind the body
    d.add(f'<g transform="rotate({q["lean"]} 0 {hy}) translate(0,{top}) scale({S}) translate(0,{-top})">')
    path = tube(top, bot, wt, wb, q["bend"]); d.add(f'<path d="{path}" fill="{INK}" {ink(12)} transform="translate(-2,2)"/>')
    M.painted(d, path, q["coat"], rim="#E4ECF8", rim_op=.3, inner=lambda d: bent_fit(d, q, top, bot))
    cid = d.clip(f'<path d="{path}"/>'); d.defs.append(f'<filter id="{d.cid}_cloth" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.55 0.18" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .08  0 0 0 0 .06  0 0 0 0 .1  1.6 0 0 0 -.62"/></filter><filter id="{d.cid}_worn" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .96  0 0 0 0 .9  0 2.4 0 0 -1.15"/></filter>')
    d.add(f'<g clip-path="url(#{cid})"><rect x="-200" y="60" width="400" height="340" filter="url(#{d.cid}_cloth)" opacity=".5"/><rect x="-200" y="60" width="400" height="340" filter="url(#{d.cid}_worn)" opacity=".12"/><ellipse cx="0" cy="{top-6}" rx="{wt*.62}" ry="52" fill="{INK}" opacity=".5" {d.blur(9)}/></g>')
    b2 = wb / 2
    d.add(f'<g clip-path="url(#{cid})"><path d="M {-b2-20},{top} L {-wt*.30},{top} C {-wt*.40},{top+70} {-wt*.26},{top+130} {-b2*.62},{bot-70} C {-b2*.5},{bot-40} {-b2*.2},{bot-26} {b2*.3},{bot-20} L {b2},{bot+20} L {-b2-20},{bot+20} Z" fill="{INK}" opacity=".26"/>'
          f'<path d="M {b2*.40},{top+96} C {b2*.62},{top+116} {b2*.60},{top+150} {b2*.44},{top+172} C {b2*.52},{top+146} {b2*.50},{top+120} {b2*.40},{top+96} Z M {-b2*.72},{top+150} C {-b2*.5},{top+158} {-b2*.42},{top+178} {-b2*.40},{top+200} C {-b2*.54},{top+184} {-b2*.64},{top+170} {-b2*.72},{top+150} Z" fill="{INK}" opacity=".34"/></g>')
    rc = d.clip('<path d="M 6,120 L 300,120 L 300,420 L 20,420 Z"/>')   # the crisp white edge light on the lit side
    d.add(f'<g clip-path="url(#{cid})"><g clip-path="url(#{rc})"><path d="{path}" fill="none" stroke="#FBF6EA" stroke-width="17" opacity=".5"/></g></g>')
    d.add(f'<path d="{path}" fill="none" {ink(12)}/></g>')
    if n == "planner":   # the plan: a creased map with the lake and the dashed route
        d.add(f'<g transform="translate(-160,22) rotate(-9)"><path d="M -62,-50 L -20,-58 L 22,-48 L 64,-56 L 62,38 L 22,46 L -20,36 L -60,44 Z" fill="#F3E2B8" {ink(7)}/><path d="M -20,-58 L 22,-48 L 22,46 L -20,36 Z" fill="#D9C08C" opacity=".55"/><path d="M -34,-22 C -20,-44 22,-34 36,-18 C 44,4 22,26 0,18 C -26,20 -46,2 -34,-22 Z" fill="#6FB4CC" {ink(3.5)}/><path d="M -46,18 Q -4,-30 48,-26" fill="none" stroke="#C8352B" stroke-width="5" stroke-dasharray="8 7"/><path d="M 42,-36 l 13,17 M 55,-36 l -13,17" stroke="#C8352B" stroke-width="5" stroke-linecap="round"/></g>')
        arm(d, (-40, 144), (-160, 206), (-158, 70), "fist", q["cuff"])
    if n == "guard": arm(d, (40, 140), (150, 170), (62, 212), "fist", q["cuff"], -1)
    if n == "customer": arm(d, (38, 142), (142, 196), (34, 238), "open", q["cuff"], -1)
    if n == "planner":   # the pipe's end on his shoulder, fist round it
        for k, (cx, cy) in enumerate(((122, 262), (114, 268), (106, 262))):
            for w, c in ((25, INK), (15, "#4FA3A0")): d.add(f'<ellipse cx="{cx}" cy="{cy}" rx="46" ry="62" fill="none" stroke="{c}" stroke-width="{w}"/>')
            d.add(f'<path d="M {cx-44},{cy-14} Q {cx-36},{cy-56} {cx-2},{cy-64}" fill="none" stroke="#B5DAD8" stroke-width="4" stroke-linecap="round"/>')
        arm(d, (34, 148), (122, 150), (110, 204), "fist", q["cuff"])
    if n == "partner":
        pipe(d, [(-262, 56), (-180, 130), (-80, 180), (20, 230), (110, 226), (190, 222), (262, 168)], w=30); d.add(f'<ellipse cx="-264" cy="54" rx="13" ry="22" transform="rotate(42 -264 54)" fill="#1F4746" {ink(7)}/><ellipse cx="264" cy="167" rx="13" ry="22" transform="rotate(-37 264 167)" fill="#1F4746" {ink(7)}/>')
        for x, y in ((-172, 122), (176, 212)): d.add(f'<path d="M {x-12},{y-24} L {x+8},{y+26} M {x+2},{y-26} L {x+22},{y+22}" {ink(14)}/><path d="M {x-12},{y-24} L {x+8},{y+26} M {x+2},{y-26} L {x+22},{y+22}" stroke="#D9A24A" stroke-width="7"/>')
        arm(d, (-40, 138), (-84, 134), (-98, 172), "fist", q["cuff"], -1); arm(d, (52, 138), (160, 166), (92, 226), "fist", q["cuff"], -1)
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
    import numpy as np
    from PIL import ImageFilter, ImageDraw
    def lit(im):
        """a warm key from the left, violet falling off to the lower right, ink lifted to a warm plum"""
        a = np.asarray(im).astype(float); H, Wd = a.shape[:2]; x = np.linspace(0, 1, Wd)[None, :]; y = np.linspace(0, 1, H)[:, None]
        t = np.clip((x - .24) / .5 * .62 + y * .42, 0, 1)[..., None]; L = np.array([1.10, 1.03, .92]) * (1 - t) + np.array([.62, .57, .78]) * t
        a[..., :3] = np.clip(a[..., :3] * L + np.array([8, 3, 8]), 0, 255); return Image.fromarray(a.astype("uint8"))
    def dusk(names, fn, h=1000):
        ims = [lit(Image.open(f"{out}/{n}.png").convert("RGBA")) for n in names]; ims = [i.resize((round(i.width * h / i.height), h), Image.LANCZOS) for i in ims]
        step = int(ims[0].width * .93); Wd = step * len(ims) + 160; Hh = h + 60; hz = int(Hh * .58)
        yy = np.linspace(0, 1, hz)[:, None]; sky = np.array([84, 62, 108]) * (1 - yy) + np.array([246, 170, 92]) * yy; bg = np.zeros((Hh, Wd, 3)); bg[:hz] = sky[:, None, :]
        g = np.linspace(0, 1, Hh - hz)[:, None]; bg[hz:] = (np.array([92, 70, 92]) * (1 - g) + np.array([34, 32, 66]) * g)[:, None, :]
        s = Image.fromarray(bg.astype("uint8")); dr = ImageDraw.Draw(s); rng = np.random.default_rng(4); x = -40
        while x < Wd: w = int(rng.integers(90, 220)); t = hz - int(rng.integers(90, 330)); dr.rectangle([x, t, x + w, hz], fill=(70, 46, 74)); [dr.rectangle([wx, wy, wx + 20, wy + 28], fill=(255, 196, 104)) for wx in range(x + 18, x + w - 30, 46) for wy in range(t + 20, hz - 40, 56) if rng.random() < .45]; x += w + int(rng.integers(0, 40))
        s = s.filter(ImageFilter.GaussianBlur(9)).convert("RGBA")
        for k, im in enumerate(ims): s.alpha_composite(im, (max(0, 20 + k * step), 40))
        s.convert("RGB").save(f"{out}/{fn}")
    dusk(list(P), "dusk.png")
    ab = []
    for k, o in (("A", {}), ("B", {"hands": "skin"}), ("C", {"hands": "skin", "stache": False, "goggles": False})):
        OPT.update({"hands": "ball", "stache": True, "goggles": True}); OPT.update(o); open(f"{out}/v{k}.svg", "w").write(draw("planner").svg()); ab += [f"{out}/v{k}.svg", f"{out}/v{k}.png"]
    subprocess.run(["node", REND, "1.5"] + ab, check=True); dusk(["vA", "vB", "vC"], "abc.png")
    from PIL import ImageFont
    im = Image.open(f"{out}/abc.png"); dr = ImageDraw.Draw(im); fo = ImageFont.load_default(90)
    for k, t in enumerate("ABC"): dr.text((60 + k * (im.width - 160) // 3, 24), t, fill="#fff", font=fo, stroke_width=8, stroke_fill="#18151C")
    im.save(f"{out}/abc.png")
    sheet(list(P), "lineup.png", 800, "#E9D9B8"); sheet([f"f_{k}" for k in range(5)], "faces.png", 480, "#E9D9B8"); print("done")
