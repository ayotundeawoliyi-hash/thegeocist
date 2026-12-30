"""Flat 2D drawn characters for the dipper short.

Units: the head is about 200 wide, with its centre at (0, 0); +y points down.
Each character is one SVG, rendered with cairosvg to a transparent PNG.
The style: thick even ink outline, flat fills with one soft shade,
a round white head, a rounded-box body, thin ink stick legs and arms.
"""
import math, sys, os
import cairosvg

INK = "#1A1620"
SW = 7.5           # outline width
VB = (-200, -175, 400, 760)   # viewBox x, y, w, h


def P(*pts):
    return " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)


class Doc:
    def __init__(self, cid):
        self.cid = cid
        self.defs = []
        self.body = []
        self.n = 0

    def uid(self, s):
        self.n += 1
        return f"{self.cid}_{s}{self.n}"

    def lin(self, stops, x1=0, y1=0, x2=1, y2=1):
        i = self.uid("g")
        st = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
        self.defs.append(f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{st}</linearGradient>')
        return f"url(#{i})"

    def rad(self, stops, cx=0.4, cy=0.35, r=0.75):
        i = self.uid("r")
        st = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
        self.defs.append(f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{st}</radialGradient>')
        return f"url(#{i})"

    def clip(self, shape):
        i = self.uid("c")
        self.defs.append(f'<clipPath id="{i}">{shape}</clipPath>')
        return i

    def add(self, s):
        self.body.append(s)

    def svg(self, scale=1.0):
        x, y, w, h = VB
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*scale:.0f}" height="{h*scale:.0f}" '
                f'viewBox="{x} {y} {w} {h}"><defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>')


def ink(w=SW):
    return f'stroke="{INK}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'


# ---------------------------------------------------------------- body parts

SHAPES = {          # (top width, bottom width, side bulge, top corner, bottom corner) as factors
    "box":    (1.0, 1.0, 4, 34, 26),
    "flare":  (0.76, 1.16, 0, 30, 16),     # robe / long coat, wider at the hem
    "taper":  (1.06, 0.86, 3, 30, 24),    # broad shoulders, narrow waist
    "barrel": (0.9, 0.94, 16, 44, 36),    # round belly
    "tall":   (0.96, 1.0, 2, 30, 22),
}
SHAPE = {"cur": "box"}


def torso_path(w, top, bot, shape=None):
    ft, fb, bulge, rt, rb = SHAPES[shape or SHAPE["cur"]]
    a, b, H = w * ft / 2, w * fb / 2, bot - top
    def x_at(t):            # straight side between top and bottom
        return a + (b - a) * t
    xa, xb = x_at(rt / H), x_at(1 - rb / H)
    c1, c2 = x_at(0.38) + bulge, x_at(0.7) + bulge
    return (f"M {-a+rt},{top} L {a-rt},{top} Q {a},{top} {xa},{top+rt} "
            f"C {c1},{top+H*0.38} {c2},{top+H*0.7} {xb},{bot-rb} "
            f"Q {b},{bot} {b-rb},{bot} L {-b+rb},{bot} Q {-b},{bot} {-xb},{bot-rb} "
            f"C {-c2},{top+H*0.7} {-c1},{top+H*0.38} {-xa},{top+rt} "
            f"Q {-a},{top} {-a+rt},{top} Z")


def stick(d, pts, w=10, color=INK):
    """Thin ink limb through 2-3 points (smooth bend)."""
    if len(pts) == 3:
        (ax, ay), (bx, by), (cx, cy) = pts
        path = f"M {ax},{ay} Q {bx},{by} {cx},{cy}"
    else:
        (ax, ay), (cx, cy) = pts
        path = f"M {ax},{ay} L {cx},{cy}"
    d.add(f'<path d="{path}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')


def glove_fist(d, x, y, color, side=1, r=17):
    """Fist seen from the side, resting on the hip: an oval with knuckle lines."""
    shade = mix(color, INK, 0.28)
    g = d.lin([(0, mix(color, "#ffffff", 0.18)), (1, shade)], 0, 0, 1, 1)
    d.add(f'<ellipse cx="{x}" cy="{y}" rx="{r*1.05}" ry="{r*0.92}" fill="{g}" {ink(6)}/>')
    for k in (-1, 0, 1):
        yy = y + k * r * 0.42
        d.add(f'<path d="M {x - side*r*0.1},{yy} q {-side*r*0.55},{-2} {-side*r*0.8},{3}" fill="none" {ink(3.2)}/>')
    # cuff
    d.add(f'<path d="M {x + side*r*0.75},{y - r*0.75} q {side*r*0.4},{r*0.7} {0},{r*1.5}" fill="none" {ink(5)}/>')


def ball_hand(d, x, y, r=17, color=INK):
    d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}"/>')


