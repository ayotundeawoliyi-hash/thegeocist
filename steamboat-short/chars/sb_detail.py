"""The steamboat cast's detail pass (make_steam.py imports this): richer drawn clothing and fuller hair in OUR flat
style, period 1850s-70s river and gold rush. Nothing here changes the figures themselves (bean heads, faces, ink weight,
legs, proportions, palette); it only adds drawn detail inside the torso, at the wrists and on the hair.

The user's rules kept here: no clusters or rows of small dots, holes, speckles or tiny circles anywhere: stitching is
short DASHES (butt caps, never dots), chains are one smooth gold line, soot is soft smears and streaks, fur is one
continuous wavy edge; a few big buttons at most; no hand or held thing over the face.

Garment factories return torso_extra(cx, t, w, h, s) drawings (clipped to the torso by the generator): t = torso top,
w/h = torso width/height, the head covers the top ~0.09 h of it. u (torso widths from the centre, + = screen right)
and v (torso heights down from the top) place everything. f = facing side (+1 right, -1 left).
Hair factories return hat-layer drawings (cx, hcy, W, H, s, f, hp) built on hats.py's construction (imported, unchanged).
dress() adds what lies outside the torso: wrist cuffs / rolled sleeves on the line arms, a trouser stripe on the stick
legs, a rag in a back pocket.
"""
import math, itertools
import make_characters as M
import make_oranges as MO
import coats as C
import hats as HT
from make_characters import INK, mix, poly, catmull, ink_ring

GOLD, GOLD_D, GOLD_L = "#e9b949", "#a8781e", "#f7dc8c"
BRASS = "#d6a23e"
SHIRT = "#f4efe4"
_n = itertools.count(1)
def uid(p): return f"sbd{p}{next(_n)}"

# ---------------------------------------------------------------- drawing helpers
def P(pts, close=False):
    return "M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in pts) + (" Z" if close else "")

def cr(pts, per=8):
    """open Catmull-Rom through pts (hats._cr)"""
    return HT._cr(list(pts), per)

def offset(pts, d):
    """the polyline moved d px along its left normal (screen coords)"""
    out = []
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]; L = math.hypot(tx, ty) or 1
        out.append((x - ty/L*d, y + tx/L*d))
    return out

def line(pts, s, col, w=2.0, op=0.7, cap="round"):
    return (f'<path d="{P(pts)}" stroke="{col}" stroke-width="{w*s:.1f}" fill="none" stroke-linecap="{cap}" '
            f'stroke-linejoin="round" opacity="{op}"/>')

def stitch(pts, s, col, w=1.8, on=6.0, off=4.2, op=0.9):
    """a row of stitches: LONG straight dashes with square ends and short gaps (dash >= 3x gap, never round dots, so a
    row can never read as a row of dots even when the figure is small in frame)"""
    off = 3.0; on = max(9.0, on*1.6); w = max(w, 1.7)
    return (f'<path d="{P(pts)}" stroke="{col}" stroke-width="{w*s:.1f}" stroke-dasharray="{on*s:.1f} {off*s:.1f}" '
            f'fill="none" stroke-linecap="butt" stroke-linejoin="round" opacity="{op}"/>')

def topline(pts, s, col, w=1.5, op=0.7):
    """topstitching on edges (lapels, fronts, hems, flaps) drawn as ONE thin continuous lighter line: it stays a line
    at any size (dashed edge stitching turns into rows of dots in wide shots)"""
    return line(pts, s, col, w, op)

def shape(pts, fill, s, olw=2.4, ol=INK, close=True, extra=""):
    return (f'<path d="{P(pts, close)}" fill="{fill}" stroke="{ol}" stroke-width="{olw*s:.1f}" stroke-linejoin="round" '
            f'stroke-linecap="round" {extra}/>')

def shade_overlay(cx, w, f, op_dark=0.30, op_lit=0.14):
    """a rect that lays the torso's own three bands (lit rim on the back side, shadow on the facing side) over a
    flat panel, so an added panel keeps the bean's shading"""
    gid = uid("g")
    x1, x2 = cx - f*w*0.5, cx + f*w*0.5
    st = ((0, "#ffffff", op_lit), (0.07, "#ffffff", op_lit), (0.16, "#ffffff", 0.0), (0.57, "#000000", 0.0),
          (0.75, "#000000", op_dark), (1, "#000000", op_dark))
    stops = "".join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in st)
    return gid, (f'<defs><linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="{x1:.1f}" y1="0" x2="{x2:.1f}" '
                 f'y2="0">{stops}</linearGradient></defs>')

def panel(pts, fill, cx, w, f, s, olw=2.4, ol=INK, op_dark=0.30, op_lit=0.14, top=-9999, bot=9999):
    """a flat garment panel with the torso's banded shading and an ink edge"""
    gid, defs = shade_overlay(cx, w, f, op_dark, op_lit)
    cid = uid("c")
    out = defs + f'<clipPath id="{cid}"><path d="{P(pts, True)}"/></clipPath>'
    out += f'<path d="{P(pts, True)}" fill="{fill}"/>'
    out += f'<g clip-path="url(#{cid})"><rect x="{cx - w:.1f}" y="{max(top, -2000):.1f}" width="{2*w:.1f}" height="4000" fill="url(#{gid})"/></g>'
    if olw: out += f'<path d="{P(pts, True)}" fill="none" stroke="{ol}" stroke-width="{olw*s:.1f}" stroke-linejoin="round"/>'
    return out

def rot(x, y, a, body):
    return f'<g transform="rotate({a:.1f} {x:.1f} {y:.1f})">{body}</g>'

def button(x, y, r, col, s, olw=2.0, shine=True):
    """a big round button with one short curved glint (no thread holes)"""
    out = f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{col}" stroke="{INK}" stroke-width="{olw*s:.1f}"/>'
    if shine and r > 4.5*s:
        out += (f'<path d="M {x - r*0.55:.1f} {y - r*0.05:.1f} Q {x - r*0.45:.1f} {y - r*0.50:.1f} {x - r*0.02:.1f} {y - r*0.58:.1f}" '
                f'stroke="{mix(col, "#ffffff", 0.6)}" stroke-width="{1.5*s:.1f}" fill="none" stroke-linecap="round" opacity="0.9"/>')
    return out

def strap(pts, wd, fill, s, thread, olw=2.2, inset=2.6):
    """a strap or brace along pts: a filled band with an ink edge and a row of stitches down each edge"""
    a, b = offset(pts, wd/2), offset(pts, -wd/2)
    out = shape(a + b[::-1], fill, s, olw)
    for d in (wd/2 - inset*s, -(wd/2 - inset*s)):
        out += stitch(offset(pts, d), s, thread, 1.5, 5.0, 3.6, 0.95)
    return out

def buckle(x, y, bw, bh, s, col=BRASS, ang=0.0, slot=None, prong=True):
    """a buckle: a rounded metal frame with its open slot and a prong"""
    sl = slot or mix(col, INK, 0.55)
    body = (f'<rect x="{x - bw/2:.1f}" y="{y - bh/2:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="{3*s:.1f}" fill="{col}" '
            f'stroke="{INK}" stroke-width="{2.1*s:.1f}"/>'
            f'<rect x="{x - bw/2 + 3.6*s:.1f}" y="{y - bh/2 + 3.4*s:.1f}" width="{bw - 7.2*s:.1f}" height="{bh - 6.8*s:.1f}" '
            f'rx="{1.6*s:.1f}" fill="{sl}" stroke="{INK}" stroke-width="{1.2*s:.1f}"/>'
            f'<path d="M {x - bw/2 + 2*s:.1f} {y - bh/2 + 1.8*s:.1f} L {x + bw/2 - 4*s:.1f} {y - bh/2 + 1.8*s:.1f}" '
            f'stroke="{mix(col, "#ffffff", 0.55)}" stroke-width="{1.3*s:.1f}" stroke-linecap="round"/>')
    if prong:
        body += (f'<path d="M {x - bw/2 + 2.4*s:.1f} {y:.1f} L {x + 1.5*s:.1f} {y:.1f}" stroke="{col}" stroke-width="{2.6*s:.1f}" '
                 f'stroke-linecap="round"/><path d="M {x - bw/2 + 2.4*s:.1f} {y:.1f} L {x + 1.5*s:.1f} {y:.1f}" stroke="{INK}" '
                 f'stroke-width="{0.9*s:.1f}" stroke-linecap="round" opacity="0.6"/>')
    return rot(x, y, ang, body)

def gold_chain(pts, s, col=GOLD):
    """a watch chain: ONE smooth gold line with an ink edge and a light core (never a dotted line)"""
    d = P(cr(pts, 10))
    return (f'<path d="{d}" stroke="{INK}" stroke-width="{5.0*s:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" stroke="{col}" stroke-width="{3.0*s:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" stroke="{GOLD_L}" stroke-width="{1.0*s:.1f}" fill="none" stroke-linecap="round" opacity="0.9"/>')

def nugget(x, y, r, s, seed=3, col="#f2c94c"):
    """a lumpy gold nugget: an irregular rounded lump, a darker facet stroke and one light glint"""
    import random
    rnd = random.Random(seed)
    pts = [(x + math.cos(a)*r*rnd.uniform(0.72, 1.12), y + math.sin(a)*r*0.82*rnd.uniform(0.75, 1.1))
           for a in [i*2*math.pi/7 for i in range(7)]]
    pts = catmull(pts, 6)
    out = f'<path d="{poly(pts)}" fill="{col}" stroke="{INK}" stroke-width="{2.0*s:.1f}" stroke-linejoin="round"/>'
    out += (f'<path d="M {x - r*0.15:.1f} {y + r*0.55:.1f} Q {x + r*0.1:.1f} {y + r*0.05:.1f} {x + r*0.6:.1f} {y + r*0.15:.1f}" '
            f'stroke="{GOLD_D}" stroke-width="{1.5*s:.1f}" fill="none" stroke-linecap="round"/>')
    out += (f'<path d="M {x - r*0.55:.1f} {y - r*0.05:.1f} Q {x - r*0.45:.1f} {y - r*0.45:.1f} {x - r*0.05:.1f} {y - r*0.52:.1f}" '
            f'stroke="#fff4c8" stroke-width="{1.6*s:.1f}" fill="none" stroke-linecap="round"/>')
    return out

def seal_fob(x, y, s, col=GOLD):
    """a watch fob hanging from (x, y): a short drop, a ring and a shield-shaped seal with an engraved line"""
    out = f'<path d="M {x:.1f} {y:.1f} L {x:.1f} {y + 7*s:.1f}" stroke="{INK}" stroke-width="{4.2*s:.1f}" stroke-linecap="round"/>'
    out += f'<path d="M {x:.1f} {y:.1f} L {x:.1f} {y + 7*s:.1f}" stroke="{col}" stroke-width="{2.4*s:.1f}" stroke-linecap="round"/>'
    y0 = y + 7*s
    sh = [(x - 7*s, y0), (x + 7*s, y0), (x + 6*s, y0 + 8*s), (x, y0 + 14*s), (x - 6*s, y0 + 8*s)]
    out += shape(sh, col, s, 2.0)
    out += line([(x - 3*s, y0 + 4*s), (x + 3*s, y0 + 4*s), (x, y0 + 9*s)], s, GOLD_D, 1.4, 0.9)
    out += line([(x - 4.5*s, y0 + 2*s), (x - 3.5*s, y0 + 7*s)], s, "#fff4c8", 1.3, 0.9)
    return out

def smudge(pts, s, col, w=12.0, op=0.35, skew=0.35):
    """soot: ONE flat smudge shape, a single tapered closed path in one flat colour (no layered blur, never a spot):
    widest a little before the middle, tapering to soft points at both ends"""
    cl = cr(pts, 10); n = len(cl)
    wd = lambda t: w*s*0.5*(math.sin(math.pi*t)**0.75)*(1 + skew*(0.5 - t))
    a = offset(cl, 1.0); b = offset(cl, -1.0)
    left = [(x + (ax - x)*wd(i/(n - 1)), y + (ay - y)*wd(i/(n - 1))) for i, ((x, y), (ax, ay)) in enumerate(zip(cl, a))]
    right = [(x + (bx - x)*wd(i/(n - 1)), y + (by - y)*wd(i/(n - 1))) for i, ((x, y), (bx, by)) in enumerate(zip(cl, b))]
    return f'<path d="{P(left + right[::-1], True)}" fill="{col}" opacity="{op}"/>'

def flap_pocket(x0, y0, pw, ph, base, s, thread, btn=BRASS, item="", flap_h=None, olw=2.2):
    """a patch pocket: body, a row of stitches round its inside, a pointed flap with stitching and a big button"""
    body = mix(base, INK, 0.06); dark = mix(base, INK, 0.24)
    x1, y1 = x0 + pw, y0 + ph
    out = item
    pts = [(x0, y0), (x1, y0), (x1, y1 - 4*s), (x1 - 4*s, y1), (x0 + 4*s, y1), (x0, y1 - 4*s)]
    out += shape(pts, body, s, olw)
    i = 3.4*s
    out += stitch([(x0 + i, y0 + 4*s), (x0 + i, y1 - i), (x1 - i, y1 - i), (x1 - i, y0 + 4*s)], s, thread, 1.5, 4.6, 3.4)
    fh = flap_h or ph*0.38
    fl = [(x0 - 1.5*s, y0 - 2*s), (x1 + 1.5*s, y0 - 2*s), (x1 + 1*s, y0 + fh*0.62), ((x0 + x1)/2, y0 + fh), (x0 - 1*s, y0 + fh*0.62)]
    out += shape(fl, dark, s, olw)
    out += stitch([(x0 + 2.6*s, y0 + fh*0.50), ((x0 + x1)/2, y0 + fh - 3.4*s), (x1 - 2.6*s, y0 + fh*0.50)], s, thread, 1.4, 4.0, 3.0)
    if btn: out += button((x0 + x1)/2, y0 + fh - 4.2*s, 4.8*s, btn, s, 1.8)
    return out

def welt(x0, y0, pw, s, base, ang=0.0, item=""):
    """a slit pocket's welt strip, things sticking out of it drawn first"""
    body = f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{pw:.1f}" height="{5.5*s:.1f}" rx="{1.6*s:.1f}" fill="{mix(base, INK, 0.30)}" stroke="{INK}" stroke-width="{1.9*s:.1f}"/>'
    return item + rot(x0 + pw/2, y0, ang, body)

def side_folds(X, V, s, col, us=(0.40,), sides=(-1, 1), op=0.5):
    """soft fold strokes under the arms"""
    out = ""
    for side in sides:
        for u in us:
            out += line(cr([(X(side*u), V(0.20)), (X(side*(u - 0.04)), V(0.30)), (X(side*(u - 0.02)), V(0.40))], 6), s, col, 2.4, op)
            out += line(cr([(X(side*(u + 0.03)), V(0.36)), (X(side*(u - 0.01)), V(0.45))], 6), s, col, 2.0, op*0.8)
    return out

def hem_stitch(X, V, s, col, u0=0.48, u1=0.0, v0=0.885, op=0.85):
    """a row of stitches just inside the round hem, from the side (u0) toward the middle (u1), both sides"""
    out = ""
    for side in (-1, 1):
        pts = cr([(X(side*u0), V(v0)), (X(side*(u0*0.80 + u1*0.20)), V(v0 + 0.065)), (X(side*(u0*0.45 + u1*0.55)), V(v0 + 0.095)),
                  (X(side*u1), V(v0 + 0.105))], 8)
        out += topline(pts, s, col, 1.6, op*0.8)
    return out

# ---------------------------------------------------------------- eng: bib overalls
def overalls(shirt, denim, f, thread="#e8a24a", kerchief="#c8392b"):
    """the youngest engineer: a blue work shirt (collar points, a red neckerchief knotted at the collar, soft folds under
    the arms) under denim bib overalls: two straps stitched down both edges with brass buckles and buttons, a stitched
    bib with a flap pocket (brass button) and a pencil in its own slot, the waist seam, side buttons, side seams and
    hip pockets with rows of stitches, the fly's J-stitch"""
    dn_d, dn_l = mix(denim, INK, 0.30), mix(denim, INK, 0.50)
    sh_d = mix(shirt, INK, 0.38)
    k_d, k_l = mix(kerchief, INK, 0.38), mix(kerchief, "#ffffff", 0.35)
    def draw(cx, t, w, h, s):
        X = lambda u: cx + u*w; V = lambda v: t + v*h
        out = ""
        # the shirt: soft folds under the arms, the placket line
        out += side_folds(X, V, s, sh_d, (0.40,))
        out += line([(X(f*0.03), V(0.20)), (X(f*0.03), V(0.36))], s, sh_d, 2.0, 0.6)
        # the overalls: bib and trousers in one shaded panel
        by = V(0.34)
        bib = [(X(-0.27), by), (X(0.27), by), (X(0.285), V(0.62)), (X(0.31), V(0.70)), (X(0.66), V(1.15)), (X(-0.66), V(1.15)),
               (X(-0.31), V(0.70)), (X(-0.285), V(0.62))]
        out += panel(bib, denim, cx, w, f, s, 2.6)
        i = 4.6*s
        out += stitch([(X(-0.27) + i, by + 5*s), (X(0.27) - i, by + 5*s)], s, thread)
        out += stitch([(X(-0.27) + i, by + 9.5*s), (X(0.27) - i, by + 9.5*s)], s, thread, 1.4, 5.0, 3.8, 0.75)
        for side in (-1, 1):
            out += stitch([(X(side*0.27) - side*i, by + 5*s), (X(side*0.285) - side*i, V(0.62)), (X(side*0.31) - side*i, V(0.70)),
                           (X(side*0.66) - side*1.4*i, V(1.15))], s, thread)
        # the waist seam across the front, side buttons, hip pockets, the fly
        out += line([(X(-0.30), V(0.695)), (X(0.30), V(0.695))], s, dn_l, 2.2, 0.8)
        out += stitch([(X(-0.295) + 2*s, V(0.695) + 4.5*s), (X(0.295) - 2*s, V(0.695) + 4.5*s)], s, thread)
        for side in (-1, 1):
            pk = cr([(X(side*0.16), V(0.715)), (X(side*0.20), V(0.80)), (X(side*0.36), V(0.86))], 8)
            out += line(pk, s, dn_l, 2.4, 0.85)
            out += stitch(offset(pk, side*4.2*s), s, thread, 1.5, 4.6, 3.4)
            out += button(X(side*0.325), V(0.735), 5.6*s, BRASS, s)
        fly = cr([(X(f*0.07), V(0.72)), (X(f*0.07), V(0.90)), (X(f*0.035), V(0.965)), (X(0.0), V(0.975))], 8)
        out += stitch(fly, s, thread)
        out += line([(X(0.0), V(0.72)), (X(0.0), V(1.02))], s, dn_l, 2.0, 0.6)
        out += line(cr([(X(-0.10), V(0.93)), (X(-0.04), V(0.97)), (X(0.02), V(1.0))], 6), s, dn_l, 2.0, 0.45)
        # the bib pocket (flap, brass button) and the pencil slot on the facing side
        px0, px1 = sorted((X(-f*0.21), X(f*0.03)))
        out += flap_pocket(px0, V(0.43), px1 - px0, h*0.155, denim, s, thread, BRASS)
        sx0, sx1 = sorted((X(f*0.07), X(f*0.155)))
        pen = C.pencil((sx0 + sx1)/2 - 3.25*s, V(0.415) + 6*s, s, f*7)
        sl = [(sx0, V(0.41)), (sx1, V(0.41)), (sx1, V(0.575)), (sx0, V(0.575))]
        out += pen + shape(sl, mix(denim, INK, 0.06), s, 2.2)
        out += stitch([((sx0 + sx1)/2, V(0.41) + 4*s), ((sx0 + sx1)/2, V(0.575) - 3*s)], s, thread, 1.4, 4.2, 3.2)
        # the straps from behind the shoulders to brass buckles over the bib's buttons
        for side in (-1, 1):
            sp = cr([(X(side*0.33), V(-0.05)), (X(side*0.315), V(0.12)), (X(side*0.255), V(0.29))], 8)
            out += strap(sp, 12.5*s, mix(denim, "#ffffff", 0.04), s, thread)
            ang = math.degrees(math.atan2(sp[-1][1] - sp[-4][1], sp[-1][0] - sp[-4][0])) - 90
            out += button(X(side*0.245), V(0.36), 5.4*s, BRASS, s)
            out += buckle(X(side*0.252), V(0.312), 17*s, 13*s, s, BRASS, ang, slot=dn_d, prong=False)
        # the collar points and the neckerchief (band, two tails, the knot)
        for side in (-1, 1):
            out += shape([(X(side*0.025), V(0.075)), (X(side*0.25), V(0.01)), (X(side*0.165), V(0.215))], mix(shirt, "#ffffff", 0.18), s, 2.0)
            out += line([(X(side*0.05), V(0.09)), (X(side*0.15), V(0.18))], s, sh_d, 1.6, 0.6)
        kx, ky = X(f*0.015), V(0.165)
        band = cr([(X(-0.20), V(0.06)), (X(-0.08), V(0.15)), (kx, ky), (X(0.08), V(0.15)), (X(0.20), V(0.06))], 8)
        out += f'<path d="{P(band)}" stroke="{INK}" stroke-width="{12*s:.1f}" fill="none" stroke-linecap="round"/>'
        out += f'<path d="{P(band)}" stroke="{kerchief}" stroke-width="{7.6*s:.1f}" fill="none" stroke-linecap="round"/>'
        for tip, wid, ln in ((f*0.115, 0.06, 0.33), (-f*0.065, 0.05, 0.30)):
            tx, ty = X(tip), V(ln)
            dx = tip*w*0.35
            tl = [(kx - 6*s + dx*0.2, ky + 2*s), (kx + 6*s + dx*0.2, ky + 2*s), (tx + 6*s, ty - 11*s), (tx, ty), (tx - 6*s, ty - 9*s)]
            out += shape(tl, kerchief, s, 2.1)
            out += line([(kx + dx*0.25, ky + 6*s), (tx + 0.5*s, ty - 7*s)], s, k_d, 1.8, 0.85)
        knot = catmull([(kx - 9*s, ky - 5*s), (kx + 1*s, ky - 8*s), (kx + 10*s, ky - 4*s), (kx + 9*s, ky + 6*s),
                        (kx - 1*s, ky + 8*s), (kx - 9*s, ky + 5*s)], 6)
        out += f'<path d="{poly(knot)}" fill="{kerchief}" stroke="{INK}" stroke-width="{2.1*s:.1f}" stroke-linejoin="round"/>'
        out += line([(kx - 5*s, ky + 4*s), (kx + 1*s, ky - 1*s), (kx + 6*s, ky + 3*s)], s, k_d, 1.6, 0.9)
        out += line([(kx - 5*s, ky - 4*s), (kx + 3*s, ky - 5*s)], s, k_l, 1.8, 0.9)
        return out
    return draw