def boot(d, x, base, color, w=44, h=52, laces=None, cuff=None, toe=1.0):
    """Front-view boot: a shaft, a round toe bulb, a sole, a shine and optional laces."""
    dark, lite = mix(color, INK, 0.4), mix(color, "#ffffff", 0.28)
    top = base - h
    sw = w * 0.36                 # shaft half width
    tw = w * 0.56 * toe           # toe half width
    path = (f"M {x-sw},{top} L {x+sw},{top} L {x+sw+2},{base-h*0.46} "
            f"C {x+tw+4},{base-h*0.44} {x+tw+6},{base-4} {x+tw-6},{base} "
            f"L {x-tw+6},{base} C {x-tw-6},{base-4} {x-tw-4},{base-h*0.44} {x-sw-2},{base-h*0.46} Z")
    g = d.lin([(0, lite), (0.45, color), (1, dark)], 0, 0, 1, 0.2)
    d.add(f'<path d="{path}" fill="{g}" {ink(6)}/>')
    # sole
    d.add(f'<path d="M {x-tw+4},{base-7} L {x+tw-4},{base-7}" stroke="{mix(color, INK, 0.65)}" stroke-width="5" stroke-linecap="round"/>')
    # toe shine
    d.add(f'<path d="M {x-tw*0.55},{base-h*0.3} q {tw*0.25},{-h*0.12} {tw*0.6},{-h*0.12}" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="3.2" stroke-linecap="round"/>')
    if cuff:
        d.add(f'<rect x="{x-sw-2}" y="{top-2}" width="{2*sw+4}" height="9" rx="3" fill="{cuff}" {ink(3.4)}/>')
    if laces:
        for k in range(3):
            yy = top + 9 + k * (h * 0.5 / 3)
            d.add(f'<path d="M {x-7},{yy} L {x+7},{yy+8} M {x+7},{yy} L {x-7},{yy+8}" fill="none" stroke="{laces}" stroke-width="3.4" stroke-linecap="round"/>')


def laced_boot(d, x, base, color, w=44, h=60):
    boot(d, x, base, color, w=w, h=h, laces="#F3E6C4")


def plain_boot(d, x, base, color=INK, w=44, h=46):
    boot(d, x, base, color, w=w, h=h)


def mix(a, b, t):
    a = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(a, b))


# ---------------------------------------------------------------- head and face

def head(d, shade="#D6D0E6"):
    cid = d.clip('<ellipse cx="0" cy="0" rx="103" ry="99"/>')
    g = d.rad([(0, "#FFFFFF"), (0.7, "#FBFAFD"), (1, "#EEEBF4")], cx=0.4, cy=0.38, r=0.7)
    # shade colour everywhere, then a lit disc shifted up-left: leaves a soft crescent lower right
    d.add(f'<g clip-path="url(#{cid})"><ellipse cx="0" cy="0" rx="103" ry="99" fill="{shade}"/>'
          f'<ellipse cx="-13" cy="-10" rx="100" ry="97" fill="{g}"/></g>')
    return cid


def head_outline(d):
    d.add(f'<ellipse cx="0" cy="0" rx="103" ry="99" fill="none" {ink()}/>')


def side_hair(d, cid, color, x0=66, y0=-40, y1=28, back=1):
    """Hair block peeking under a hat at the back of the head."""
    s = back
    path = (f"M {s*x0},{y0} L {s*112},{y0-6} L {s*112},{y1+18} "
            f"Q {s*(x0+8)},{y1+10} {s*(x0+2)},{y1} Q {s*(x0-6)},{(y0+y1)/2} {s*x0},{y0} Z")
    d.add(f'<g clip-path="url(#{cid})"><path d="{path}" fill="{color}"/>'
          f'<path d="M {s*(x0+2)},{y1} Q {s*(x0-6)},{(y0+y1)/2} {s*x0},{y0}" fill="none" {ink(4)}/></g>')


def eyes(d, kind, xs, y, lid_tilt=0.0, k=1.0):
    for i, x in enumerate(xs):
        side = -1 if i == 0 else 1
        if kind == "smug":       # heavy lid over a big half disc
            r = 14 * k
            d.add(f'<path d="M {x-r},{y-2} A {r} {r*0.9} 0 0 0 {x+r},{y-2} Z" fill="{INK}"/>')
            d.add(f'<circle cx="{x-r*0.3}" cy="{y+r*0.28}" r="{r*0.22}" fill="#ffffff" fill-opacity="0.9"/>')
            d.add(f'<path d="M {x-r-4},{y-3 - side*lid_tilt} L {x+r+4},{y-3 + side*lid_tilt}" {ink(5)}/>')
        elif kind == "dot":
            r = 12 * k
            d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}"/>')
            d.add(f'<circle cx="{x-r*0.32}" cy="{y-r*0.32}" r="{r*0.28}" fill="#ffffff"/>')
        elif kind == "wide":
            r = 21 * k
            d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#ffffff" {ink(4.4)}/>')
            d.add(f'<circle cx="{x}" cy="{y+1}" r="{r*0.42}" fill="{INK}"/>')
            d.add(f'<circle cx="{x-r*0.14}" cy="{y-r*0.12}" r="{r*0.13}" fill="#ffffff"/>')
        elif kind == "angry":    # big dark wedge under a slanted lid
            r = 15 * k
            t = 9 * side
            d.add(f'<path d="M {x-r},{y-4+t*0.5} L {x+r},{y-4-t*0.5} A {r} {r*0.9} 0 0 1 {x-r},{y-4+t*0.5} Z" fill="{INK}"/>')
            d.add(f'<path d="M {x-r-3},{y-4+t*0.55} L {x+r+3},{y-4-t*0.55}" {ink(4.6)}/>')
        elif kind == "closed":
            d.add(f'<path d="M {x-13},{y} q 13,9 26,0" fill="none" {ink(4.6)}/>')


def glasses(d, xs, y, r=24):
    for x in xs:
        d.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#ffffff" fill-opacity="0.25" {ink(3.6)}/>')
    a, b = xs
    d.add(f'<path d="M {a+r},{y-2} Q {(a+b)/2},{y-8} {b-r},{y-2}" fill="none" {ink(3.4)}/>')
    # arm to the ear
    d.add(f'<path d="M {b+r},{y-3} L {b+r+26},{y-6}" fill="none" {ink(3.4)}/>')


def brows(d, xs, y, tilt=0.0, w=13, thick=7.5, color=INK):
    for i, x in enumerate(xs):
        side = -1 if i == 0 else 1
        d.add(f'<path d="M {x-w},{y + side*tilt} L {x+w},{y - side*tilt}" fill="none" stroke="{color}" stroke-width="{thick}" stroke-linecap="round"/>')