# ---------------------------------------------------------------- owner and miner: an open coat over a waistcoat
def _open_coat(cx, t, w, h, s, f, base, *, waist, pants, shirt=SHIRT, lapel=None, lapel_top=True, edge_col=None,
               coat_btn=GOLD, vest_btn=None, roll=0.40):
    """the parts both coats share: trousers under the open front, the waistcoat with its V-neck and buttons, the
    shirt V, the lapels (notched), the coat's front edges with a row of stitches, flapped hip pockets, side folds and
    the hem's stitching. Returns (svg, X, V, edge(v, side) -> x of the front edge)"""
    X = lambda u: cx + u*w; V = lambda v: t + v*h
    lap = lapel or mix(base, INK, 0.16)
    ln = C.shade_line(base); lt = mix(base, "#ffffff", 0.32)
    def edge(v, side): return X(side*(0.11 + 0.36*max(0.0, v - roll)))
    out = ""
    # trousers showing under the waistcoat's points, between the fronts
    out += panel([(X(-0.40), V(0.78)), (X(0.40), V(0.78)), (X(0.40), V(1.12)), (X(-0.40), V(1.12))], mix(pants, INK, 0.15), cx, w, f, s, 0)
    out += line([(X(0.0), V(0.86)), (X(0.0), V(1.05))], s, mix(pants, INK, 0.5), 2.0, 0.7)
    # the waistcoat: from the neck to its two points, its V-neck open on the shirt
    # its outline follows the lapels (neck -> under the lapel -> the roll point) and then the coat's front edge, so no
    # square corner of it ever shows at the shoulders beside the lapels
    def vside(side):
        top = [(X(side*0.14), V(-0.06)), (X(side*0.24), V(0.10)), (X(side*0.29), V(0.215)), (X(side*0.13), V(roll))]
        down = [(edge(v, side) + side*0.03*w, V(v)) for v in [roll + 0.05 + k*(0.84 - roll - 0.05)/6 for k in range(7)]]
        return top + down
    r_, l_ = vside(1), vside(-1)
    vests = r_ + [(X(0.14), V(0.905)), (X(0.0), V(0.835)), (X(-0.14), V(0.905))] + l_[::-1]
    out += panel(vests, waist, cx, w, f, s, 2.2, op_dark=0.22)
    wl = mix(waist, "#ffffff", 0.28)
    out += topline([(X(-0.27), V(0.83)), (X(-0.14), V(0.885)), (X(0.0), V(0.82)), (X(0.14), V(0.885)), (X(0.27), V(0.83))], s, wl, 1.5, 0.6)
    out += line([(X(f*0.012), V(0.33)), (X(f*0.012), V(0.835))], s, mix(waist, INK, 0.5), 2.2, 0.85)
    for side in (-1, 1):   # pull creases from the buttons
        out += line(cr([(X(side*0.04), V(0.47)), (X(side*0.12), V(0.45)), (X(side*0.20), V(0.47))], 6), s, mix(waist, INK, 0.45), 1.8, 0.5)
        out += line(cr([(X(side*0.05), V(0.70)), (X(side*0.13), V(0.72)), (X(side*0.21), V(0.69))], 6), s, mix(waist, INK, 0.45), 1.8, 0.45)
    # the shirt V inside the waistcoat's V-neck
    sv = [(X(-0.135), V(-0.06)), (X(0.135), V(-0.06)), (X(0.0), V(0.33))]
    out += f'<path d="{P(sv, True)}" fill="{shirt}"/>'
    out += line([(X(0.0), V(0.16)), (X(0.0), V(0.31))], s, mix(shirt, INK, 0.25), 1.4, 0.5)
    out += line([(X(-0.135), V(-0.06)), (X(0.0), V(0.33)), (X(0.135), V(-0.06))], s, INK, 2.1, 1.0, "round")
    return out, X, V, edge, lap, ln, lt

def _coat_front(cx, t, w, h, s, f, base, X, V, edge, lap, ln, lt, *, coat_btn=GOLD, lapel_kind="notch", velvet=False,
                hip=True, roll=0.40, frock=False):
    """lapels and the coat's front edges, drawn over the waistcoat. frock: a frock coat's waist seam across the
    coat at the waistcoat's bottom, the skirts flaring a little below it and the back vent's stroke"""
    out = ""
    for side in (-1, 1):
        # the coat front below the roll point covers the waistcoat outside its edge
        ed = [(edge(v, side), V(v)) for v in [roll + k*(1.12 - roll)/12 for k in range(13)]]
        # the coat panel runs up to the shoulders inside the lapel's inner edge (the lapel covers that edge), so its
        # shading never meets the torso's own in a hard line at the roll point
        cov = [(X(side*0.14), V(-0.25)), (X(side*0.135), V(-0.04)), (X(side*0.11), V(roll))] + ed + \
              [(X(side*0.75), V(1.12)), (X(side*0.75), V(-0.25))]
        from make_characters import cloth_tones
        rim, mid, shd = cloth_tones(base)
        cg = uid("cg")
        xa, xb = cx - f*w*0.5, cx + f*w*0.5
        st = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in ((0, rim), (0.07, rim), (0.16, mid), (0.57, mid), (0.75, shd), (1, shd)))
        out += (f'<defs><linearGradient id="{cg}" gradientUnits="userSpaceOnUse" x1="{xa:.1f}" y1="0" x2="{xb:.1f}" y2="0">{st}'
                f'</linearGradient></defs><path d="{P(cov, True)}" fill="url(#{cg})"/>')
        out += line(ed, s, INK, 2.4, 1.0)
        out += topline(offset(ed, -side*4.4*s), s, lt, 1.5, 0.6)
        # lapel: neck -> roll point -> outer point -> notch -> collar
        lp = [(X(side*0.135), V(-0.04)), (X(side*0.11), V(roll)), (X(side*0.315), V(0.215)), (X(side*0.315), V(0.13)),
              (X(side*0.245), V(0.118)), (X(side*0.295), V(0.03)), (X(side*0.23), V(-0.05))]
        if lapel_kind == "low":
            lp = lp[:4] + [(X(side*0.245), V(0.118)), (X(side*0.20), V(-0.05))]
        out += shape(lp, lap, s, 2.3)
        if velvet:   # velvet: a soft glow down the lapel and a darker roll
            out += line(cr([(X(side*0.20), V(0.12)), (X(side*0.20), V(0.22)), (X(side*0.15), V(0.33))], 6), s,
                        mix(lap, "#d6b8ff", 0.35), 7.0, 0.40)
        out += topline([(X(side*0.292), V(0.215)), (X(side*0.125), V(roll - 0.035))], s, lt, 1.5, 0.6)    # lapel edge topstitch
        out += line([(X(side*0.140), V(0.0)), (X(side*0.118), V(roll - 0.06))], s, mix(lap, INK, 0.45), 1.8, 0.7)   # the roll
        if hip:     # flapped hip pockets
            fx0, fx1 = sorted((X(side*0.30), X(side*0.50)))
            dv = 0.085 if frock else 0.0          # a frock coat's pockets sit in the skirt, under the waist seam
            fl = [(fx0, V(0.735 + dv)), (fx1, V(0.725 + dv)), (fx1, V(0.785 + dv)), (fx0, V(0.795 + dv))]
            out += shape(fl, mix(base, INK, 0.12), s, 2.0)
            out += topline([(fx0 + 3*s, V(0.775 + dv)), (fx1 - 3*s, V(0.766 + dv))], s, lt, 1.4, 0.6)
    out += line([(X(f*0.20), V(0.16)), (X(f*0.255), V(0.175))], s, mix(lap, INK, 0.55), 2.2, 0.9)   # the lapel's buttonhole
    # the coat's buttons on the facing front, buttonholes on the other
    for v in (0.56, 0.71):
        out += button(edge(v, f) + f*9*s, V(v), 6.0*s, coat_btn, s)
        bx = edge(v, -f) - f*10*s
        out += line([(bx - 4*s, V(v)), (bx + 4*s, V(v))], s, mix(base, INK, 0.5), 2.0, 0.85)
    # side folds and the hem's stitching
    out += side_folds(X, V, s, ln, (0.42,), op=0.45)
    for side in (-1, 1):
        hm = cr([(X(side*0.47), V(0.885)), (X(side*0.41), V(0.955)), (edge(1.0, side) + side*4*s, V(0.99))], 8)
        out += topline(hm, s, lt, 1.5, 0.55)
    if frock:
        sd = mix(base, INK, 0.68)
        for side in (-1, 1):
            # the waist seam from the front edge round to the side, a soft flare stroke down each skirt, the vent
            sm = cr([(edge(0.80, side) + side*2*s, V(0.80)), (X(side*0.40), V(0.815)), (X(side*0.62), V(0.80))], 8)
            out += line(sm, s, sd, 3.0, 1.0)
            out += topline([(x, y + 4.5*s) for x, y in sm], s, lt, 1.6, 0.75)
            out += line(cr([(X(side*0.40), V(0.83)), (X(side*0.43), V(0.93)), (X(side*0.48), V(1.04))], 6), s, sd, 2.0, 0.55)
        out += line(cr([(X(-f*0.50), V(0.83)), (X(-f*0.52), V(0.95)), (X(-f*0.55), V(1.06))], 6), s, sd, 2.2, 0.75)
    return out

def owner_suit(base, f, waist="#4a1f33", pants="#3a2732", tie="#e2b13c"):
    """the owner (and ownerp, the same clothes): a maroon sack coat worn open over a dark waistcoat: notched lapels
    with a row of stitches along the edge and a buttonhole, a white shirt with collar points, a gold cravat with a tie
    pin, the waistcoat's buttons, a double gold watch chain (one smooth line) across it from pocket to pocket with a
    seal fob at the middle and the watch peeking from its pocket, a breast pocket with a folded white handkerchief,
    flapped hip pockets, gold coat buttons, folds and hem stitching"""
    def draw(cx, t, w, h, s):
        out, X, V, edge, lap, ln, lt = _open_coat(cx, t, w, h, s, f, base, waist=waist, pants=pants)
        wd = mix(waist, INK, 0.30)
        # collar points and the cravat (clipped to the shirt V), its pin
        for side in (-1, 1):
            out += shape([(X(side*0.02), V(0.10)), (X(side*0.16), V(0.02)), (X(side*0.115), V(0.19))], "#ffffff", s, 1.9)
        cid = uid("c")
        out += f'<clipPath id="{cid}"><path d="{P([(X(-0.135), V(-0.06)), (X(0.135), V(-0.06)), (X(0.0), V(0.33))], True)}"/></clipPath>'
        tb = [(X(-0.03), V(0.14)), (X(0.03), V(0.14)), (X(0.065), V(0.30)), (X(0.0), V(0.36)), (X(-0.065), V(0.30))]
        tie_svg = shape(tb, tie, s, 2.1) + line([(X(-0.01), V(0.17)), (X(0.025), V(0.30))], s, mix(tie, INK, 0.35), 1.6, 0.8)
        tie_svg += shape([(X(-0.045), V(0.10)), (X(0.045), V(0.10)), (X(0.032), V(0.15)), (X(-0.032), V(0.15))], mix(tie, INK, 0.12), s, 2.0)
        px, py = X(0.0), V(0.225)
        tie_svg += shape([(px, py - 5*s), (px + 4*s, py), (px, py + 5*s), (px - 4*s, py)], "#fff6d6", s, 1.6)   # the tie pin
        out += f'<g clip-path="url(#{cid})">{tie_svg}</g>'
        # waistcoat buttons, welt pockets (the watch peeking from one), the double chain with its fob
        for v in (0.40, 0.505, 0.735):
            out += button(X(f*0.012), V(v), 4.6*s, mix(waist, "#ffffff", 0.25), s, 1.7, shine=False)
        wv = V(0.605)
        for side in (-1, 1):
            x0 = X(side*0.155) - 9*s
            item = ""
            if side == f:
                item = (f'<circle cx="{x0 + 9*s:.1f}" cy="{wv - 3*s:.1f}" r="{7*s:.1f}" fill="{GOLD}" stroke="{INK}" stroke-width="{1.9*s:.1f}"/>'
                        + line([(x0 + 5*s, wv - 6*s), (x0 + 9*s, wv - 8.5*s)], s, "#fff4c8", 1.4, 0.9))
            out += welt(x0, wv, 18*s, s, waist, -side*6, item)
        bx, by = X(f*0.012), V(0.62)
        out += gold_chain([(X(-0.15), V(0.607)), (X(-0.075), V(0.665)), (bx, by)], s)
        out += gold_chain([(bx, by), (X(0.075), V(0.665)), (X(0.15), V(0.607))], s)
        out += f'<rect x="{bx - 7*s:.1f}" y="{by - 2*s:.1f}" width="{14*s:.1f}" height="{4*s:.1f}" rx="{1.8*s:.1f}" fill="{GOLD}" stroke="{INK}" stroke-width="{1.6*s:.1f}"/>'
        out += seal_fob(bx, by + 1*s, s)
        # the coat: lapels, fronts, pockets, buttons
        out += _coat_front(cx, t, w, h, s, f, base, X, V, edge, lap, ln, lt, coat_btn=GOLD)
        # breast pocket on the far side with a folded handkerchief
        fa = -f; x0 = X(fa*0.335) - 14*s; y0 = V(0.385)
        hk = [(x0 + 2*s, y0 + 2*s), (x0 + 5*s, y0 - 8*s), (x0 + 10*s, y0 - 3*s), (x0 + 15*s, y0 - 10*s), (x0 + 20*s, y0 - 3*s),
              (x0 + 25*s, y0 - 7*s), (x0 + 27*s, y0 + 2*s)]
        out += welt(x0, y0, 29*s, s, base, fa*-5, shape(hk, "#fbf8f1", s, 1.6) + line([(x0 + 10*s, y0 - 3*s), (x0 + 12*s, y0 + 1*s)], s, "#c9c2b4", 1.2, 0.9))
        return out
    return draw

def miner_coat(base, f, waist="#3b2a4f", pants="#2f2540", velvet="#3f2270", fur="#efe3c6", bow=GOLD):
    """the richest miner alive: a purple frock coat worn open: velvet lapels (a soft glow, a row of stitches along the
    edge), a sheepskin collar round the shoulders drawn as ONE band with a continuous scalloped edge (soft fur strokes
    inside, never separate balls), a big gold bow tie on the shirt's wing collar, a gold nugget stick pin on the
    lapel, a dark waistcoat with a smooth gold chain from pocket to pocket and a nugget fob, hip flaps, gold buttons"""
    fur_d, fur_ln = mix(fur, "#8a6a3a", 0.30), mix(fur, "#6a4a22", 0.45)
    def draw(cx, t, w, h, s):
        out, X, V, edge, lap, ln, lt = _open_coat(cx, t, w, h, s, f, base, waist=waist, pants=pants, lapel=velvet)
        # wing collar points
        for side in (-1, 1):
            out += shape([(X(side*0.02), V(0.12)), (X(side*0.14), V(0.06)), (X(side*0.10), V(0.20))], "#ffffff", s, 1.9)
        # waistcoat buttons, welts, the chain with a nugget fob
        for v in (0.40, 0.505, 0.735):
            out += button(X(f*0.012), V(v), 4.6*s, GOLD, s, 1.7, shine=False)
        wv = V(0.605)
        for side in (-1, 1):
            out += welt(X(side*0.155) - 9*s, wv, 18*s, s, waist, -side*6)
        bx, by = X(f*0.012), V(0.62)
        out += gold_chain([(X(-0.15), V(0.607)), (X(-0.075), V(0.67)), (bx, by)], s)
        out += gold_chain([(bx, by), (X(0.075), V(0.67)), (X(0.15), V(0.607))], s)
        out += f'<path d="M {bx:.1f} {by:.1f} L {bx:.1f} {by + 9*s:.1f}" stroke="{INK}" stroke-width="{4.2*s:.1f}" stroke-linecap="round"/>'
        out += f'<path d="M {bx:.1f} {by:.1f} L {bx:.1f} {by + 9*s:.1f}" stroke="{GOLD}" stroke-width="{2.4*s:.1f}" stroke-linecap="round"/>'
        out += nugget(bx, by + 16*s, 8.5*s, s, 5)
        # the coat with velvet lapels (only below the collar: the fur makes the collar)
        out += _coat_front(cx, t, w, h, s, f, base, X, V, edge, lap, ln, lt, coat_btn=GOLD, velvet=True, frock=True)
        # the sheepskin collar round the shoulders: one band per side from the lapel notch up over the shoulder, its
        # lower edge one continuous scalloped line
        for side in (-1, 1):
            top = [(X(side*0.16), V(0.04)), (X(side*0.30), V(-0.06)), (X(side*0.62), V(-0.08))]
            a, b = (X(side*0.62), V(0.135)), (X(side*0.20), V(0.215))
            n = 6; low = []
            for k in range(n*10 + 1):
                q = k/(n*10)
                x = a[0] + (b[0] - a[0])*q; y = a[1] + (b[1] - a[1])*q + 0.02*h*math.sin(q*math.pi)
                bump = abs(math.sin(q*n*math.pi))**0.8*5.2*s
                L = math.hypot(b[0] - a[0], b[1] - a[1]); nx, ny = -(b[1] - a[1])/L, (b[0] - a[0])/L
                if ny < 0: nx, ny = -nx, -ny                         # bumps point down/outward
                low.append((x + nx*bump, y + ny*bump))
            band = top + low
            out += f'<path d="{P(band, True)}" fill="{fur}"/>'
            cid = uid("c")
            inner = line(cr(top, 6), s, fur_d, 9.0, 0.7)
            for k in range(n):                                       # one soft curl stroke inside each scallop
                q = (k + 0.5)/n
                x = a[0] + (b[0] - a[0])*q; y = a[1] + (b[1] - a[1])*q + 0.02*h*math.sin(q*math.pi) - 5*s
                inner += line(cr([(x - 4*s, y - 3*s), (x, y + 1*s), (x + 4*s, y - 2*s)], 5), s, fur_ln, 1.7, 0.75)
            out += f'<clipPath id="{cid}"><path d="{P(band, True)}"/></clipPath><g clip-path="url(#{cid})">{inner}</g>'
            out += f'<path d="{P(band, True)}" fill="none" stroke="{INK}" stroke-width="{2.3*s:.1f}" stroke-linejoin="round"/>'
        # the bow tie over the collar, the nugget stick pin on the facing lapel
        bx, by = X(f*0.01), V(0.215)
        for side in (-1, 1):
            wing = catmull([(bx + side*4*s, by - 5*s), (bx + side*20*s, by - 13*s), (bx + side*30*s, by - 9*s), (bx + side*31*s, by + 7*s),
                            (bx + side*21*s, by + 13*s), (bx + side*4*s, by + 6*s)], 6)
            out += f'<path d="{poly(wing)}" fill="{bow}" stroke="{INK}" stroke-width="{2.3*s:.1f}" stroke-linejoin="round"/>'
            out += line(cr([(bx + side*9*s, by - 2*s), (bx + side*20*s, by - 5*s), (bx + side*27*s, by - 3*s)], 5), s, GOLD_D, 1.7, 0.9)
            out += line(cr([(bx + side*9*s, by + 3*s), (bx + side*19*s, by + 6*s), (bx + side*26*s, by + 6*s)], 5), s, GOLD_D, 1.7, 0.9)
        out += f'<rect x="{bx - 7*s:.1f}" y="{by - 8*s:.1f}" width="{14*s:.1f}" height="{16*s:.1f}" rx="{4*s:.1f}" fill="#d9a53a" stroke="{INK}" stroke-width="{2.2*s:.1f}"/>'
        out += line([(bx - 3*s, by - 4*s), (bx + 2*s, by - 5*s)], s, GOLD_L, 1.6, 0.9)
        out += nugget(X(f*0.225), V(0.30), 7.5*s, s, 11)          # a plain gold nugget pinned on the lapel
        return out
    return draw

# ---------------------------------------------------------------- rival: the captain's white jacket
def captain_jacket(base, f, board="#1d2a5c", braid=GOLD, btn=GOLD):
    """the perfect boat's captain: a crisp white jacket closed to a stand-up collar edged with gold braid, navy
    shoulder boards with gold edging and bars, a row of four big brass buttons down the front edge, a breast pocket
    with a buttoned flap, a little gold anchor pin, flapped hip pockets, soft folds, hem stitching"""
    def draw(cx, t, w, h, s):
        X = lambda u: cx + u*w; V = lambda v: t + v*h
        ln = mix(base, "#5a6270", 0.55); thread = mix(base, "#5a6270", 0.40)
        n, fa = f, -f
        # the whole jacket re-laid in its white with a light shadow side, so it stays crisp white (not grey plastic)
        out = panel([(X(-0.8), V(-0.3)), (X(0.8), V(-0.3)), (X(0.8), V(1.3)), (X(-0.8), V(1.3))], base, cx, w, f, s, 0,
                    op_dark=0.13, op_lit=0.10)
        out += side_folds(X, V, s, ln, (0.41,), op=0.45)
        for side in (-1, 1):
            out += line(cr([(X(side*0.20), V(0.86)), (X(side*0.12), V(0.92)), (X(side*0.05), V(0.95))], 6), s, ln, 2.0, 0.4)
        # the front edge (the jacket closes over to the facing side) and its buttons
        fe = cr([(X(n*0.05), V(0.19)), (X(n*0.06), V(0.50)), (X(n*0.075), V(1.06))], 8)
        out += line(fe, s, INK, 2.2, 0.9)
        out += topline(offset(fe, n*4.4*s), s, thread, 1.5, 0.7)
        for k in range(3):                   # three big brass buttons (never a long column of small dots)
            v = 0.30 + 0.19*k
            out += button(X(n*0.06) - n*11*s, V(v), 7.2*s, btn, s)
        # breast pocket with a flap on the far side, hip flaps
        px0 = X(fa*0.30) - 0.10*w
        out += flap_pocket(px0, V(0.33), 0.20*w, 0.13*h, base, s, thread, btn)
        for side in (-1, 1):
            # hip pockets: a flap with a pointed middle and a gold button, like the breast pocket's
            fx0, fx1 = sorted((X(side*0.20), X(side*0.44)))
            fl = [(fx0, V(0.705)), (fx1, V(0.70)), (fx1, V(0.75)), ((fx0 + fx1)/2, V(0.79)), (fx0, V(0.755))]
            out += shape(fl, mix(base, "#8a93a4", 0.16), s, 2.0)
            out += topline([(fx0 + 3*s, V(0.742)), ((fx0 + fx1)/2, V(0.775)), (fx1 - 3*s, V(0.737))], s, thread, 1.4, 0.7)
            out += button((fx0 + fx1)/2, V(0.765), 5.0*s, btn, s, 1.8)
        # the gold anchor pin on the facing side of the chest
        ax, ay = X(n*0.27), V(0.30)
        anc = (f'<path d="M {ax:.1f} {ay - 8*s:.1f} L {ax:.1f} {ay + 9*s:.1f} M {ax - 6*s:.1f} {ay - 3*s:.1f} L {ax + 6*s:.1f} {ay - 3*s:.1f} '
               f'M {ax - 8*s:.1f} {ay + 3*s:.1f} Q {ax - 7*s:.1f} {ay + 10*s:.1f} {ax:.1f} {ay + 10*s:.1f} Q {ax + 7*s:.1f} {ay + 10*s:.1f} {ax + 8*s:.1f} {ay + 3*s:.1f}"')
        out += anc + f' stroke="{INK}" stroke-width="{4.6*s:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        out += anc + f' stroke="{braid}" stroke-width="{2.4*s:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        out += f'<circle cx="{ax:.1f}" cy="{ay - 10*s:.1f}" r="{3.2*s:.1f}" fill="none" stroke="{INK}" stroke-width="{3.8*s:.1f}"/>'
        out += f'<circle cx="{ax:.1f}" cy="{ay - 10*s:.1f}" r="{3.2*s:.1f}" fill="none" stroke="{braid}" stroke-width="{1.8*s:.1f}"/>'
        # the stand-up collar: two halves meeting under the chin, gold braid along the lower edge
        for side in (-1, 1):
            lo = cr([(X(side*0.44), V(0.09)), (X(side*0.24), V(0.175)), (X(side*0.03), V(0.205))], 8)
            hi = cr([(X(side*0.03), V(0.03)), (X(side*0.20), V(0.0)), (X(side*0.40), V(-0.05))], 8)
            col = lo + hi
            out += shape(col, mix(base, "#ffffff", 0.4), s, 2.3)
            out += line(offset(lo, side*3.8*s), s, INK, 4.4, 1.0)
            out += line(offset(lo, side*3.8*s), s, braid, 2.6, 1.0)
        out += hem_stitch(X, V, s, thread, 0.47, n*0.07)
        return out
    return draw