def mouth(d, kind, x, y, w=26):
    if kind == "smirk":
        d.add(f'<path d="M {x-w*0.8},{y-4} Q {x},{y+12} {x+w*0.75},{y-6} q 4,-3 6,-9" fill="none" {ink(4.8)}/>')
    elif kind == "smile":
        d.add(f'<path d="M {x-w*0.7},{y-3} Q {x},{y+12} {x+w*0.7},{y-3}" fill="none" {ink(4.8)}/>')
    elif kind == "flat":
        d.add(f'<path d="M {x-w*0.55},{y} L {x+w*0.55},{y+1}" fill="none" {ink(4.8)}/>')
    elif kind == "frown":
        d.add(f'<path d="M {x-w*0.6},{y+5} Q {x},{y-7} {x+w*0.6},{y+5}" fill="none" {ink(4.8)}/>')
    elif kind == "o":
        d.add(f'<ellipse cx="{x}" cy="{y+3}" rx="9" ry="11" fill="#5A2230" {ink(4.4)}/>')
    elif kind == "shout":
        d.add(f'<path d="M {x-15},{y-6} Q {x},{y-10} {x+15},{y-6} Q {x+14},{y+22} {x},{y+22} Q {x-14},{y+22} {x-15},{y-6} Z" fill="#7A2335" {ink(4.4)}/>')
        d.add(f'<path d="M {x-9},{y+15} Q {x},{y+8} {x+9},{y+15} Q {x},{y+21} {x-9},{y+15} Z" fill="#E7808D"/>')
        d.add(f'<path d="M {x-12},{y-5} L {x+12},{y-5} L {x+10},{y} L {x-10},{y} Z" fill="#ffffff"/>')


def mustache(d, x, y, color="#8C8890"):
    path = (f"M {x},{y-3} Q {x-14},{y-9} {x-27},{y-1} Q {x-31},{y+8} {x-24},{y+9} "
            f"Q {x-12},{y+3} {x},{y+6} Q {x+12},{y+3} {x+24},{y+9} Q {x+31},{y+8} {x+27},{y-1} "
            f"Q {x+14},{y-9} {x},{y-3} Z")
    d.add(f'<path d="{path}" fill="{color}" {ink(4)}/>')


# ---------------------------------------------------------------- hats

def hard_hat(d, color):
    lite, dark = mix(color, "#ffffff", 0.22), mix(color, INK, 0.3)
    cy, rx, ry = -58, 124, 29
    # brim thickness, then top surface
    d.add(f'<ellipse cx="0" cy="{cy+7}" rx="{rx}" ry="{ry}" fill="{dark}" {ink()}/>')
    gb = d.lin([(0, lite), (1, color)], 0, 0, 0, 1)
    d.add(f'<ellipse cx="0" cy="{cy}" rx="{rx}" ry="{ry}" fill="{gb}" {ink()}/>')
    # dome
    gd = d.lin([(0, mix(color, INK, 0.12)), (0.5, color), (1, lite)], 0, 0, 0, 1)
    dome = (f"M -94,{cy} C -96,{cy-62} -54,{cy-82} 0,{cy-82} C 54,{cy-82} 96,{cy-62} 94,{cy} "
            f"C 62,{cy+20} -62,{cy+20} -94,{cy} Z")
    d.add(f'<path d="{dome}" fill="{gd}" {ink()}/>')
    # ridge
    rid = (f"M -11,{cy-80} L 11,{cy-80} L 13,{cy+12} Q 0,{cy+14} -13,{cy+12} Z")
    d.add(f'<path d="{rid}" fill="{mix(color, "#ffffff", 0.55)}"/>')
    # sheen on the dome top
    d.add(f'<path d="M -70,{cy-38} Q -58,{cy-66} -30,{cy-74}" fill="none" stroke="{mix(color, INK, 0.25)}" stroke-width="5" stroke-linecap="round" stroke-opacity="0.7"/>')


# ---------------------------------------------------------------- outfits