# ---------------------------------------------------------------- stokers: sooty undershirt, braces, belt
def stoker_shirt(base, f, braces, pants, belt="#3b2a22", soot="#2e2630", buttons="#e8dcc4", seed=0, style="henley", rag=False):
    """a stoker: style "henley" = an undershirt with a ribbed round neck and a short button placket; style "collar" = a
    work shirt with open collar points, a button placket and one chest pocket with a flap and button. Braces stitched
    down both edges with a metal slider and a leather tab buttoned to the waistband, a leather belt with one row of
    long stitches and an iron buckle, the shirt bloused over the belt (two or three long soft folds), and soot as one
    or two FLAT smudge shapes plus one streak (no layered blur, no sets of parallel marks, never spots).
    rag: a dull red cloth tucked into the front hip pocket on the back side, square top, rounded hanging end"""
    def draw(cx, t, w, h, s):
        X = lambda u: cx + u*w; V = lambda v: t + v*h
        ln = C.shade_line(base); dk = mix(base, INK, 0.18)
        out = side_folds(X, V, s, ln, (0.40,), op=0.5)
        # soot first (the braces and belt lie over it)
        if seed == 0:
            out += smudge([(X(-0.22), V(0.40)), (X(-0.10), V(0.44)), (X(0.04), V(0.43)), (X(0.12), V(0.47))], s, soot, 15.0, 0.30)
            out += smudge([(X(0.30), V(0.52)), (X(0.35), V(0.60))], s, soot, 9.0, 0.28)
            out += smudge([(X(0.02), V(0.56)), (X(0.10), V(0.60)), (X(0.21), V(0.61))], s, soot, 4.5, 0.32, 0.0)
        else:
            out += smudge([(X(0.04), V(0.50)), (X(0.14), V(0.47)), (X(0.24), V(0.50))], s, soot, 13.0, 0.30)
            out += smudge([(X(-0.20), V(0.56)), (X(-0.12), V(0.61)), (X(-0.06), V(0.66))], s, soot, 4.5, 0.32, 0.0)
        # trousers below the waist, the belt
        wv = V(0.725)
        out += panel([(X(-0.75), wv), (X(0.75), wv), (X(0.75), V(1.15)), (X(-0.75), V(1.15))], mix(pants, INK, 0.12), cx, w, f, s, 2.4)
        out += line([(X(f*0.03), V(0.80)), (X(f*0.03), V(1.02))], s, mix(pants, INK, 0.5), 2.0, 0.7)
        for side in (-1, 1):
            out += line(cr([(X(side*0.16), V(0.80)), (X(side*0.22), V(0.88)), (X(side*0.38), V(0.92))], 6), s, mix(pants, INK, 0.5), 2.2, 0.75)
        if rag:      # the rag tucked in the back-side front pocket: a square cloth, its top edge showing above the
            rx = X(-f*0.235); rt = V(0.835); rw = 0.15*w      # pocket's opening, the hanging part with a rounded end
            rc = "#9c3a2c"
            cloth = [(rx - rw/2, rt), (rx + rw/2, rt - 0.006*h), (rx + rw/2 + 1.5*s, rt + 0.10*h),
                     (rx + rw*0.30, rt + 0.145*h), (rx - rw*0.10, rt + 0.150*h), (rx - rw*0.42, rt + 0.125*h), (rx - rw/2 - 1*s, rt + 0.06*h)]
            out += shape(cloth[:2] + cr(cloth[1:] + cloth[:1], 5)[1:-1], rc, s, 2.2)
            out += line([(rx + rw*0.05, rt + 0.01*h), (rx - rw*0.02, rt + 0.13*h)], s, mix(rc, INK, 0.40), 2.2, 0.85)   # one fold
            out += line([(rx - rw/2 + 3*s, rt + 3*s), (rx + rw/2 - 3*s, rt + 3*s - 0.006*h)], s, mix(rc, "#ffffff", 0.30), 2.0, 0.8)
            # the pocket's slanted opening across the cloth (the cloth is tucked in under it)
            pk = cr([(X(-f*0.12), V(0.845)), (X(-f*0.22), V(0.875)), (X(-f*0.40), V(0.89))], 6)
            out += line(pk, s, mix(pants, INK, 0.30), 6.0, 1.0) + line(pk, s, INK, 2.2, 0.9)
        # bloused shirt over the belt: two or three long soft folds
        for u0, u1, v0 in ((-0.24, -0.14, 0.60), (0.06, 0.16, 0.62), (0.26, 0.33, 0.58)):
            out += line(cr([(X(u0), V(v0)), (X((u0 + u1)/2 + 0.02), V((v0 + 0.725)/2)), (X(u1), V(0.725))], 6), s, ln, 2.2, 0.45)
        bh = 0.062*h
        out += shape([(X(-0.75), V(0.745)), (X(0.75), V(0.745)), (X(0.75), V(0.745) + bh), (X(-0.75), V(0.745) + bh)], belt, s, 2.2)
        bl = mix(belt, "#ffffff", 0.35)
        out += stitch([(X(-0.75), V(0.745) + bh/2), (X(0.75), V(0.745) + bh/2)], s, bl, 1.7, 9.0, 3.0, 0.75)
        for side in (-1, 1):
            lx = X(side*0.36)
            out += f'<rect x="{lx - 4*s:.1f}" y="{V(0.745) - 3*s:.1f}" width="{8*s:.1f}" height="{bh + 6*s:.1f}" rx="{1.5*s:.1f}" fill="{mix(pants, INK, 0.05)}" stroke="{INK}" stroke-width="{1.8*s:.1f}"/>'
        out += buckle(X(f*0.05), V(0.745) + bh/2, 24*s, bh + 7*s, s, "#a9adb4", 0, slot=belt)
        if style == "henley":   # a ribbed round neck, a short placket with two buttons
            nk = cr([(X(-0.26), V(-0.03)), (X(-0.12), V(0.12)), (X(0.0), V(0.165)), (X(0.12), V(0.12)), (X(0.26), V(-0.03))], 8)
            out += f'<path d="{P(nk)}" stroke="{INK}" stroke-width="{12.5*s:.1f}" fill="none" stroke-linecap="round"/>'
            out += f'<path d="{P(nk)}" stroke="{dk}" stroke-width="{8.2*s:.1f}" fill="none" stroke-linecap="round"/>'
            px = X(f*0.025)
            pl = [(px - 6*s, V(0.17)), (px + 6*s, V(0.17)), (px + 6*s, V(0.36)), (px - 6*s, V(0.36))]
            out += shape(pl, mix(base, "#ffffff", 0.08), s, 1.8, ol=ln)
            for v in (0.225, 0.305):
                out += button(px, V(v), 4.0*s, buttons, s, 1.6, shine=False)
        else:                   # a collared work shirt: placket and buttons, one flapped chest pocket, open collar
            px = X(f*0.02)
            out += line([(px, V(0.16)), (px, V(0.72))], s, mix(base, INK, 0.45), 2.0, 0.8)
            out += line([(px + f*7*s, V(0.17)), (px + f*7*s, V(0.72))], s, mix(base, INK, 0.30), 1.5, 0.55)
            for v in (0.27, 0.60):          # two buttons only (never a column of small dots)
                out += button(px + f*3.5*s, V(v), 4.2*s, buttons, s, 1.6, shine=False)
            qx0, qx1 = sorted((X(f*0.07), X(f*0.25)))
            out += flap_pocket(qx0, V(0.36), qx1 - qx0, 0.15*h, base, s, mix(base, "#ffffff", 0.35), buttons)
            sv = [(X(-0.12), V(-0.06)), (X(0.12), V(-0.06)), (X(0.0), V(0.17))]
            out += f'<path d="{P(sv, True)}" fill="{mix(base, INK, 0.30)}"/>'
            for side in (-1, 1):
                cp = [(X(side*0.02), V(0.15)), (X(side*0.13), V(0.02)), (X(side*0.27), V(-0.02)), (X(side*0.17), V(0.23))]
                out += shape(cp, mix(base, "#ffffff", 0.12), s, 2.1)
                out += line([(X(side*0.06), V(0.15)), (X(side*0.15), V(0.06))], s, mix(base, INK, 0.30), 1.5, 0.6)
        # braces: stitched edges, a slider, a leather tab buttoned to the waistband
        for side in (-1, 1):
            bp = cr([(X(side*0.31), V(-0.06)), (X(side*0.30), V(0.25)), (X(side*0.275), V(0.50)), (X(side*0.26), V(0.64))], 8)
            out += strap(bp, 11.5*s, braces, s, mix(braces, "#ffffff", 0.45))
            sx, sy = X(side*0.298), V(0.33)
            out += rot(sx, sy, -side*3, f'<rect x="{sx - 9*s:.1f}" y="{sy - 5.5*s:.1f}" width="{18*s:.1f}" height="{11*s:.1f}" rx="{2*s:.1f}" fill="#b9bec6" stroke="{INK}" stroke-width="{1.9*s:.1f}"/>'
                       + f'<path d="M {sx - 5*s:.1f} {sy:.1f} L {sx + 5*s:.1f} {sy:.1f}" stroke="#6c7279" stroke-width="{1.8*s:.1f}"/>')
            tx = X(side*0.26)
            tab = [(tx - 4.5*s, V(0.62)), (tx + 4.5*s, V(0.62)), (tx + 3.5*s, V(0.715)), (tx, V(0.73)), (tx - 3.5*s, V(0.715))]
            out += shape(tab, "#6b4630", s, 1.9)
            out += button(tx, V(0.708), 4.2*s, buttons, s, 1.6, shine=False)
        return out
    return draw

# ---------------------------------------------------------------- hair (hat layer), on hats.py's construction
_fr, _arc, _lin, _ramp, _tuck, _strip, _band, _lines, _grad, _hair2, _grown, _needle = (
    HT._hair_frame, HT._arc, HT._lin, HT._ramp, HT._tuck, HT._strip, HT._band, HT._lines, HT._grad, HT._hair2, HT._grown, HT._needle)

def eng_hair(color="#7a4a2c"):
    """the engineer's brown quiff, fuller: the back and crown stand 0.05 W proud, the quiff rises in one wave to a
    rounded crest that leans forward and curls down at its front; a little sideburn in front of the ear on the facing
    side; darker strand lines sweep back from the crest, one lighter band of light along the crest, a darker band
    inside the hairline, lighter at the crown"""
    band, comb, hi = mix(color, INK, 0.34), mix(color, INK, 0.50), mix(color, "#f3c493", 0.45)
    crown = mix(color, "#f3c493", 0.22)
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _fr(cx, hcy, W, f, hp)
        ab = -82.0
        prof = lambda a: 0.016 + 0.034*_lin(a, ab, ab + 16)
        back = _arc(O, ab, -14, prof, 70)
        crest = cr([O(-14, 0.050), U(0.00, 0.575), U(0.12, 0.632), U(0.25, 0.668), U(0.35, 0.660), U(0.412, 0.618),
                    U(0.428, 0.556), U(0.412, 0.488), O(50, 0.030)], 10)
        front = _arc(O, 50, 80, lambda a: 0.030 - 0.026*_lin(a, 54, 80), 20)
        outer = back + crest[1:] + front[1:]
        burn = [U(0.428, 0.083), U(0.410, 0.150), U(0.398, 0.205)]                  # the sideburn's inner edge
        line_ = cr([U(0.335, 0.300), U(0.270, 0.360), U(0.150, 0.396), U(0.030, 0.410), U(-0.090, 0.408),
                    U(-0.200, 0.388), U(-0.290, 0.350)], 6)
        line_ = _tuck(line_, cx, hcy, W, f, r)
        inner = burn + [U(0.392, 0.228)] + line_ + _strip(O, -40, ab, lambda a: 0.034 + 0.026*(1 - _lin(a, -64, ab)))
        gid, defs = _grad(cx, hcy, W, f, ((0, crown), (0.5, color), (1, color)), 0.64, 0.34, 0.10, 0.10)
        det = _band(line_, W, s, band, up=0.030, w=0.040, op=0.55)
        det += _band(burn + [U(0.392, 0.228)], W, s, band, up=0.0, w=0.030, op=0.45)
        det += _lines([cr([U(0.33, 0.600), U(0.15, 0.580), U(-0.03, 0.530), U(-0.23, 0.466)]),
                       cr([U(0.39, 0.545), U(0.20, 0.535), U(0.00, 0.488), U(-0.27, 0.410)]),
                       cr([U(0.36, 0.470), U(0.18, 0.468), U(-0.02, 0.440), U(-0.31, 0.350)]),
                       cr([U(-0.38, 0.330), U(-0.43, 0.230)])], s, 3.0, comb, 0.85)
        det += _lines([cr([U(0.418, 0.505), U(0.392, 0.530), U(0.378, 0.570)])], s, 3.2, comb, 0.9)     # the curl
        det += _lines([cr([U(0.452, 0.195), U(0.458, 0.105)])], s, 2.6, comb, 0.8)                    # sideburn strand
        det += _lines([cr([U(0.20, 0.612), U(0.33, 0.628), U(0.405, 0.592), U(0.402, 0.535)])], s, 3.0, comb, 0.9)   # strand into the tip
        hl = mix(color, "#e0b48a", 0.62)                                                                    # the light band on top
        det += _lines([cr([U(-0.04, 0.555), U(0.08, 0.605), U(0.20, 0.640), U(0.30, 0.648), U(0.37, 0.630)])], s, 10.0, hl, 0.95)
        det += _lines([cr([U(0.10, 0.615), U(0.21, 0.643), U(0.30, 0.650)])], s, 3.2, mix(hl, "#ffffff", 0.45), 0.8)
        return _hair2(s, f, outer, inner, defs, gid, det)
    return draw

def _along(O, a0, a1, d, n=40):
    """a curve running along the hair at depth d(a) head widths outside the head outline (d < 0: inside it)"""
    return [O(a0 + (a1 - a0)*i/n, d(a0 + (a1 - a0)*i/n)) for i in range(n + 1)]

def owner_hair(color="#3a2730", skin="#fefbf6"):
    """the owner: dark hair pomaded into a full side-parted sweep: 0.11 W proud over the crown just past the part,
    parted on the back side with a clear skin-coloured part line; the hair rises from the part and sweeps over the
    top toward the face; comb lines a little LIGHTER than the hair follow the sweep, one broad light shine band on
    the visible top (above the head's outline), the fringe keeps its temple corner and two blocky notches"""
    comb, shine, crown = mix(color, "#b89aa8", 0.30), mix(color, "#e8d6df", 0.65), mix(color, "#8a6a7a", 0.35)
    dark = mix(color, INK, 0.55)
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _fr(cx, hcy, W, f, hp)
        ab, af = -76.0, 64.0
        def prof(a):
            k = 0.3 + 0.7*_lin(a, ab, ab + 16)*_lin(-a, -af, -af + 12)
            return 0.006 + (0.040 + 0.070*math.exp(-((a - 2)/34.0)**2) + 0.010*_ramp(-a, 10, 40))*k
        outer = _arc(O, ab, af, prof, 160)
        corner = [U(0.368, 0.222), U(0.322, 0.318)]
        sweep = [U(0.262, 0.366), U(0.205, 0.382), U(0.192, 0.368), U(0.112, 0.394), U(0.022, 0.410),
                 U(0.008, 0.398), U(-0.080, 0.416), U(-0.150, 0.412)]
        back = [U(-0.215, 0.392), U(-0.265, 0.366), U(-0.312, 0.332)] + _strip(O, -46, ab, lambda a: 0.036 + 0.042*(1 - _lin(a, -58, ab)))
        inner = _tuck(corner + sweep + back, cx, hcy, W, f, r)
        gid, defs = _grad(cx, hcy, W, f, ((0, crown), (0.55, color), (1, color)), 0.62, 0.36, 0.05, 0.10)
        det = _band(sweep + corner[::-1], W, s, mix(color, INK, 0.5), up=0.022, w=0.032, op=0.6)
        ap = -25.0                                            # the part's angle
        # comb lines sweeping from the part over the top toward the face (lighter than the hair)
        det += _lines([_along(O, ap + 4, af - 8, lambda a: prof(a)*0.80),
                       _along(O, ap + 2, af - 2, lambda a: prof(a)*0.30),
                       _along(O, ap + 6, af - 12, lambda a: -0.035),
                       cr([U(-0.13, 0.46), U(0.02, 0.455), U(0.16, 0.44), U(0.28, 0.38)])], s, 2.8, comb, 0.9)
        # behind the part: short lines combed down and back
        det += _lines([cr([O(ap - 8, prof(ap - 8)*0.6), O(ap - 26, prof(ap - 26)*0.2), O(ap - 40, -0.03)]),
                       cr([O(ap - 6, -0.02), O(ap - 22, -0.05), O(ap - 32, -0.08)])], s, 2.6, comb, 0.8)
        # the shine: one broad light band on the visible top, a brighter core
        sh = _along(O, ap + 6, 42, lambda a: prof(a)*0.52, 30)
        det += _lines([sh], s, 10.0, shine, 0.9) + _lines([sh[6:-8]], s, 3.2, mix(shine, "#ffffff", 0.5), 0.8)
        # the part: a skin-coloured gap line from the hairline up to near the top, a dark edge on the sweep side
        pt = cr([U(-0.172, 0.405), O(ap - 2, -0.008), O(ap - 10, prof(ap - 10)*0.45), O(ap - 20, prof(ap - 20)*0.80)], 10)
        det += _lines([pt], s, 6.0, dark, 0.85) + _lines([pt[:-6]], s, 2.8, mix(skin, color, 0.30), 0.95)
        return _hair2(s, f, outer, inner, defs, gid, det)
    return draw

def rival_hair(color="#2a2430"):
    """the captain: black hair slicked straight back, glossy: 0.08-0.10 W proud with a slight forward rise over the
    front, a smooth high hairline with a small widow's peak; comb grooves sweep from the hairline back over the top,
    ONE clean broad blue-grey shine band across the visible crown with a near-white core, a darker band inside the
    hairline"""
    comb, shine, core = mix(color, "#000000", 0.45), "#8f9bc8", "#e9edff"
    crown = mix(color, "#6a7090", 0.30)
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _fr(cx, hcy, W, f, hp)
        ab, af = -80.0, 66.0
        def prof(a):
            k = 0.3 + 0.7*_lin(a, ab, ab + 16)*_lin(-a, -af, -af + 12)
            return 0.006 + (0.074 + 0.022*math.exp(-((a - 34)/22.0)**2))*k
        outer = _arc(O, ab, af, prof, 160)
        hl = cr([U(0.372, 0.226), U(0.335, 0.300), U(0.275, 0.362), U(0.180, 0.396), U(0.085, 0.408), U(0.030, 0.386),
                 U(-0.025, 0.410), U(-0.120, 0.418), U(-0.210, 0.400), U(-0.280, 0.368), U(-0.320, 0.330)], 5)
        inner = _tuck(hl, cx, hcy, W, f, r) + _strip(O, -46, ab, lambda a: 0.036 + 0.040*(1 - _lin(a, -60, ab)))
        gid, defs = _grad(cx, hcy, W, f, ((0, crown), (0.6, color), (1, color)), 0.62, 0.36)
        det = _band(hl[3:-3], W, s, mix(color, INK, 0.6), up=0.022, w=0.032, op=0.6)
        grooves = []
        for (u0, v0), (u1, v1) in (((0.30, 0.37), (0.02, 0.585)), ((0.17, 0.42), (-0.10, 0.575)), ((0.05, 0.425), (-0.20, 0.545)),
                                   ((-0.08, 0.435), (-0.30, 0.49)), ((-0.20, 0.42), (-0.38, 0.40))):
            grooves.append(cr([U(u0, v0), U((u0 + u1)/2 + 0.03, (v0 + v1)/2 + 0.035), U(u1, v1)], 8))
        grooves.append(_along(O, -60, af - 6, lambda a: prof(a)*0.82))
        det += _lines(grooves, s, 3.0, comb, 0.9)
        band_ = _along(O, -42, 44, lambda a: prof(a)*0.50, 40)
        det += _lines([band_], s, 11.0, shine, 0.85) + _lines([band_[8:-10]], s, 3.4, core, 0.9)
        return _hair2(s, f, outer, inner, defs, gid, det)
    return draw

def stoker_spiky(color="#c4622d"):
    """stoker 1: messy ginger hair: a solid mass 0.07 W proud over the crown with six big irregular tufts of different
    sizes, all on the top and swept toward the face (each rises slowly from the back and drops steeply at its front,
    so its tip leans forward), none at ear level; two or three darker strand lines in the mass and up the biggest
    tufts, one lighter orange highlight stroke across the top, a darker band inside the hairline"""
    band, strand, hi = mix(color, INK, 0.38), mix(color, INK, 0.50), mix(color, "#ffd9a8", 0.55)
    crown = mix(color, "#ffb27a", 0.30)
    tufts = ((-56, 16, 0.045), (-40, 25, 0.125), (-14, 19, 0.080), (6, 25, 0.140), (31, 14, 0.050))
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _fr(cx, hcy, W, f, hp)
        ab, af = -76.0, 66.0
        def mass(a): return 0.006 + 0.064*(0.3 + 0.7*_lin(a, ab, ab + 14)*_lin(-a, -af, -af + 14))
        def tuft(a):
            best = 0.0
            for a0, w, hgt in tufts:
                q = (a - a0)/w
                if 0 <= q <= 1: v = hgt*q**1.5
                elif 1 < q <= 1.32: v = hgt*(1 - (q - 1)/0.32)**1.3
                else: v = 0.0
                best = max(best, v)
            return best
        prof = lambda a: mass(a) + tuft(a)
        outer = _arc(O, ab, af, prof, 420)
        hairline = [U(0.395, 0.215), U(0.345, 0.300), U(0.300, 0.352), U(0.262, 0.372), U(0.232, 0.350),
                    U(0.190, 0.392), U(0.110, 0.408), U(0.040, 0.414), U(0.000, 0.392), U(-0.040, 0.418),
                    U(-0.120, 0.422), U(-0.200, 0.404), U(-0.262, 0.372), U(-0.305, 0.345)]
        inner = _tuck(hairline, cx, hcy, W, f, r) + _strip(O, -44, ab, lambda a: 0.034 + 0.032*(1 - _lin(a, -62, ab)))
        gid, defs = _grad(cx, hcy, W, f, ((0, crown), (0.55, color), (1, color)), 0.60, 0.34)
        det = _band(hairline, W, s, band, up=0.020, w=0.032, op=0.6)
        st = []
        for a0, w, hgt in (tufts[1], tufts[3], tufts[2]):     # up the three biggest tufts
            st.append(cr([O(a0 + 0.15*w, -0.02), O(a0 + 0.55*w, mass(a0) + 0.25*hgt), O(a0 + 0.92*w, mass(a0) + 0.62*hgt)]))
        st.append(_along(O, -40, 40, lambda a: -0.035, 20))
        det += _lines(st, s, 2.8, strand, 0.85)
        det += _lines([cr([O(-36, mass(-36)*0.5), O(-22, mass(-22) + 0.035), O(-16, mass(-16) + 0.06)]),
                       cr([O(10, mass(10)*0.5), O(20, mass(20) + 0.04), O(26, mass(26) + 0.07)])], s, 6.0, hi, 0.85)
        return _hair2(s, f, outer, inner, defs, gid, det)
    return draw