def vest_engineer(d, top, bot, w, o):
    tp = torso_path(w, top, bot)
    cid = d.clip(f'<path d="{tp}"/>')
    H = bot - top
    jeans_y = top + H * 0.78
    orange, olite, odark = o["vest"], mix(o["vest"], "#ffffff", 0.2), mix(o["vest"], INK, 0.22)
    cream = "#F2E7CC"
    g = d.lin([(0, olite), (0.55, orange), (1, odark)], 0, 0, 1, 0.3)
    d.add(f'<g clip-path="url(#{cid})">')
    d.add(f'<rect x="{-w}" y="{top-10}" width="{2*w}" height="{H+20}" fill="{g}"/>')
    # shirt placket (blue), shifted toward the face side
    px0, px1 = -30, 2
    gs = d.lin([(0, mix(o["shirt"], "#ffffff", 0.15)), (1, mix(o["shirt"], INK, 0.12))], 0, 0, 1, 0)
    d.add(f'<rect x="{px0}" y="{top-10}" width="{px1-px0}" height="{jeans_y-top+10}" fill="{gs}"/>')
    d.add(f'<path d="M {px0},{top} L {px0},{jeans_y} M {px1},{top} L {px1},{jeans_y}" fill="none" {ink(3.2)}/>')
    # cream reflective bands: vertical straps beside the placket, two horizontal bands
    for x0, x1 in ((-52, -41), (34, 45)):
        d.add(f'<rect x="{x0}" y="{top-10}" width="{x1-x0}" height="{jeans_y-top+10}" fill="{cream}"/>')
    for yb in (top + H * 0.36, top + H * 0.6):
        for x0, x1 in ((-w, px0), (px1, w)):
            d.add(f'<rect x="{x0}" y="{yb}" width="{x1-x0}" height="13" fill="{cream}"/>')
            d.add(f'<path d="M {x0},{yb} L {x1},{yb} M {x0},{yb+13} L {x1},{yb+13}" fill="none" stroke="{odark}" stroke-width="1.6"/>')
    # pockets
    for x0, x1 in ((-70, -36), (10, 46)):
        y0 = top + H * 0.645
        d.add(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{H*0.11}" rx="3" fill="{mix(orange, INK, 0.08)}" stroke="{odark}" stroke-width="2.6"/>')
        d.add(f'<path d="M {x0+3},{y0+6} L {x1-3},{y0+6}" stroke="{olite}" stroke-width="2"/>')
    # buttons
    for k in range(4):
        by = top + 26 + k * (jeans_y - top - 40) / 3
        d.add(f'<circle cx="{(px0+px1)/2}" cy="{by}" r="5.2" fill="#F4F4F8" {ink(2.4)}/>')
    # jeans band
    gj = d.lin([(0, mix(o["pants"], "#ffffff", 0.12)), (1, mix(o["pants"], INK, 0.2))], 0, 0, 1, 0)
    d.add(f'<rect x="{-w}" y="{jeans_y}" width="{2*w}" height="{bot-jeans_y+10}" fill="{gj}"/>')
    d.add(f'<path d="M {-w},{jeans_y} L {w},{jeans_y}" {ink(4)}/>')
    d.add(f'<path d="M {px0+10},{jeans_y+4} L {px0+10},{bot-8}" stroke="{mix(o["pants"], "#ffffff", 0.3)}" stroke-width="2.2"/>')
    # shade along the back edge
    d.add(f'<path d="{tp}" fill="none" stroke="{INK}" stroke-opacity="0.16" stroke-width="22" transform="translate(10,0)"/>')
    d.add('</g>')
    d.add(f'<path d="{tp}" fill="none" {ink()}/>')


# ---------------------------------------------------------------- characters

def engineer():
    SHAPE["cur"] = "box"
    d = Doc("eng")
    top, bot, w = 66, 322, 166
    hipY = 0.6
    # legs (behind the body)
    stick(d, [(-30, bot - 6), (-34, 410), (-30, 492)], w=10)
    stick(d, [(34, bot - 6), (38, 405), (34, 498)], w=10)
    laced_boot(d, -30, 540, "#8B5A2B")
    laced_boot(d, 36, 548, "#8B5A2B")
    # arm behind (left, hand on hip at the far side)
    stick(d, [(-w/2 + 6, top + 40), (-w/2 - 40, top + 100), (-w/2 - 4, top + (bot-top)*hipY)], w=10)
    # body
    vest_engineer(d, top, bot, w, {"vest": "#EE7A2E", "shirt": "#4A7BC0", "pants": "#3E5B8A"})
    ball_hand(d, -w/2 - 6, top + (bot-top)*hipY + 2)
    # near arm: hand on hip
    stick(d, [(w/2 - 6, top + 40), (w/2 + 44, top + 100), (w/2 + 4, top + (bot-top)*hipY)], w=10)
    ball_hand(d, w/2 + 6, top + (bot-top)*hipY + 2)
    # head
    cid = head(d)
    side_hair(d, cid, "#4A3326", x0=70, y0=-40, y1=24)
    head_outline(d)
    hard_hat(d, "#D9A21F")
    ex = (-40, 22)
    brows(d, [(-42), (24)], -26, tilt=1.5, w=15, thick=8.5)
    glasses(d, ex, 12)
    eyes(d, "smug", [ex[0], ex[1]], 10, k=0.95)
    mouth(d, "smirk", -8, 60)
    return d


def body(d, top, bot, w, color, details=None, pants=None, pants_frac=0.78, belt=None):
    """Generic rounded-box body: flat fill with a soft back-edge shade.
    details(d, top, bot, w, H) draws inside the clip."""
    tp = torso_path(w, top, bot)
    cid = d.clip(f'<path d="{tp}"/>')
    H = bot - top
    g = d.lin([(0, mix(color, "#ffffff", 0.16)), (0.55, color), (1, mix(color, INK, 0.2))], 0, 0, 1, 0.3)
    d.add(f'<g clip-path="url(#{cid})"><rect x="{-w}" y="{top-10}" width="{2*w}" height="{H+20}" fill="{g}"/>')
    if pants:
        py = top + H * pants_frac
        gp = d.lin([(0, mix(pants, "#ffffff", 0.1)), (1, mix(pants, INK, 0.22))], 0, 0, 1, 0)
        d.add(f'<rect x="{-w}" y="{py}" width="{2*w}" height="{bot-py+10}" fill="{gp}"/>')
        d.add(f'<path d="M {-w},{py} L {w},{py}" {ink(4)}/>')
        d.add(f'<path d="M -6,{py+5} L -6,{bot-8}" stroke="{mix(pants, "#ffffff", 0.25)}" stroke-width="2.2"/>')
    if belt:
        py = top + H * pants_frac
        d.add(f'<rect x="{-w}" y="{py-12}" width="{2*w}" height="14" fill="{belt[0]}" stroke="{INK}" stroke-width="3"/>')
        d.add(f'<rect x="-20" y="{py-15}" width="24" height="20" rx="3" fill="{belt[1]}" {ink(3)}/>')
        d.add(f'<rect x="-13" y="{py-9}" width="10" height="8" fill="{belt[0]}"/>')
    if details:
        details(d, top, bot, w, H)
    d.add(f'<path d="{tp}" fill="none" stroke="{INK}" stroke-opacity="0.16" stroke-width="22" transform="translate(10,0)"/>')
    d.add('</g>')
    d.add(f'<path d="{tp}" fill="none" {ink()}/>')


def hair_cap(d, color, front_y=-52, top_y=-116, quiff=0, part=None, swoop=True):
    """Hair worn on top of the skull, drawn over the head outline; front faces -x."""
    lite = mix(color, "#ffffff", 0.22)
    path = (f"M -104,-6 C -112,-60 -70,{top_y} {-6-quiff},{top_y-quiff} "
            f"C 60,{top_y-2} 112,-70 104,-4 "
            f"C 96,-30 84,-48 60,-48 "
            f"C 30,{front_y+2} -30,{front_y+8} -70,{front_y} "
            f"C -88,{front_y+6} -96,-24 -104,-6 Z")
    g = d.lin([(0, lite), (1, color)], 0, 0, 0, 1)
    d.add(f'<path d="{path}" fill="{g}" {ink()}/>')
    if swoop:
        for k in range(3):
            d.add(f'<path d="M {-70+k*26},{top_y+16+k*4} Q {-30+k*24},{top_y+2+k*3} {20+k*22},{top_y+20+k*6}" fill="none" stroke="{mix(color, INK, 0.45)}" stroke-width="3.2" stroke-linecap="round"/>')
    if part is not None:
        d.add(f'<path d="M {part},{top_y+6} Q {part+6},{front_y-14} {part+2},{front_y+2}" fill="none" {ink(3.4)}/>')


def officer_cap(d, color, band="#2A2520", badge="#E2B53A"):
    dark = mix(color, INK, 0.25)
    # band
    bandp = "M -96,-88 L 96,-88 L 92,-50 Q 0,-38 -92,-50 Z"
    d.add(f'<path d="{bandp}" fill="{band}" {ink()}/>')
    # crown: wide oval top seen from slightly above, overhanging the band
    gc = d.lin([(0, mix(color, "#ffffff", 0.18)), (1, dark)], 0, 0, 1, 1)
    d.add(f'<path d="M -98,-86 C -150,-100 -120,-146 0,-146 C 120,-146 150,-100 98,-86 Q 0,-70 -98,-86 Z" fill="{gc}" {ink()}/>')
    d.add(f'<path d="M -110,-104 Q 0,-90 110,-104" fill="none" stroke="{dark}" stroke-width="3"/>')
    # visor
    d.add(f'<path d="M -98,-52 Q -40,-40 30,-48 Q -20,-16 -110,-30 Q -118,-44 -98,-52 Z" fill="#141216" {ink(6)}/>')
    d.add(f'<path d="M -96,-36 Q -50,-28 -10,-34" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round"/>')
    # gold cord and badge
    d.add(f'<path d="M -88,-58 Q 0,-46 88,-58" fill="none" stroke="{badge}" stroke-width="4"/>')
    d.add(f'<path d="M -30,-100 L -16,-76 L -30,-60 L -44,-76 Z" fill="{badge}" {ink(3.4)}/>')
    d.add(f'<circle cx="-30" cy="-78" r="5" fill="#C0392B"/>')


def flight_helmet(d, shell="#F4F4F6", stripe="#D23A2E", visor="#E3A33C"):
    sh = mix(shell, "#7E8AA8", 0.35)
    g = d.lin([(0, shell), (0.6, shell), (1, sh)], 0, 0, 1, 0.4)
    # ear cups behind the shell
    for x in (-104, 104):
        d.add(f'<ellipse cx="{x}" cy="6" rx="22" ry="30" fill="{sh}" {ink(6)}/>')
    shellp = ("M -116,12 C -126,-82 -66,-142 0,-142 C 66,-142 126,-82 116,12 "
              "L 92,16 C 96,-34 62,-62 0,-62 C -62,-62 -96,-34 -92,16 Z")
    d.add(f'<path d="{shellp}" fill="{g}" {ink()}/>')
    cid = d.clip(f'<path d="{shellp}"/>')
    d.add(f'<g clip-path="url(#{cid})"><path d="M -14,-150 L 14,-150 L 14,-60 L -14,-60 Z" fill="{stripe}"/></g>')
    d.add(f'<path d="M -14,-141 L -14,-88 M 14,-141 L 14,-88" fill="none" {ink(2.6)}/>')
    # visor raised up on the forehead
    gv = d.lin([(0, mix(visor, "#ffffff", 0.35)), (1, mix(visor, INK, 0.25))], 0, 0, 0, 1)
    vis = "M -92,-36 C -86,-86 86,-86 92,-36 C 70,-64 -70,-64 -92,-36 Z"
    d.add(f'<path d="M -98,-40 C -90,-100 90,-100 98,-40 C 74,-70 -74,-70 -98,-40 Z" fill="{gv}" {ink(6)}/>')
    d.add(f'<path d="M -60,-78 Q -20,-90 20,-86" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="4" stroke-linecap="round"/>')
    # visor pivots and chin strap
    for x in (-96, 96):
        d.add(f'<circle cx="{x}" cy="-30" r="8" fill="#8A8F9C" {ink(3.6)}/>')


def headset(d, color="#4C5260"):
    d.add(f'<path d="M -104,-4 C -112,-110 112,-110 104,-4" fill="none" stroke="{INK}" stroke-width="16" stroke-linecap="round"/>')
    d.add(f'<path d="M -104,-4 C -112,-110 112,-110 104,-4" fill="none" stroke="{color}" stroke-width="7" stroke-linecap="round"/>')
    d.add(f'<rect x="88" y="-26" width="32" height="50" rx="12" fill="{color}" {ink(6)}/>')
    d.add(f'<rect x="-120" y="-26" width="32" height="50" rx="12" fill="{mix(color, INK, 0.3)}" {ink(6)}/>')
    d.add(f'<path d="M -104,18 Q -96,62 -46,62" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>')
    d.add(f'<ellipse cx="-42" cy="62" rx="9" ry="7" fill="{INK}"/>')


def wavy_mouth(d, x, y, w=30):
    d.add(f'<path d="M {x-w/2},{y} q {w/8},-6 {w/4},0 t {w/4},0 t {w/4},0 t {w/4},0" fill="none" {ink(4.6)}/>')


def rival():
    SHAPE["cur"] = "taper"
    d = Doc("rival")
    top, bot, w = 70, 318, 158
    stick(d, [(-28, bot - 6), (-31, 420), (-28, 512)], w=10)
    stick(d, [(30, bot - 6), (34, 420), (30, 518)], w=10)
    plain_boot(d, -28, 540, "#1B1A20", w=40, h=34)
    plain_boot(d, 32, 546, "#1B1A20", w=40, h=34)
    stick(d, [(w/2 - 6, top + 40), (w/2 + 22, top + 130), (w/2 + 10, top + 210)], w=10)   # far arm down
    ball_hand(d, w/2 + 10, top + 214)
    def suit(d, top, bot, w, H):
        shirt, tie = "#F4F3F7", "#E3AE2F"
        d.add(f'<path d="M -34,{top-10} L 22,{top-10} L -6,{top+H*0.5} Z" fill="{shirt}"/>')
        d.add(f'<path d="M -16,{top} L 4,{top} L 0,{top+14} L -12,{top+14} Z" fill="{tie}" {ink(2.6)}/>')
        d.add(f'<path d="M -12,{top+14} L 0,{top+14} L 4,{top+H*0.44} L -6,{top+H*0.52} L -16,{top+H*0.44} Z" fill="{tie}" {ink(2.6)}/>')
        d.add(f'<rect x="-17" y="{top+H*0.3}" width="22" height="5" fill="#C9CCD6" {ink(1.6)}/>')
        lap = mix("#2B3552", INK, 0.35)
        for s in (-1, 1):
            xo = -6 + s * 28
            d.add(f'<path d="M {-6+s*48},{top} L {xo+s*6},{top+H*0.22} L {xo+s*20},{top+H*0.26} L -6,{top+H*0.52}" fill="none" stroke="{lap}" stroke-width="3.4" stroke-linejoin="round"/>')
        d.add(f'<path d="M -6,{top+H*0.52} L -6,{bot}" stroke="{lap}" stroke-width="3"/>')
        for k in range(2):
            d.add(f'<circle cx="-14" cy="{top+H*(0.62+k*0.14)}" r="4.6" fill="#1A2033" stroke="#5A6584" stroke-width="1.6"/>')
        # pocket square and hip pocket welts
        d.add(f'<path d="M 34,{top+H*0.3} L 60,{top+H*0.3} L 54,{top+H*0.3-14} L 46,{top+H*0.3-6} L 40,{top+H*0.3-13} Z" fill="#ffffff" {ink(2.4)}/>')
        d.add(f'<path d="M 30,{top+H*0.3} L 64,{top+H*0.3}" stroke="{lap}" stroke-width="3"/>')
        for x0 in (-62, 28):
            d.add(f'<path d="M {x0},{top+H*0.72} L {x0+36},{top+H*0.72}" stroke="{lap}" stroke-width="3.4"/>')
    body(d, top, bot, w, "#2B3552", suit, pants="#232A40", pants_frac=0.86)
    # near arm: hand straightening the tie
    stick(d, [(-w/2 + 6, top + 40), (-w/2 - 18, top + 110), (-20, top + 70)], w=10)
    ball_hand(d, -18, top + 66)
    cid = head(d)
    head_outline(d)
    hair_cap(d, "#1E1C24", front_y=-50, top_y=-118, quiff=8)
    ex = (-40, 22)
    brows(d, ex, -24, tilt=-3, w=16, thick=7.5)
    eyes(d, "smug", ex, 6, lid_tilt=2)
    mouth(d, "smirk", -8, 50)
    return d


def general():
    SHAPE["cur"] = "flare"
    d = Doc("gen")
    top, bot, w = 70, 300, 190
    stick(d, [(-38, bot - 6), (-46, 410), (-44, 500)], w=11)
    stick(d, [(40, bot - 6), (48, 410), (44, 506)], w=11)
    plain_boot(d, -44, 540, "#17161B", w=42, h=52)
    plain_boot(d, 46, 546, "#17161B", w=42, h=52)
    # far arm on hip
    stick(d, [(w/2 - 6, top + 40), (w/2 + 44, top + 100), (w/2 + 4, top + 150)], w=11)
    ball_hand(d, w/2 + 6, top + 152, r=16)
    def uniform(d, top, bot, w, H):
        khaki, dark = "#CDBB8A", mix("#5E6B3A", INK, 0.35)
        d.add(f'<path d="M -40,{top-10} L 22,{top-10} L -9,{top+40} Z" fill="{khaki}"/>')
        d.add(f'<path d="M -17,{top+4} L -1,{top+4} L 2,{top+48} L -9,{top+58} L -20,{top+48} Z" fill="#3A3420" {ink(2.4)}/>')
        for s in (-1, 1):
            d.add(f'<path d="M -9,{top+44} L {-9+s*44},{top-4}" stroke="{dark}" stroke-width="3.4"/>')
        d.add(f'<path d="M -9,{top+44} L -9,{bot}" stroke="{dark}" stroke-width="3"/>')
        for k in range(4):
            d.add(f'<circle cx="-9" cy="{top+64+k*34}" r="5.4" fill="#E2B53A" {ink(2.2)}/>')
        # chest pockets with flaps
        for x0 in (-74, 20):
            y0 = top + H * 0.3
            d.add(f'<rect x="{x0}" y="{y0}" width="40" height="34" rx="3" fill="none" stroke="{dark}" stroke-width="2.6"/>')
            d.add(f'<path d="M {x0-2},{y0} L {x0+42},{y0} L {x0+40},{y0+12} Q {x0+20},{y0+18} {x0},{y0+12} Z" fill="{mix("#5E6B3A", "#ffffff", 0.08)}" stroke="{dark}" stroke-width="2.6"/>')
            d.add(f'<circle cx="{x0+20}" cy="{y0+10}" r="3.4" fill="#E2B53A" {ink(1.6)}/>')
        # ribbon bars on the right chest, medal on the left
        cols = [("#C0392B", "#F3F0E6", "#2A57A6"), ("#2E7D4F", "#E2B53A", "#C0392B"), ("#5B3A8C", "#F3F0E6", "#2E7D4F")]
        for r, row in enumerate(cols):
            for c, col in enumerate(row):
                d.add(f'<rect x="{22+c*13}" y="{top+H*0.3-46+r*11}" width="13" height="10" fill="{col}" stroke="{INK}" stroke-width="1.6"/>')
        d.add(f'<path d="M -64,{top+H*0.3-30} L -50,{top+H*0.3-30} L -52,{top+H*0.3-10} L -62,{top+H*0.3-10} Z" fill="#2A57A6" {ink(2)}/>')
        d.add(f'<path d="M -57,{top+H*0.3-14} l 5,10 l 11,1 l -8,7 l 3,11 l -11,-6 l -11,6 l 3,-11 l -8,-7 l 11,-1 Z" fill="#E2B53A" {ink(2)}/>')
    body(d, top, bot, w, "#5E6B3A", uniform, pants="#4A5530", pants_frac=0.8, belt=("#5A3A22", "#E2B53A"))
    # near arm pointing forward, black glove
    stick(d, [(-w/2 + 8, top + 40), (-w/2 - 40, top + 60), (-w/2 - 78, top + 50)], w=11)
    ball_hand(d, -w/2 - 82, top + 49, r=17)
    d.add(f'<path d="M {-w/2-86},{top+48} L {-w/2-108},{top+44}" fill="none" stroke="{INK}" stroke-width="9" stroke-linecap="round"/>')
    cid = head(d)
    side_hair(d, cid, "#A9A6AE", x0=72, y0=-46, y1=14)
    head_outline(d)
    officer_cap(d, "#5E6B3A")
    ex = (-42, 22)
    brows(d, ex, -8, tilt=-8, w=18, thick=10, color="#5E5A63")
    eyes(d, "angry", ex, 12)
    mustache(d, -10, 44, color="#A9A6AE")
    mouth(d, "frown", -10, 66, w=24)
    return d


def pilot():
    SHAPE["cur"] = "barrel"
    d = Doc("pilot")
    top, bot, w = 74, 330, 160
    suit = "#5F80A8"
    stick(d, [(-30, bot - 6), (-36, 420), (-32, 500)], w=10)
    stick(d, [(30, bot - 6), (40, 416), (36, 506)], w=10)
    plain_boot(d, -32, 540, "#2A2630", w=42, h=46)
    plain_boot(d, 38, 546, "#2A2630", w=42, h=46)
    stick(d, [(w/2 - 6, top + 40), (w/2 + 26, top + 120), (w/2 + 16, top + 196)], w=10)
    ball_hand(d, w/2 + 16, top + 200)
    def flightsuit(d, top, bot, w, H):
        harn, dark = "#F0B32E", mix(suit, INK, 0.3)
        # grey collar
        d.add(f'<path d="M -44,{top-10} L 30,{top-10} L 20,{top+12} L -6,{top+30} L -34,{top+12} Z" fill="#B9BEC8" stroke="{dark}" stroke-width="2.4"/>')
        # zip
        d.add(f'<path d="M -6,{top+28} L -6,{top+H*0.8}" stroke="{dark}" stroke-width="3" stroke-dasharray="5 4"/>')
        # harness straps
        for x0 in (-48, 30):
            d.add(f'<rect x="{x0}" y="{top-10}" width="18" height="{H*0.9}" fill="{harn}" stroke="{INK}" stroke-width="2.6"/>')
            d.add(f'<path d="M {x0+4},{top} L {x0+4},{top+H*0.88} M {x0+14},{top} L {x0+14},{top+H*0.88}" stroke="{mix(harn, INK, 0.35)}" stroke-width="1.6" stroke-dasharray="4 4"/>')
        y = top + H * 0.42
        d.add(f'<rect x="{-w}" y="{y}" width="{2*w}" height="16" fill="{harn}" stroke="{INK}" stroke-width="2.6"/>')
        d.add(f'<rect x="-18" y="{y-6}" width="24" height="28" rx="4" fill="#C9CDD6" {ink(3)}/>')
        d.add(f'<circle cx="-6" cy="{y+8}" r="5" fill="#8A8F9C" {ink(1.8)}/>')
        # wing patch and name tag
        d.add(f'<circle cx="54" cy="{top+H*0.24}" r="14" fill="#C9372C" {ink(2.6)}/>')
        d.add(f'<path d="M 42,{top+H*0.24} q 12,-8 24,0 q -12,3 -24,0 Z" fill="#F4E9C8"/>')
        d.add(f'<rect x="-82" y="{top+H*0.22}" width="26" height="12" rx="2" fill="#3A3F4C" {ink(2)}/>')
        # leg pocket strap
        d.add(f'<path d="M -70,{top+H*0.64} L -30,{top+H*0.64}" stroke="{dark}" stroke-width="3"/>')
    body(d, top, bot, w, suit, flightsuit, pants=mix(suit, INK, 0.12), pants_frac=0.8, belt=("#3E3A36", "#C9CDD6"))
    # near arm: a nervous wave
    stick(d, [(-w/2 + 6, top + 40), (-w/2 - 46, top + 60), (-w/2 - 46, top - 4)], w=10)
    ball_hand(d, -w/2 - 46, top - 10)
    cid = head(d)
    head_outline(d)
    flight_helmet(d)
    ex = (-42, 26)
    eyes(d, "dot", ex, 12)
    wavy_mouth(d, -8, 56, w=34)
    # freckles
    for x, y in ((-60, 34), (-54, 42), (42, 34), (48, 42)):
        d.add(f'<circle cx="{x}" cy="{y}" r="2.4" fill="#D98A5C"/>')
    return d


def radar():
    SHAPE["cur"] = "tall"
    d = Doc("radar")
    top, bot, w = 70, 344, 138
    stick(d, [(-24, bot - 6), (-28, 430), (-24, 516)], w=9.5)
    stick(d, [(26, bot - 6), (30, 430), (28, 522)], w=9.5)
    plain_boot(d, -24, 540, "#6A4426", w=40, h=30)
    plain_boot(d, 30, 546, "#6A4426", w=40, h=30)
    stick(d, [(w/2 - 6, top + 44), (w/2 + 14, top + 130), (w/2 + 8, top + 214)], w=9.5)
    ball_hand(d, w/2 + 8, top + 218, r=14)
    def shirt(d, top, bot, w, H):
        dark = mix("#A9C4DE", INK, 0.35)
        # collar points and tie
        for s in (-1, 1):
            d.add(f'<path d="M {-8+s*4},{top+6} L {-8+s*34},{top-6} L {-8+s*24},{top+26} Z" fill="#C6D9EB" stroke="{dark}" stroke-width="2.4"/>')
        d.add(f'<path d="M -16,{top+6} L 0,{top+6} L -2,{top+18} L -14,{top+18} Z" fill="#26325A" {ink(2.4)}/>')
        d.add(f'<path d="M -14,{top+18} L -2,{top+18} L 2,{top+H*0.56} L -8,{top+H*0.64} L -18,{top+H*0.56} Z" fill="#26325A" {ink(2.4)}/>')
        d.add(f'<path d="M -12,{top+40} L -4,{top+50} M -14,{top+70} L -3,{top+82}" stroke="#4E5E95" stroke-width="3"/>')
        # pocket with three pens
        x0, y0 = 22, top + H * 0.3
        for i, c in enumerate(("#C0392B", "#2A57A6", "#1A1620")):
            d.add(f'<rect x="{x0+6+i*9}" y="{y0-16}" width="6" height="24" rx="2" fill="{c}" {ink(1.6)}/>')
        d.add(f'<rect x="{x0}" y="{y0}" width="38" height="40" rx="3" fill="#B8CFE6" stroke="{dark}" stroke-width="2.6"/>')
        # red lanyard and ID card
        d.add(f'<path d="M -48,{top-6} L -40,{top+H*0.52}" stroke="#C0392B" stroke-width="5"/>')
        d.add(f'<rect x="-58" y="{top+H*0.52}" width="34" height="42" rx="4" fill="#F4F3F7" {ink(2.8)}/>')
        d.add(f'<rect x="-52" y="{top+H*0.52+6}" width="14" height="16" fill="#8A95A8"/>')
        d.add(f'<path d="M -52,{top+H*0.52+28} L -32,{top+H*0.52+28} M -52,{top+H*0.52+34} L -38,{top+H*0.52+34}" stroke="#5A5F6B" stroke-width="2.4"/>')
        for k in range(3):
            d.add(f'<circle cx="-8" cy="{top+H*(0.7+k*0.0)+k*0}" r="0" fill="none"/>')
    body(d, top, bot, w, "#A9C4DE", shirt, pants="#5A5F6B", pants_frac=0.8, belt=("#1E1C22", "#B9BEC8"))
    # near arm: hand pressing the headset
    stick(d, [(-w/2 + 6, top + 44), (-w/2 - 58, top + 10), (-112, 18)], w=9.5)
    cid = head(d)
    head_outline(d)
    hair_cap(d, "#6B4A2E", front_y=-56, top_y=-114, part=-40, swoop=False)
    headset(d)
    ball_hand(d, -118, 22, r=14)
    ex = (-40, 22)
    brows(d, ex, -24, tilt=-5, w=15, thick=7.5, color="#4A3326")
    eyes(d, "wide", ex, 8)
    mouth(d, "o", -8, 56)
    return d


CHARS = {"eng": engineer, "rival": rival, "general": general, "pilot": pilot, "radar": radar}


def render(name, out, scale=1.0):
    d = CHARS[name]()
    cairosvg.svg2png(bytestring=d.svg(scale).encode(), write_to=out)
    with open(out[:-4] + ".svg", "w") as f:
        f.write(d.svg(1.0))


if __name__ == "__main__":
    outdir = sys.argv[1] if len(sys.argv) > 1 else "out"
    os.makedirs(outdir, exist_ok=True)
    for n in (sys.argv[2:] or CHARS):
        render(n, f"{outdir}/{n}.png", scale=float(os.environ.get("SCALE", "1.2")))
        print("wrote", n)