def stoker_bowl(color="#3e2c24"):
    """stoker 2: the dark brown bowl cut, round and full (0.13 W proud on top), the fringe cut in four big irregular
    locks, the sides tapering to points at ear height; strands combed forward and down toward the fringe, one lighter
    brown highlight arc across the crown, a darker band inside the fringe"""
    band, strand, hi = mix(color, INK, 0.45), mix(color, INK, 0.55), mix(color, "#c9946a", 0.60)
    crown = mix(color, "#9a7050", 0.35)
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _fr(cx, hcy, W, f, hp)
        ab, af = -79.0, 79.0
        def prof(a):
            k = 0.35 + 0.65*_lin(abs(a), 79, 62)
            return 0.006 + (0.050 + 0.074*math.cos(math.radians(a))**2)*k
        outer = _arc(O, ab, af, prof, 160)
        # four locks: (u, v) with the lock tips hanging a little lower, uneven widths
        fr = [U(0.270, 0.352), U(0.236, 0.372), U(0.205, 0.402), U(0.150, 0.380), U(0.098, 0.372), U(0.060, 0.408),
              U(0.000, 0.392), U(-0.060, 0.380), U(-0.110, 0.415), U(-0.165, 0.395), U(-0.215, 0.375), U(-0.250, 0.388)]
        side = lambda k, p0: cr([p0, U(k*0.300, 0.310), U(k*0.340, 0.230), U(k*0.392, 0.125)], 6)
        fr = _tuck(fr, cx, hcy, W, f, r)
        inner = side(1, U(0.270, 0.352))[::-1][:-1] + fr + side(-1, U(-0.250, 0.388))[1:]
        gid, defs = _grad(cx, hcy, W, f, ((0, crown), (0.55, color), (1, color)), 0.62, 0.36)
        det = _band(fr[1:-1], W, s, band, up=0.028, w=0.034, op=0.6)
        st = []
        for (u0, v0), (u1, v1) in (((-0.34, 0.50), (-0.13, 0.405)), ((-0.20, 0.585), (0.00, 0.40)),
                                   ((-0.04, 0.615), (0.13, 0.385)), ((0.12, 0.60), (0.25, 0.375))):
            st.append(cr([U(u0, v0), U((u0 + u1)/2 + 0.04, (v0 + v1)/2 + 0.05), U(u1, v1)], 8))
        det += _lines(st, s, 2.8, strand, 0.85)
        det += _lines([_along(O, -40, -4, lambda a: prof(a)*0.55, 20)], s, 8.0, hi, 0.75)
        det += _lines([_along(O, 6, 24, lambda a: prof(a)*0.55, 10)], s, 6.0, hi, 0.55)
        return _hair2(s, f, outer, inner, defs, gid, det)
    return draw

def miner_hair(base="#b9b6bf", crown="#dcd9e0", band="#8d8996", strand="#77737f", hi="#f1f0f4"):
    """the miner: wild grey hair: a receding side-parted cut made fuller (0.06-0.07 W proud), with soft rounded curls
    swept back over both ears (two or three per side, each a rounded hook curling backward, all within 0.07 W of the
    head) instead of points; darker strand lines along the sweep, a curl stroke in each curl, one bright band of light
    on the crown, a darker band inside the hairline"""
    curls_b = ((-92, 8, 0.022), (-80, 9, 0.030), (-68, 7, 0.020))     # (centre angle, half width, height)
    curls_f = ((86, 8, 0.026), (74, 8, 0.020))
    def draw(cx, hcy, W, H, s, f, hp):
        r, O, U = _fr(cx, hcy, W, f, hp)
        ab, af = -104.0, 96.0
        def base_p(a):
            end = _ramp(a, ab, ab + 20)*_ramp(-a, -af, -af + 20)
            quiff = 0.034*math.exp(-((a - 18)/24.0)**2)
            return 0.010 + (0.036 + quiff)*end
        def curl(a):
            best = 0.0
            for c0, hw, hgt in curls_b + curls_f:
                q = (a - c0)/hw
                if -1 <= q <= 1:
                    sk = q - 0.45*(1 if c0 < 0 else -1)*(1 - q*q)   # each curl leans toward the back
                    best = max(best, hgt*max(0.0, 1 - sk*sk)**0.6)
            return best
        prof = lambda a: base_p(a) + curl(a)
        outer = _arc(O, ab, af, prof, 260)
        side_f = [O(af, -0.004), U(0.430, -0.060), U(0.404, 0.010), U(0.380, 0.080), U(0.362, 0.170), U(0.340, 0.240)]
        line_ = [U(0.312, 0.300), U(0.270, 0.360), U(0.215, 0.388), U(0.130, 0.384), U(0.060, 0.392), U(0.010, 0.376),
                 U(-0.050, 0.398), U(-0.120, 0.418), U(-0.200, 0.414), U(-0.260, 0.378), U(-0.305, 0.320)]
        side_b = [U(-0.338, 0.240), U(-0.362, 0.160), U(-0.385, 0.070), U(-0.405, 0.000), U(-0.436, -0.060)]
        inner = _tuck(side_f + line_ + side_b, cx, hcy, W, f, r, d=0.03, vmin=0.22)
        gid, defs = _grad(cx, hcy, W, f, ((0, crown), (0.55, base), (1, base)), 0.58, 0.30)
        det = _band(line_, W, s, band, up=0.016, w=0.030, op=0.85)
        det += _band(side_f[2:], W, s, band, up=0.0, w=0.028, op=0.55) + _band(side_b[:-1], W, s, band, up=0.0, w=0.028, op=0.55)
        det += _lines([cr([U(0.26, 0.47), U(0.10, 0.515), U(-0.10, 0.52), U(-0.30, 0.455)]),
                       cr([U(0.30, 0.41), U(0.16, 0.455), U(-0.02, 0.465), U(-0.24, 0.435), U(-0.38, 0.34)]),
                       cr([U(0.05, 0.55), U(-0.12, 0.55), U(-0.30, 0.49)])], s, 3.0, strand, 0.85)
        cl = []
        for c0, hw, hgt in curls_b + curls_f:                 # a hooked curl stroke inside each curl
            bk = -1 if c0 < 0 else 1
            cl.append(cr([O(c0 + bk*0.5*hw, base_p(c0) - 0.012), O(c0 - bk*0.1*hw, base_p(c0) + 0.55*hgt),
                          O(c0 - bk*0.6*hw, base_p(c0) + 0.50*hgt), O(c0 - bk*0.55*hw, base_p(c0) + 0.22*hgt)], 6))
        det += _lines(cl, s, 2.6, strand, 0.8)
        det += _lines([cr([U(0.20, 0.555), U(0.32, 0.525), U(0.40, 0.46)])], s, 6.0, hi, 0.85)
        return _hair2(s, f, outer, inner, defs, gid, det)
    return draw

# ---------------------------------------------------------------- outside the torso: cuffs, sleeves, stripes, rag
def _arms(c, pose, cx, oy):
    """(side, shoulder, m1, elbow, m2, hand) of each arm exactly as make_characters._character draws it"""
    seat = pose.startswith("seat_"); arm = pose[5:] if seat else pose
    cc = dict(c); cc["leg_len"] = MO.same_height(c, seat)
    g = MO.geom(cc, oy, cx); s = g["s"]; f = c.get("face_dir", 1)
    egg = M.BUILDS[c.get("build", "regular")]["egg"]
    tp = M.bean_shape(cx, g["top"], g["tw"], g["th"], f, c["seed"] + 1, egg)
    out = []
    for side, el, hd in MO.hands(cc, arm, cx, oy):
        sy = g["top"] + 0.15*g["th"]
        cand = [p for p in tp if (p[0] - cx)*side > 0]
        sx = min(cand, key=lambda p: abs(p[1] - sy))[0] - side*2*s
        m1 = ((sx + el[0])/2 + side*3*s, (sy + el[1])/2); m2 = ((el[0] + hd[0])/2, (el[1] + hd[1])/2)
        out.append((side, (sx, sy), m1, el, m2, hd))
    return out, s, f, g

def _band_on(p, u, hw, ln, fill, s, olw=2.1, rx=2.6):
    ang = math.degrees(math.atan2(u[1], u[0])) - 90
    body = (f'<rect x="{p[0] - hw:.1f}" y="{p[1] - ln/2:.1f}" width="{2*hw:.1f}" height="{ln:.1f}" rx="{rx*s:.1f}" fill="{fill}" '
            f'stroke="{INK}" stroke-width="{olw*s:.1f}"/>')
    return rot(p[0], p[1], ang, body)

def _arm_path(sh, m1, el, m2, hd, n=24):
    """the arm's centre line as the generator draws it: shoulder -> m1 straight, a quadratic over the elbow to m2,
    m2 -> hand straight; returned from the HAND back to the shoulder with the arc length of each point"""
    pts = [sh, m1] + [((1-q)**2*m1[0] + 2*(1-q)*q*el[0] + q*q*m2[0], (1-q)**2*m1[1] + 2*(1-q)*q*el[1] + q*q*m2[1])
                      for q in [k/n for k in range(1, n + 1)]] + [hd]
    pts = pts[::-1]; acc = [0.0]
    for p0, p1 in zip(pts, pts[1:]): acc.append(acc[-1] + math.dist(p0, p1))
    return pts, acc

def _at(path, d):
    """(point, unit direction toward the hand) at arc length d from the hand"""
    pts, acc = path
    for i in range(1, len(pts)):
        if acc[i] >= d or i == len(pts) - 1:
            q = (d - acc[i-1])/max(1e-6, acc[i] - acc[i-1]); q = min(1.0, max(0.0, q))
            x = pts[i-1][0] + (pts[i][0] - pts[i-1][0])*q; y = pts[i-1][1] + (pts[i][1] - pts[i-1][1])*q
            dx, dy = pts[i-1][0] - pts[i][0], pts[i-1][1] - pts[i][1]; L = math.hypot(dx, dy) or 1
            return (x, y), (dx/L, dy/L)
    return pts[0], (0.0, 1.0)

def _hand_key(hd, s):
    return f'<circle cx="{hd[0]:.1f}" cy="{hd[1]:.1f}" r="{M.HAND_R*s:.1f}" fill="{INK}"/>'

def wrist_cuffs(c, pose, cx, oy, sleeve, cuff=SHIRT, trim=None, rings=0):
    """at each wrist of the line arm: the sleeve's end (a short band a little wider than the arm) and the shirt cuff
    peeking out under it, each band laid ACROSS the arm at a fixed distance up the arm's own path from the hand (so it
    wraps the arm in every pose), the ball hand redrawn over its edge; trim = gold braid rings on the sleeve end.
    Returns [(hand key, svg)] per arm, to go right after that arm's own hand (the arm in front covers the other cuff)"""
    arms, s, f, g = _arms(c, pose, cx, oy)
    res = []
    for side, sh, m1, el, m2, hd in arms:
        path = _arm_path(sh, m1, el, m2, hd)
        hr = M.HAND_R*s
        pc, uc = _at(path, hr + 3.2*s)
        ps, us = _at(path, hr + 11.5*s)
        out = ""
        if cuff: out += _band_on(pc, uc, 9.6*s, 7.0*s, cuff, s, 1.9, 2.0)
        out += _band_on(ps, us, 11.6*s, 12.0*s, sleeve, s, 2.1, 3.0)
        if trim:
            for k in range(rings):
                q, u = _at(path, hr + (11.5 - 2.6 + 5.2*k)*s)
                a = (q[0] - u[1]*10.2*s, q[1] + u[0]*10.2*s); b = (q[0] + u[1]*10.2*s, q[1] - u[0]*10.2*s)
                out += f'<path d="M {a[0]:.1f} {a[1]:.1f} L {b[0]:.1f} {b[1]:.1f}" stroke="{trim}" stroke-width="{2.4*s:.1f}" stroke-linecap="butt"/>'
        else:
            q, u = _at(path, hr + 14.0*s)
            a = (q[0] - u[1]*9.5*s, q[1] + u[0]*9.5*s); b = (q[0] + u[1]*9.5*s, q[1] - u[0]*9.5*s)
            out += f'<path d="M {a[0]:.1f} {a[1]:.1f} L {b[0]:.1f} {b[1]:.1f}" stroke="{mix(sleeve, INK, 0.45)}" stroke-width="{1.6*s:.1f}" opacity="0.8"/>'
        out += _hand_key(hd, s)
        res.append((_hand_key(hd, s), out))
    return res

def rolled_sleeves(c, pose, cx, oy, sleeve):
    """a stoker's short sleeve rolled up: a short tube round the ROOT of each line arm (centred on the arm's first
    segment, its top tucked into the shoulder), the arm line coming out of its open end, and the rolled band drawn
    ACROSS the arm at the end. Returns [(hand key, svg)] per arm"""
    arms, s, f, g = _arms(c, pose, cx, oy)
    res = []
    dk = mix(sleeve, INK, 0.25); lt = mix(sleeve, "#ffffff", 0.12)
    for side, sh, m1, el, m2, hd in arms:
        path = _arm_path(sh, m1, el, m2, hd)
        total = path[1][-1]
        q0, u0 = _at(path, total - 0.5*s)         # at the shoulder
        L = 24*s
        q1, u1 = _at(path, max(0.0, total - L))    # the sleeve's open end
        n0 = (-u0[1], u0[0]); n1 = (-u1[1], u1[0])
        r0, r1 = 10.5*s, 9.6*s
        back = (q0[0] - u0[0]*7*s, q0[1] - u0[1]*7*s)
        tube = [(back[0] + n0[0]*r0*0.8, back[1] + n0[1]*r0*0.8), (q0[0] + n0[0]*r0, q0[1] + n0[1]*r0),
                (q1[0] + n1[0]*r1, q1[1] + n1[1]*r1), (q1[0] - n1[0]*r1, q1[1] - n1[1]*r1),
                (q0[0] - n0[0]*r0, q0[1] - n0[1]*r0), (back[0] - n0[0]*r0*0.8, back[1] - n0[1]*r0*0.8)]
        out = shape(tube, sleeve, s, 2.1)
        out += line([(q0[0] + n0[0]*r0*0.3, q0[1] + n0[1]*r0*0.3), (q1[0] + n1[0]*r1*0.4, q1[1] + n1[1]*r1*0.4)], s, dk, 1.6, 0.5)
        out += _band_on(q1, u1, 11.4*s, 9.0*s, lt, s, 2.1, 3.0)          # the roll, across the arm
        qa, ua = _at(path, max(0.0, total - L - 1.5*s))
        out += line([(qa[0] - ua[1]*9*s, qa[1] + ua[0]*9*s), (qa[0] + ua[1]*9*s, qa[1] - ua[0]*9*s)], s, dk, 1.5, 0.7)
        res.append((_hand_key(hd, s), out))
    return res

def _legs(c, pose, cx, oy):
    """each stick leg's hip->ankle line exactly as make_characters draws it (rick_feet legs): (near, leg d, full d)"""
    seat = pose.startswith("seat_"); arm = pose[5:] if seat else pose
    cc = dict(c); cc["leg_len"] = MO.same_height(c, seat); cc["stride"] = MO.STRIDE.get(arm, {})
    s = cc.get("scale", 1.0); f = cc.get("face_dir", 1)
    W = 200*s; H = 0.93*W
    torso_w = 0.82*W; legs = 1.55*H
    b = M.BUILDS[cc.get("build", "regular")]
    torso_w *= b["w"]; legs *= b["legs"]*cc.get("leg_len", 1.0)
    rest_hip = oy - legs; hip_y = rest_hip + cc.get("hip_drop", 0.0)*s
    out = []
    for side in (-f, f):
        near = side == f
        hx = cx + side*torso_w*cc.get("hip", 0.20); h0y = hip_y - 10*s
        ax0 = cx + side*torso_w*cc.get("ankle", 0.21); ay0 = oy - 1*s
        st = cc.get("stride", {}).get("near" if near else "far", (0, 0)); dx, lift = st
        ax = ax0 + f*dx*s
        lw = cc.get("leg_w", 10.5)*s; fl = cc.get("foot_len", 0.19)*W*(1.0 if near else 0.84); rr = cc.get("heel_r", 1.2)*lw
        yg = ay0 - 0.5*lw + 1*s
        ta = math.radians(15 if near else 22)
        phi = ta - math.radians(15 if near else 22) + math.radians(cc.get("toe_down", 3))
        ay = yg - rr - lift*s
        hxf, hyf = ax + f*rr, ay + rr
        ex, ey = hxf + f*(fl - rr)*math.cos(phi), hyf + (fl - rr)*math.sin(phi)
        L = math.hypot(ax0 - hx, (yg - rr) - (rest_hip - 10*s))
        d = math.hypot(ax - hx, ay - h0y); mx, my = (hx + ax)/2, (h0y + ay)/2
        ux, uy = (ax - hx)/(d or 1), (ay - h0y)/(d or 1); nx, ny = -uy, ux
        if nx*f < 0: nx, ny = -nx, -ny
        bend = max(math.sqrt(max(0.0, L*L - d*d))/2 if d < L else 0.0, cc.get("knee_bow", 2.5)*s)
        kx, ky = mx + nx*bend, my + ny*bend; qx, qy = 2*kx - mx, 2*ky - my
        foot = f" Q {ax:.1f} {hyf:.1f} {hxf:.1f} {hyf:.1f} L {ex:.1f} {ey:.1f}"
        seed = c["seed"] + int(hx)
        full = M.hand_line(f"M {hx:.1f} {h0y:.1f} Q {qx:.1f} {qy:.1f} {ax:.1f} {ay:.1f}{foot}", 0.35*s, seed)
        leg = M.hand_line(f"M {hx:.1f} {h0y:.1f} Q {qx:.1f} {qy:.1f} {ax:.1f} {ay:.1f}", 0.35*s, seed)
        out.append((near, side, leg, full, s))
    return out

def trouser_stripes(c, pose, cx, oy, body, col=GOLD):
    """a braid stripe down the outside of each stick leg (the captain's navy trousers), inserted right after that
    leg's own stroke so the near leg still covers the far one"""
    for near, side, leg, full, s in _legs(c, pose, cx, oy):
        key = f'<path d="{full}"'
        i = body.find(key)
        if i < 0: continue
        j = body.find("/>", i) + 2
        pts = [tuple(map(float, q.split())) for q in leg[2:].split(" L ")]
        pts = [p for p in pts if p[1] < pts[-1][1] - 6*s]
        st = offset(pts, side*-2.2*s if side > 0 else 2.2*s)
        stp = f'<path d="{P(st)}" stroke="{col}" stroke-width="{2.4*s:.1f}" fill="none" stroke-linecap="round" opacity="0.95"/>'
        body = body[:j] + stp + body[j:]
    return body

def shoulder_boards(c, pose, cx, oy, board="#1d2a5c", braid=GOLD):
    """the captain's shoulder boards lying ON the shoulders where the arms join (drawn outside the torso, before the
    head so the head covers their inner ends): flat navy boards sloping down with the shoulder, gold edging, two gold
    stripes at the outer end, a small gold button inboard"""
    arms, s, f, g = _arms(c, pose, cx, oy)
    out = ""
    for side, sh, m1, el, m2, hd in arms:
        L = 0.17*g["W"]; ang = side*16.0
        mx, my = sh[0] - side*(L/2 - 6*s), sh[1] - 9*s
        body = (f'<rect x="{mx - L/2:.1f}" y="{my - 8*s:.1f}" width="{L:.1f}" height="{16*s:.1f}" rx="{6*s:.1f}" fill="{board}" '
                f'stroke="{INK}" stroke-width="{2.3*s:.1f}"/>'
                f'<rect x="{mx - L/2 + 3*s:.1f}" y="{my - 5*s:.1f}" width="{L - 6*s:.1f}" height="{10*s:.1f}" rx="{4*s:.1f}" '
                f'fill="none" stroke="{braid}" stroke-width="{1.7*s:.1f}"/>')
        for k in range(2):
            bx = mx + side*(L/2 - 10*s - k*8*s)
            body += f'<rect x="{bx - 2.4*s:.1f}" y="{my - 5*s:.1f}" width="{4.8*s:.1f}" height="{10*s:.1f}" fill="{braid}" stroke="{INK}" stroke-width="{1.0*s:.1f}"/>'
        body += f'<circle cx="{mx - side*(L/2 - 8*s):.1f}" cy="{my:.1f}" r="{4.0*s:.1f}" fill="{braid}" stroke="{INK}" stroke-width="{1.6*s:.1f}"/>'
        out += rot(mx, my, ang, body)
    return out

def dress(c, pose, cx, oy, body):
    """add what lies outside the torso: c["sleeves"] = ("wrist", sleeve, cuff, trim, rings) or ("rolled", sleeve);
    c["stripe"] = a trouser stripe colour. Each arm's cuff or sleeve goes in right after that arm's own hand (so the
    arm drawn in front covers the other arm's cuff, and the head still covers a hand raised beside it)"""
    sl = c.get("sleeves")
    if sl:
        if sl[0] == "wrist": parts = wrist_cuffs(c, pose, cx, oy, sl[1], sl[2], sl[3] if len(sl) > 3 else None, sl[4] if len(sl) > 4 else 0)
        else: parts = rolled_sleeves(c, pose, cx, oy, sl[1])
        for key, svg in parts:
            k = body.find(key)
            if k >= 0: body = body[:k + len(key)] + svg + body[k + len(key):]
            else:
                k = body.find('<defs><radialGradient id="hg')
                body = body[:k] + svg + body[k:] if k >= 0 else body + svg
    if c.get("boards"):
        k = body.find('<defs><radialGradient id="hg')
        sb = shoulder_boards(c, pose, cx, oy)
        body = body[:k] + sb + body[k:] if k >= 0 else body + sb
    if c.get("stripe"):
        body = trouser_stripes(c, pose, cx, oy, body, c["stripe"])
    return body
