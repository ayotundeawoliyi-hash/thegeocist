"""Clothes for the Japan pointing cast, built the way the ricks-clips characters are: every garment is a torso_extra
SVG layer drawn inside the bean torso (the generator clips it, then lays its own gradient shadow, hem stitch, grain,
weave and head shadow over it). Flat colour shapes with the plum ink outline, no white highlight lines.

The detail follows the approved coats: collars and lapels, rows of buttons with thread holes, patch pockets with
button flaps and stitching, epaulettes, belts with buckles, badges and pins, things sticking out of pockets (pens,
a notebook, a whistle), cords and chains, seams and creases. Each costume is a factory that takes the facing side
f (+1 right, -1 left) so the near-side details (name tag, pin, pen pocket) land on the side the figure turns to.
"""
import math, random
from make_characters import INK, mix, poly, catmull

GOLD, GOLD_D = "#e9b949", "#a8781e"
SILVER = "#c9ced6"
SHIRT = "#f4f1ea"

def _ol(s, k=2.4):
    return f'stroke="{INK}" stroke-width="{k*s:.1f}" stroke-linejoin="round" stroke-linecap="round"'

def _line(d, s, col, w=2.0, op=0.6):
    return f'<path d="{d}" stroke="{col}" stroke-width="{w*s:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="{op}"/>'

def stitch(d, s, col, w=1.6, op=0.8):
    return (f'<path d="{d}" stroke="{col}" stroke-width="{w*s:.1f}" stroke-dasharray="{4*s:.1f} {3*s:.1f}" fill="none" '
            f'stroke-linecap="round" opacity="{op}"/>')

def button(x, y, r, col, s, holes=True):
    out = f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{col}" {_ol(s, 2.0)}/>'
    if holes and r >= 3.8*s:
        for dx in (-1, 1):
            out += f'<circle cx="{x+dx*r*0.32:.1f}" cy="{y:.1f}" r="{max(0.8, r*0.17):.1f}" fill="{mix(col, INK, 0.65)}"/>'
    return out

def rot(x, y, a, body):
    return f'<g transform="rotate({a:.1f} {x:.1f} {y:.1f})">{body}</g>'

# ---------------- pocket contents (drawn first, the pocket covers their lower half) ----------------
def pens(x, y, s, cols=("#d8423a", "#2f62c9"), lean=-6):
    out = ""
    for i, c in enumerate(cols):
        px = x + i*8*s
        body = (f'<rect x="{px:.1f}" y="{y-26*s:.1f}" width="{6*s:.1f}" height="{34*s:.1f}" rx="{3*s:.1f}" fill="{c}" {_ol(s, 1.8)}/>'
                f'<rect x="{px+4*s:.1f}" y="{y-24*s:.1f}" width="{2.2*s:.1f}" height="{14*s:.1f}" fill="{SILVER}" {_ol(s, 1.0)}/>')
        out += rot(px, y, lean + i*9, body)
    return out

def pencil(x, y, s, lean=8):
    body = (f'<rect x="{x:.1f}" y="{y-30*s:.1f}" width="{6.5*s:.1f}" height="{38*s:.1f}" fill="#f2c230" {_ol(s, 1.8)}/>'
            f'<rect x="{x:.1f}" y="{y-36*s:.1f}" width="{6.5*s:.1f}" height="{7*s:.1f}" rx="{2*s:.1f}" fill="#ea6fa4" {_ol(s, 1.8)}/>'
            f'<rect x="{x:.1f}" y="{y-30*s:.1f}" width="{6.5*s:.1f}" height="{3*s:.1f}" fill="{SILVER}"/>')
    return rot(x, y, lean, body)

def notebook(x, y, w, s, col="#d8423a"):
    out = f'<rect x="{x:.1f}" y="{y-20*s:.1f}" width="{w:.1f}" height="{28*s:.1f}" rx="{2*s:.1f}" fill="{col}" {_ol(s, 2.0)}/>'
    out += f'<rect x="{x+3*s:.1f}" y="{y-17*s:.1f}" width="{w-6*s:.1f}" height="{5*s:.1f}" fill="{SHIRT}" {_ol(s, 1.2)}/>'
    for k in range(int(w/(7*s))):
        out += f'<circle cx="{x+5*s+k*7*s:.1f}" cy="{y-20*s:.1f}" r="{1.8*s:.1f}" fill="{SILVER}" {_ol(s, 1.0)}/>'
    return out

def ruler(x, y, s, lean=-10):
    body = f'<rect x="{x:.1f}" y="{y-34*s:.1f}" width="{11*s:.1f}" height="{44*s:.1f}" fill="#f2c230" {_ol(s, 1.8)}/>'
    for k in range(7):
        body += f'<path d="M {x:.1f} {y-30*s+k*5*s:.1f} l {(5 if k % 2 else 3)*s:.1f} 0" stroke="{INK}" stroke-width="{1.2*s:.1f}"/>'
    return rot(x, y, lean, body)

def folded_paper(x, y, s):
    body = f'<path d="M {x:.1f} {y:.1f} L {x+4*s:.1f} {y-24*s:.1f} L {x+26*s:.1f} {y-20*s:.1f} L {x+24*s:.1f} {y:.1f} Z" fill="{SHIRT}" {_ol(s, 1.8)}/>'
    body += _line(f"M {x+8*s:.1f} {y-16*s:.1f} L {x+20*s:.1f} {y-14*s:.1f} M {x+7*s:.1f} {y-10*s:.1f} L {x+19*s:.1f} {y-8*s:.1f}", s, "#8a93a4", 1.4, 0.9)
    return body

def whistle(x, y, s, a=-20):
    body = (f'<circle cx="{x+12*s:.1f}" cy="{y+2*s:.1f}" r="{8*s:.1f}" fill="{SILVER}" {_ol(s, 2.0)}/>'
            f'<rect x="{x-12*s:.1f}" y="{y-6*s:.1f}" width="{22*s:.1f}" height="{11*s:.1f}" rx="{2.5*s:.1f}" fill="{SILVER}" {_ol(s, 2.0)}/>'
            f'<rect x="{x-4*s:.1f}" y="{y-6*s:.1f}" width="{5*s:.1f}" height="{4*s:.1f}" fill="{INK}"/>'
            f'<circle cx="{x+12*s:.1f}" cy="{y+2*s:.1f}" r="{3*s:.1f}" fill="{mix(SILVER, INK, 0.4)}"/>')
    return rot(x, y, a, body)

# ---------------- garment parts ----------------
def pocket(x, y, pw, ph, base, s, flap=True, btn=None, tilt=0.0, item="", welt=False):
    """patch pocket: a body with a bowed bottom and an inner stitch line; a darker flap with a button"""
    dark = mix(base, INK, 0.28); body = mix(base, INK, 0.07)
    out = item
    if welt:   # a slit pocket: just the welt strip (things stick out of it)
        out += f'<rect x="{x:.1f}" y="{y:.1f}" width="{pw:.1f}" height="{7*s:.1f}" rx="{2*s:.1f}" fill="{dark}" {_ol(s, 2.0)}/>'
        return rot(x+pw/2, y, tilt, out)
    d = f"M {x:.1f} {y:.1f} L {x+pw:.1f} {y:.1f} L {x+pw:.1f} {y+ph*0.84:.1f} Q {x+pw/2:.1f} {y+ph*1.06:.1f} {x:.1f} {y+ph*0.84:.1f} Z"
    out += f'<path d="{d}" fill="{body}" {_ol(s, 2.4)}/>'
    top = y + (ph*0.36 if flap else 4*s)
    # the inner seam: one thin solid line (round 2: no dashes, they read as dots at sprite size)
    out += _line(f"M {x+4.5*s:.1f} {top:.1f} L {x+4.5*s:.1f} {y+ph*0.80:.1f} Q {x+pw/2:.1f} {y+ph*0.98:.1f} {x+pw-4.5*s:.1f} {y+ph*0.80:.1f} L {x+pw-4.5*s:.1f} {top:.1f}", s, dark, 1.3, 0.7)
    if flap:
        fh = ph*0.34
        fd = f"M {x-2*s:.1f} {y-2*s:.1f} L {x+pw+2*s:.1f} {y-2*s:.1f} L {x+pw+1*s:.1f} {y+fh*0.72:.1f} Q {x+pw/2:.1f} {y+fh*1.28:.1f} {x-1*s:.1f} {y+fh*0.72:.1f} Z"
        out += f'<path d="{fd}" fill="{dark}" {_ol(s, 2.4)}/>'
        if btn: out += button(x+pw/2, y+fh*0.78, 4.4*s, btn, s, holes=False)
    elif btn:
        out += button(x+pw/2, y+7*s, 4.0*s, btn, s, holes=False)
    return rot(x+pw/2, y+ph/2, tilt, out)

def shirt_v(cx, t, w, h, s, shirt=SHIRT, tie=None, depth=0.36, clip=GOLD, stripes=None):
    out = f'<path d="M {cx-w*0.14:.1f} {t-4:.1f} L {cx:.1f} {t+h*depth:.1f} L {cx+w*0.14:.1f} {t-4:.1f} Z" fill="{shirt}"/>'
    out += _line(f"M {cx:.1f} {t+12*s:.1f} L {cx:.1f} {t+h*depth:.1f}", s, mix(shirt, INK, 0.3), 1.4, 0.5)
    if tie:
        kt = t + 9*s; tip = t + h*(depth + 0.03)
        blade = f"M {cx-5*s:.1f} {kt+9*s:.1f} L {cx+5*s:.1f} {kt+9*s:.1f} L {cx+9*s:.1f} {tip-9*s:.1f} L {cx:.1f} {tip:.1f} L {cx-9*s:.1f} {tip-9*s:.1f} Z"
        out += f'<path d="{blade}" fill="{tie}" {_ol(s, 2.2)}/>'
        if stripes:
            for k in range(4):
                yy = kt + 16*s + k*10*s
                if yy < tip - 12*s: out += _line(f"M {cx-6*s:.1f} {yy+4*s:.1f} L {cx+6*s:.1f} {yy-3*s:.1f}", s, stripes, 2.4, 0.9)
        out += f'<path d="M {cx-7*s:.1f} {kt:.1f} L {cx+7*s:.1f} {kt:.1f} L {cx+5*s:.1f} {kt+10*s:.1f} L {cx-5*s:.1f} {kt+10*s:.1f} Z" fill="{mix(tie, INK, 0.15)}" {_ol(s, 2.2)}/>'
        if clip: out += f'<rect x="{cx-10*s:.1f}" y="{t+h*depth*0.62:.1f}" width="{20*s:.1f}" height="{3.6*s:.1f}" rx="{1.5*s:.1f}" fill="{clip}" {_ol(s, 1.4)}/>'
    for side in (-1, 1):   # collar points over the knot
        out += (f'<path d="M {cx+side*3*s:.1f} {t+6*s:.1f} L {cx+side*w*0.13:.1f} {t:.1f} L {cx+side*w*0.085:.1f} {t+h*0.13:.1f} Z" '
                f'fill="{mix(shirt, "#ffffff", 0.25)}" {_ol(s, 2.0)}/>')
    return out

def lapels(cx, t, w, h, s, col, depth=0.38, notch=True, edge_stitch=True):
    out = ""
    for side in (-1, 1):
        pts = [(cx+side*w*0.13, t-6*s), (cx+side*w*0.02, t+h*depth), (cx+side*w*0.27, t+h*depth*0.56)]
        if notch: pts += [(cx+side*w*0.26, t+h*depth*0.36), (cx+side*w*0.19, t+h*depth*0.33), (cx+side*w*0.24, t+h*depth*0.16)]
        pts += [(cx+side*w*0.20, t-6*s)]
        out += f'<path d="{poly(pts)}" fill="{col}" {_ol(s, 2.4)}/>'
        if edge_stitch:
            out += stitch(f"M {cx+side*w*0.12:.1f} {t+2*s:.1f} L {cx+side*w*0.035:.1f} {t+h*depth-6*s:.1f}", s, mix(col, "#ffffff", 0.3), 1.3, 0.7)
    return out

def epaulette(cx, t, w, h, s, side, col, btn=GOLD, stripes=0, x0=0.14, x1=0.33, y=0.07):
    ax, ay = cx + side*w*x0, t + h*y; bx, by = cx + side*w*x1, t + h*(y + 0.035)
    L = math.hypot(bx-ax, by-ay); a = math.degrees(math.atan2(by-ay, bx-ax)); mx, my = (ax+bx)/2, (ay+by)/2
    body = f'<rect x="{mx-L/2-4*s:.1f}" y="{my-7*s:.1f}" width="{L+8*s:.1f}" height="{14*s:.1f}" rx="{6*s:.1f}" fill="{col}" {_ol(s, 2.2)}/>'
    for k in range(stripes):
        sx = mx + L/2 - 8*s - k*6*s
        body += f'<rect x="{sx-1.6*s:.1f}" y="{my-6*s:.1f}" width="{3.2*s:.1f}" height="{12*s:.1f}" fill="{GOLD}"/>'
    body += button(mx - L/2 + 4*s, my, 4*s, btn, s, holes=False)
    return f'<g transform="rotate({a:.1f} {mx:.1f} {my:.1f})">{body}</g>'

def belt(cx, y, w, s, col, f=1, buckle=GOLD):
    bh = 15*s; out = f'<rect x="{cx-w*0.75:.1f}" y="{y:.1f}" width="{w*1.5:.1f}" height="{bh:.1f}" fill="{col}" {_ol(s, 2.4)}/>'
    out += stitch(f"M {cx-w*0.75:.1f} {y+3.5*s:.1f} L {cx+w*0.75:.1f} {y+3.5*s:.1f} M {cx-w*0.75:.1f} {y+bh-3.5*s:.1f} L {cx+w*0.75:.1f} {y+bh-3.5*s:.1f}", s, mix(col, "#ffffff", 0.35), 1.2, 0.6)
    for lx in (-0.30, 0.34):
        out += f'<rect x="{cx+lx*w-3.5*s:.1f}" y="{y-3*s:.1f}" width="{7*s:.1f}" height="{bh+6*s:.1f}" rx="{1.5*s:.1f}" fill="{mix(col, INK, 0.15)}" {_ol(s, 1.8)}/>'
    bx = cx + f*w*0.05
    out += f'<rect x="{bx-13*s:.1f}" y="{y-3*s:.1f}" width="{26*s:.1f}" height="{bh+6*s:.1f}" rx="{3*s:.1f}" fill="{buckle}" {_ol(s, 2.2)}/>'
    out += f'<rect x="{bx-7*s:.1f}" y="{y+2*s:.1f}" width="{14*s:.1f}" height="{bh-4*s:.1f}" rx="{1.5*s:.1f}" fill="{col}" {_ol(s, 1.4)}/>'
    out += f'<path d="M {bx-7*s:.1f} {y+bh/2:.1f} L {bx+3*s:.1f} {y+bh/2:.1f}" stroke="{mix(buckle, INK, 0.3)}" stroke-width="{2.4*s:.1f}" stroke-linecap="round"/>'
    return out

def name_tag(x, y, s, col=SHIRT, logo="#2f62c9", tw=42, th=15):
    out = f'<rect x="{x:.1f}" y="{y:.1f}" width="{tw*s:.1f}" height="{th*s:.1f}" rx="{2*s:.1f}" fill="{col}" {_ol(s, 2.0)}/>'
    out += f'<rect x="{x+3*s:.1f}" y="{y+3*s:.1f}" width="{9*s:.1f}" height="{(th-6)*s:.1f}" fill="{logo}"/>'
    out += _line(f"M {x+16*s:.1f} {y+5.5*s:.1f} L {x+(tw-5)*s:.1f} {y+5.5*s:.1f} M {x+16*s:.1f} {y+10*s:.1f} L {x+(tw-12)*s:.1f} {y+10*s:.1f}", s, INK, 1.6, 0.55)
    return out

def wing_pin(x, y, s, col=GOLD):
    out = ""
    for side in (-1, 1):
        wing = [(x+side*5*s, y-3*s), (x+side*19*s, y-7*s), (x+side*16*s, y-2*s), (x+side*18*s, y+1*s), (x+side*13*s, y+2*s), (x+side*5*s, y+3*s)]
        out += f'<path d="{poly(wing)}" fill="{col}" {_ol(s, 1.6)}/>'
    out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{6.5*s:.1f}" fill="{col}" {_ol(s, 1.8)}/><circle cx="{x:.1f}" cy="{y:.1f}" r="{2.6*s:.1f}" fill="{mix(col, INK, 0.4)}"/>'
    return out

def beginner_mark(x, y, s):
    """the green-and-yellow beginner leaf, pinned on the new driver's chest"""
    L = [(x, y-5*s), (x-11*s, y-13*s), (x-11*s, y+4*s), (x, y+13*s)]
    R = [(x, y-5*s), (x+11*s, y-13*s), (x+11*s, y+4*s), (x, y+13*s)]
    return f'<path d="{poly(L)}" fill="#f2d21e" {_ol(s, 1.8)}/><path d="{poly(R)}" fill="#2fae5a" {_ol(s, 1.8)}/>'

def flag_pin(x, y, s):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{9*s:.1f}" fill="#fbf7ef" {_ol(s, 2.0)}/><circle cx="{x:.1f}" cy="{y:.1f}" r="{4*s:.1f}" fill="#d8343b"/>'

def cord(pts, s, col, w=3.2):
    """a cord or lanyard along a smooth path, with an ink edge"""
    d = f"M {pts[0][0]:.1f} {pts[0][1]:.1f} " + " ".join(f"Q {pts[i][0]:.1f} {pts[i][1]:.1f} {(pts[i][0]+pts[i+1][0])/2:.1f} {(pts[i][1]+pts[i+1][1])/2:.1f}" for i in range(1, len(pts)-1)) + f" L {pts[-1][0]:.1f} {pts[-1][1]:.1f}"
    return (f'<path d="{d}" stroke="{INK}" stroke-width="{(w+2.2)*s:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" stroke="{col}" stroke-width="{w*s:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')

def chain(p0, p1, sag, s, col=GOLD):
    mx, my = (p0[0]+p1[0])/2, max(p0[1], p1[1]) + sag
    d = f"M {p0[0]:.1f} {p0[1]:.1f} Q {mx:.1f} {my:.1f} {p1[0]:.1f} {p1[1]:.1f}"
    return (f'<path d="{d}" stroke="{INK}" stroke-width="{4.6*s:.1f}" fill="none" stroke-linecap="round" stroke-dasharray="{0.1:.1f} {5*s:.1f}"/>'
            f'<path d="{d}" stroke="{col}" stroke-width="{2.8*s:.1f}" fill="none" stroke-linecap="round" stroke-dasharray="{0.1:.1f} {5*s:.1f}"/>')

def id_card(x, y, s, band="#2f62c9", a=0):
    body = (f'<rect x="{x-13*s:.1f}" y="{y:.1f}" width="{26*s:.1f}" height="{34*s:.1f}" rx="{3*s:.1f}" fill="{SHIRT}" {_ol(s, 2.0)}/>'
            f'<rect x="{x-13*s:.1f}" y="{y:.1f}" width="{26*s:.1f}" height="{8*s:.1f}" rx="{2*s:.1f}" fill="{band}" {_ol(s, 1.4)}/>'
            f'<rect x="{x-8*s:.1f}" y="{y+11*s:.1f}" width="{9*s:.1f}" height="{11*s:.1f}" fill="#c9d3dc" {_ol(s, 1.2)}/>'
            + _line(f"M {x+4*s:.1f} {y+14*s:.1f} L {x+9*s:.1f} {y+14*s:.1f} M {x-8*s:.1f} {y+27*s:.1f} L {x+8*s:.1f} {y+27*s:.1f}", s, INK, 1.4, 0.6)
            + f'<rect x="{x-4*s:.1f}" y="{y-4*s:.1f}" width="{8*s:.1f}" height="{6*s:.1f}" rx="{1.5*s:.1f}" fill="{SILVER}" {_ol(s, 1.2)}/>')
    return rot(x, y, a, body)

def radio(x, y, s):
    out = f'<rect x="{x+12*s:.1f}" y="{y-20*s:.1f}" width="{4.5*s:.1f}" height="{20*s:.1f}" rx="{2*s:.1f}" fill="#2a2e36" {_ol(s, 1.6)}/>'
    out += f'<rect x="{x:.1f}" y="{y-2*s:.1f}" width="{22*s:.1f}" height="{36*s:.1f}" rx="{4*s:.1f}" fill="#33373f" {_ol(s, 2.2)}/>'
    for k in range(4): out += _line(f"M {x+5*s:.1f} {y+6*s+k*4.5*s:.1f} L {x+17*s:.1f} {y+6*s+k*4.5*s:.1f}", s, "#141418", 1.6, 0.9)
    out += f'<circle cx="{x+16*s:.1f}" cy="{y+28*s:.1f}" r="{2.4*s:.1f}" fill="#3ad06b"/><rect x="{x+4*s:.1f}" y="{y+25*s:.1f}" width="{7*s:.1f}" height="{5*s:.1f}" fill="#8a93a4"/>'
    return out

def creases(cx, t, w, h, s, col, f, n=3):
    out = ""
    for k in range(n):
        yy = t + h*(0.50 + 0.08*k)
        out += _line(f"M {cx-f*w*0.40:.1f} {yy:.1f} Q {cx-f*w*0.30:.1f} {yy-5*s:.1f} {cx-f*w*0.22:.1f} {yy+2*s:.1f}", s, col, 1.8, 0.45)
    return out

def side_seams(cx, t, w, h, s, col, x=0.30):
    out = ""
    for side in (-1, 1):
        out += _line(f"M {cx+side*w*(x-0.08):.1f} {t+h*0.10:.1f} Q {cx+side*w*(x+0.04):.1f} {t+h*0.45:.1f} {cx+side*w*(x-0.02):.1f} {t+h*0.98:.1f}", s, col, 2.0, 0.45)
    return out

def stain(x, y, r, s, col, seed=1):
    rnd = random.Random(seed)
    pts = [(x + math.cos(a)*r*rnd.uniform(0.7, 1.15), y + math.sin(a)*r*rnd.uniform(0.6, 1.0)) for a in [i*math.pi/5 for i in range(10)]]
    return f'<path d="{poly(catmull(pts, 6))}" fill="{col}" opacity="0.85"/>' + f'<circle cx="{x+r*0.9:.1f}" cy="{y+r*0.7:.1f}" r="{r*0.22:.1f}" fill="{col}" opacity="0.85"/>'

# ---------------- costumes ----------------
def crew_jacket(base, f, *, shirt=SHIRT, tie="#1d2a5c", tie_stripes=None, btn=GOLD, ep=GOLD, ep_stripes=2, lapel=None,
                pin=True, chest="pen", chain_watch=False, trainee=False, lanyard=False, whistle_cord=False, bag=False, belly=False):
    """railway crew jacket: shirt V, tie with a clip, notched lapels, epaulettes, a button row, chest pockets (one
    with a button flap, one with something in it), a name tag, a winged pin, two lower flap pockets, seams"""
    dark = mix(base, INK, 0.32); lap = lapel or mix(base, INK, 0.22); seamc = mix(base, INK, 0.45)
    def draw(cx, t, w, h, s):
        n, fa = f, -f   # near side (the side the figure turns to), far side
        out = side_seams(cx, t, w, h, s, seamc)
        out += _line(f"M {cx+n*w*0.03:.1f} {t+h*0.40:.1f} L {cx+n*w*0.02:.1f} {t+h*1.05:.1f}", s, seamc, 2.2, 0.7)       # placket edge
        out += _line(f"M {cx+n*w*0.03:.1f} {t+h*0.86:.1f} Q {cx+n*w*0.10:.1f} {t+h*0.95:.1f} {cx+n*w*0.16:.1f} {t+h*1.05:.1f}", s, seamc, 2.0, 0.6)   # front cut-away
        out += shirt_v(cx, t, w, h, s, shirt, tie, 0.38, GOLD, tie_stripes)
        out += lapels(cx, t, w, h, s, lap, 0.40)
        for side in (-1, 1): out += epaulette(cx, t, w, h, s, side, dark, ep, ep_stripes)
        # lower flap pockets
        out += pocket(cx + fa*w*0.25 - w*0.135, t + h*0.63, w*0.27, h*0.17, base, s, True, btn, tilt=-fa*4)
        out += pocket(cx + n*w*0.25 - w*0.135, t + h*0.65, w*0.27, h*0.17, base, s, True, btn, tilt=n*3)
        # chest: far pocket with a button flap, near welt pocket with a pen / notebook / whistle
        px = cx + fa*w*0.25 - w*0.10
        out += pocket(px, t + h*0.42, w*0.20, h*0.13, base, s, True, btn, tilt=-fa*3)
        wx = cx + n*w*0.24 - w*0.09
        item = ""
        if chest == "pen": item = pens(wx + w*0.03, t + h*0.43, s, ("#d8423a", "#2f62c9"))
        if chest == "notebook": item = notebook(wx + w*0.02, t + h*0.43, w*0.13, s) + pencil(wx + w*0.14, t + h*0.43, s)
        if chest == "whistle": item = ""
        out += pocket(wx, t + h*0.43, w*0.18, h*0.1, base, s, welt=True, item=item)
        out += name_tag(cx + n*w*0.24 - 21*s, t + h*0.33, s)
        if pin: out += wing_pin(cx + n*w*0.15, t + h*0.20, s)
        if trainee: out += beginner_mark(cx + fa*w*0.27, t + h*0.30, s)
        # button row
        for i in range(4): out += button(cx + n*w*0.065, t + h*(0.46 + 0.13*i), 5.2*s, btn, s)
        if chain_watch: out += chain((cx + n*w*0.065, t + h*0.59), (px + w*0.10, t + h*0.47), 22*s, s)
        if belly: out += creases(cx, t, w, h, s, seamc, f, 3)
        if lanyard:
            out += cord([(cx-w*0.12, t), (cx-w*0.07, t+h*0.30), (cx, t+h*0.52)], s, "#2f62c9", 2.6)
            out += cord([(cx+w*0.12, t), (cx+w*0.07, t+h*0.30), (cx, t+h*0.52)], s, "#2f62c9", 2.6)
            out += id_card(cx, t + h*0.52, s, "#2fae5a", a=-f*4)
        if whistle_cord:
            out += cord([(cx + fa*w*0.28, t + h*0.08), (cx + fa*w*0.05, t + h*0.42), (cx + n*w*0.20, t + h*0.47)], s, "#d8423a", 3.0)
            out += whistle(cx + n*w*0.22, t + h*0.45, s, a=-n*25)
        if bag:
            bd = f"M {cx+fa*w*0.36:.1f} {t-6*s:.1f} L {cx+n*w*0.60:.1f} {t+h*0.86:.1f}"
            out += f'<path d="{bd}" stroke="{INK}" stroke-width="{18*s:.1f}" fill="none"/><path d="{bd}" stroke="#7a4f2e" stroke-width="{14*s:.1f}" fill="none"/>'
            out += stitch(bd, s, "#c8a070", 1.3, 0.8)
            bx, by = cx + fa*w*0.10, t + h*0.30
            out += rot(bx, by, math.degrees(math.atan2(h*0.86 + 6*s, (n*w*0.60) - (fa*w*0.36))) - 90,
                       f'<rect x="{bx-11*s:.1f}" y="{by-8*s:.1f}" width="{22*s:.1f}" height="{16*s:.1f}" rx="{2*s:.1f}" fill="{SILVER}" {_ol(s, 2.0)}/>'
                       f'<rect x="{bx-6*s:.1f}" y="{by-4*s:.1f}" width="{12*s:.1f}" height="{8*s:.1f}" fill="#7a4f2e"/>')
        return out
    return draw

def platform_vest(shirt_col, f, vest="#c9e23a"):
    """platform staff: a light-blue shirt with a pocket of pens and a tie, under an open hi-vis vest with silver
    reflective bands, a zip edge, a radio and a whistle on a red cord, a name tag, a red armband"""
    vd = mix(vest, INK, 0.3)
    def draw(cx, t, w, h, s):
        n, fa = f, -f
        out = shirt_v(cx, t, w, h, s, mix(shirt_col, "#ffffff", 0.45), "#1d2a5c", 0.30, None)
        for i in range(3): out += button(cx + n*2*s, t + h*(0.40 + 0.15*i), 3.8*s, "#f4f1ea", s)
        out += pocket(cx + fa*w*0.02 - (w*0.17 if fa < 0 else 0), t + h*0.44, w*0.17, h*0.13, mix(shirt_col, "#ffffff", 0.2), s, False, None, item=pens(cx + fa*w*0.02 - (w*0.13 if fa < 0 else -w*0.03), t + h*0.44, s, ("#2f62c9", "#1f1a1c")))
        for side in (-1, 1):
            g = 0.13
            pts = [(cx+side*w*0.17, t-8*s), (cx+side*w*0.80, t-8*s), (cx+side*w*0.80, t+h*1.1), (cx+side*w*g, t+h*1.1), (cx+side*w*g, t+h*0.42)]
            out += f'<path d="{poly(pts)}" fill="{vest}" {_ol(s, 2.4)}/>'
            for yy in (0.56, 0.76):
                x0, x1 = sorted((cx+side*w*g, cx+side*w*0.80))
                out += f'<rect x="{x0:.1f}" y="{t+h*yy:.1f}" width="{x1-x0:.1f}" height="{11*s:.1f}" fill="{SILVER}" {_ol(s, 1.8)}/>'
            out += stitch(f"M {cx+side*(w*g+4*s):.1f} {t+h*0.44:.1f} L {cx+side*(w*g+4*s):.1f} {t+h*1.05:.1f}", s, vd, 1.6)
            out += _line(f"M {cx+side*w*0.17:.1f} {t-4*s:.1f} L {cx+side*w*g:.1f} {t+h*0.42:.1f}", s, vd, 4.0, 0.7)
        out += radio(cx + n*w*0.22 - (22*s if n < 0 else 0), t + h*0.30, s)
        out += cord([(cx + fa*w*0.30, t + h*0.04), (cx + fa*w*0.20, t + h*0.30), (cx + fa*w*0.24, t + h*0.50)], s, "#d8423a", 3.0)
        out += whistle(cx + fa*w*0.24, t + h*0.52, s, a=fa*70)
        out += name_tag(cx + n*w*0.20 - (42*s if n < 0 else 0), t + h*0.47, s, "#ffffff", "#d8343b")
        x0 = cx + fa*w*0.62 if fa < 0 else cx + fa*w*0.38
        out += f'<path d="M {x0:.1f} {t+h*0.12:.1f} L {x0+w*0.26:.1f} {t+h*0.12:.1f} L {x0+w*0.26:.1f} {t+h*0.26:.1f} L {x0:.1f} {t+h*0.26:.1f} Z" fill="#d8343b" {_ol(s, 2.2)}/>'
        out += f'<rect x="{x0:.1f}" y="{t+h*0.17:.1f}" width="{w*0.26:.1f}" height="{4*s:.1f}" fill="#f4f1ea"/>'
        return out
    return draw

def tourist_hoodie(col, f):
    """a souvenir hoodie: hood rim, drawstrings with metal tips, a Mount Fuji chest print, a kangaroo pocket, a
    ribbed waistband, backpack straps with buckles and a chest clip, a flag pin, a little ice-cream drip"""
    dark = mix(col, INK, 0.32)
    def draw(cx, t, w, h, s):
        n, fa = f, -f
        rim = f"M {cx-w*0.38:.1f} {t-4*s:.1f} Q {cx:.1f} {t+h*0.26:.1f} {cx+w*0.38:.1f} {t-4*s:.1f}"
        out = f'<path d="{rim}" stroke="{INK}" stroke-width="{17*s:.1f}" fill="none"/><path d="{rim}" stroke="{dark}" stroke-width="{12.5*s:.1f}" fill="none"/>'
        out += stitch(rim, s, mix(col, "#ffffff", 0.3), 1.2, 0.6)
        # Mount Fuji print
        px, py = cx + n*w*0.20, t + h*0.38
        out += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{20*s:.1f}" fill="#2f62c9" {_ol(s, 2.0)}/>'
        out += f'<circle cx="{px+n*8*s:.1f}" cy="{py-8*s:.1f}" r="{5*s:.1f}" fill="#d8343b"/>'
        out += f'<path d="M {px-17*s:.1f} {py+11*s:.1f} L {px-5*s:.1f} {py-6*s:.1f} L {px+5*s:.1f} {py-6*s:.1f} L {px+17*s:.1f} {py+11*s:.1f} Z" fill="#7fa4e6" {_ol(s, 1.6)}/>'
        out += f'<path d="M {px-5*s:.1f} {py-6*s:.1f} L {px+5*s:.1f} {py-6*s:.1f} L {px+8*s:.1f} {py-1*s:.1f} L {px+2*s:.1f} {py+1*s:.1f} L {px-2*s:.1f} {py-2*s:.1f} L {px-8*s:.1f} {py-1*s:.1f} Z" fill="#f4f1ea"/>'
        for side in (-1, 1):   # drawstrings
            x0, x1 = cx + side*w*0.09, cx + side*w*0.11
            out += cord([(x0, t + h*0.12), (x0 + side*3*s, t + h*0.28), (x1, t + h*0.42)], s, "#efe9dc", 3.2)
            out += f'<rect x="{x1-2.6*s:.1f}" y="{t+h*0.42:.1f}" width="{5.2*s:.1f}" height="{9*s:.1f}" rx="{1.5*s:.1f}" fill="{SILVER}" {_ol(s, 1.4)}/>'
        # kangaroo pocket
        kp = f"M {cx-w*0.30:.1f} {t+h*0.60:.1f} L {cx+w*0.30:.1f} {t+h*0.60:.1f} Q {cx+w*0.40:.1f} {t+h*0.72:.1f} {cx+w*0.36:.1f} {t+h*0.84:.1f} L {cx-w*0.36:.1f} {t+h*0.84:.1f} Q {cx-w*0.40:.1f} {t+h*0.72:.1f} {cx-w*0.30:.1f} {t+h*0.60:.1f} Z"
        out += f'<path d="{kp}" fill="{mix(col, INK, 0.08)}" {_ol(s, 2.4)}/>'
        out += stitch(f"M {cx-w*0.26:.1f} {t+h*0.63:.1f} L {cx+w*0.26:.1f} {t+h*0.63:.1f}", s, dark, 1.4)
        for side in (-1, 1): out += _line(f"M {cx+side*w*0.30:.1f} {t+h*0.62:.1f} Q {cx+side*w*0.24:.1f} {t+h*0.73:.1f} {cx+side*w*0.34:.1f} {t+h*0.82:.1f}", s, INK, 2.2, 0.8)
        # ribbed waistband
        out += f'<rect x="{cx-w*0.8:.1f}" y="{t+h*0.88:.1f}" width="{w*1.6:.1f}" height="{h*0.2:.1f}" fill="{dark}" {_ol(s, 2.2)}/>'
        for k in range(-12, 13): out += _line(f"M {cx+k*w*0.05:.1f} {t+h*0.89:.1f} L {cx+k*w*0.05:.1f} {t+h*1.05:.1f}", s, mix(dark, INK, 0.3), 1.4, 0.6)
        # ice-cream drip
        out += stain(cx + fa*w*0.20, t + h*0.50, 6*s, s, "#f2a2c0", 5)
        # backpack straps, chest clip, flag pin
        for side in (-1, 1):
            sd = f"M {cx+side*w*0.30:.1f} {t-8*s:.1f} Q {cx+side*w*0.30:.1f} {t+h*0.40:.1f} {cx+side*w*0.42:.1f} {t+h*0.82:.1f}"
            out += f'<path d="{sd}" stroke="{INK}" stroke-width="{19*s:.1f}" fill="none"/><path d="{sd}" stroke="#3a3f4a" stroke-width="{14.5*s:.1f}" fill="none"/>'
            out += stitch(sd, s, "#8a93a4", 1.2, 0.7)
            ax, ay = cx + side*w*0.315, t + h*0.50
            out += f'<rect x="{ax-10*s:.1f}" y="{ay-5*s:.1f}" width="{20*s:.1f}" height="{10*s:.1f}" rx="{2*s:.1f}" fill="#1f1f24" {_ol(s, 1.6)}/>'
        out += f'<rect x="{cx-w*0.30:.1f}" y="{t+h*0.26:.1f}" width="{w*0.60:.1f}" height="{8*s:.1f}" fill="#3a3f4a" {_ol(s, 2.0)}/>'
        out += f'<rect x="{cx-12*s:.1f}" y="{t+h*0.26-4*s:.1f}" width="{24*s:.1f}" height="{16*s:.1f}" rx="{3*s:.1f}" fill="#1f1f24" {_ol(s, 1.8)}/>'
        out += flag_pin(cx + fa*w*0.30, t + h*0.16, s)
        return out
    return draw

def lab_coat(f, shirt="#7fb6e8", tie="#2f62c9", tie_stripes="#f2c230", coat="#eeeeea", lanyard=False, stain_col="#9a6a3e", lower=("ruler", "paper")):
    """a lab coat: shirt V and tie, wide lapels, a placket with white buttons, a breast pocket with a pocket
    protector and pens, a clipped name badge, two big patch pockets with things in them, a coffee stain, creases"""
    lap = mix(coat, "#8a93a4", 0.22); seamc = mix(coat, "#5a6270", 0.55)
    def draw(cx, t, w, h, s):
        n, fa = f, -f
        out = side_seams(cx, t, w, h, s, seamc, 0.34)
        out += shirt_v(cx, t, w, h, s, shirt, tie, 0.40, SILVER, tie_stripes)
        out += lapels(cx, t, w, h, s, lap, 0.46, notch=True, edge_stitch=False)
        out += _line(f"M {cx+n*w*0.03:.1f} {t+h*0.46:.1f} L {cx+n*w*0.02:.1f} {t+h*1.06:.1f}", s, seamc, 2.2, 0.8)
        for i in range(3): out += button(cx + n*w*0.07, t + h*(0.54 + 0.15*i), 4.8*s, "#fbfaf6", s)
        bx = cx + fa*w*0.25 - w*0.105
        prot = f'<rect x="{bx+3*s:.1f}" y="{t+h*0.44-10*s:.1f}" width="{w*0.15:.1f}" height="{16*s:.1f}" fill="#9fc7ee" {_ol(s, 1.6)}/>'
        out += pocket(bx, t + h*0.44, w*0.21, h*0.14, coat, s, False, None, item=prot + pens(bx + 5*s, t + h*0.44, s, ("#d8423a", "#2f62c9", "#1f1a1c")))
        out += rot(cx + n*w*0.20, t + h*0.42, n*-4, name_tag(cx + n*w*0.20 - 21*s, t + h*0.42, s, "#ffffff", "#43a86b", 42, 17)
                   + f'<rect x="{cx+n*w*0.20-4*s:.1f}" y="{t+h*0.42-5*s:.1f}" width="{8*s:.1f}" height="{7*s:.1f}" fill="{SILVER}" {_ol(s, 1.2)}/>')
        items = {"ruler": lambda x, y: ruler(x + 6*s, y, s), "paper": lambda x, y: folded_paper(x + 6*s, y, s),
                 "pencil": lambda x, y: pencil(x + 10*s, y, s), "notebook": lambda x, y: notebook(x + 6*s, y, w*0.14, s, "#43a86b")}
        for side, it, dx in ((fa, lower[0], 0.25), (n, lower[1], 0.25)):
            x = cx + side*w*0.25 - w*0.14
            out += pocket(x, t + h*0.70, w*0.28, h*0.18, coat, s, False, None, tilt=side*3, item=items[it](x, t + h*0.70) if it else "")
        out += stain(cx + fa*w*0.12, t + h*0.86, 8*s, s, stain_col, 3) + stain(cx + fa*w*0.20, t + h*0.80, 3.5*s, s, stain_col, 4)
        out += creases(cx, t, w, h, s, seamc, f, 2)
        if lanyard:
            out += cord([(cx-w*0.13, t-2*s), (cx-w*0.10, t+h*0.28), (cx+n*w*0.04, t+h*0.50)], s, "#d8423a", 2.4)
            out += cord([(cx+w*0.13, t-2*s), (cx+w*0.10, t+h*0.28), (cx+n*w*0.04, t+h*0.50)], s, "#d8423a", 2.4)
            out += id_card(cx + n*w*0.04, t + h*0.50, s, "#d8423a", a=f*3)
        return out
    return draw

def office_suit(col, f, tie="#c0392b", tie_stripes=None, square="#f2c230", btn=None):
    """a commuter's suit: shirt and tie, notched lapels, a breast welt pocket with a folded square, two buttons,
    flapped hip pockets, seams"""
    lap = mix(col, INK, 0.22); seamc = mix(col, INK, 0.5); b = btn or mix(col, INK, 0.45)
    def draw(cx, t, w, h, s):
        n, fa = f, -f
        out = side_seams(cx, t, w, h, s, seamc)
        out += shirt_v(cx, t, w, h, s, SHIRT, tie, 0.40, None, tie_stripes)
        out += lapels(cx, t, w, h, s, lap, 0.44)
        out += _line(f"M {cx+n*w*0.03:.1f} {t+h*0.44:.1f} L {cx+n*w*0.02:.1f} {t+h*1.05:.1f}", s, seamc, 2.2, 0.7)
        for i in range(2): out += button(cx + n*w*0.065, t + h*(0.56 + 0.14*i), 5*s, b, s)
        sq = f'<path d="M {cx+fa*w*0.30-9*s:.1f} {t+h*0.44:.1f} L {cx+fa*w*0.30-6*s:.1f} {t+h*0.44-9*s:.1f} L {cx+fa*w*0.30:.1f} {t+h*0.44-3*s:.1f} L {cx+fa*w*0.30+6*s:.1f} {t+h*0.44-10*s:.1f} L {cx+fa*w*0.30+9*s:.1f} {t+h*0.44:.1f} Z" fill="{square}" {_ol(s, 1.6)}/>'
        out += pocket(cx + fa*w*0.30 - w*0.09, t + h*0.44, w*0.18, 0, col, s, welt=True, item=sq)
        for side in (-1, 1):
            x = cx + side*w*0.28 - w*0.12
            out += f'<path d="M {x:.1f} {t+h*0.74:.1f} L {x+w*0.24:.1f} {t+h*0.74:.1f} L {x+w*0.23:.1f} {t+h*0.81:.1f} L {x+w*0.01:.1f} {t+h*0.81:.1f} Z" fill="{lap}" {_ol(s, 2.0)}/>'
        return out
    return draw

def shirt_plus(pattern, col, f, pen=False, lanyard=False):
    """a plain or patterned shirt from the generator, plus a button placket, a chest pocket and collar points"""
    dark = mix(col, INK, 0.35)
    def draw(cx, t, w, h, s):
        out = pattern(cx, t, w, h, s)
        for side in (-1, 1):
            out += f'<path d="M {cx+side*3*s:.1f} {t+4*s:.1f} L {cx+side*w*0.15:.1f} {t-2*s:.1f} L {cx+side*w*0.10:.1f} {t+h*0.12:.1f} Z" fill="{mix(col, "#ffffff", 0.3)}" {_ol(s, 2.0)}/>'
        out += _line(f"M {cx+f*w*0.02:.1f} {t+h*0.12:.1f} L {cx+f*w*0.02:.1f} {t+h*1.05:.1f}", s, dark, 2.0, 0.6)
        for i in range(4): out += button(cx + f*w*0.05, t + h*(0.22 + 0.17*i), 3.8*s, mix(col, "#ffffff", 0.55), s)
        x = cx - f*w*0.24 - w*0.09
        out += pocket(x, t + h*0.34, w*0.18, h*0.13, col, s, False, None, item=pens(x + 6*s, t + h*0.34, s, ("#1f1a1c",)) if pen else "")
        if lanyard:
            out += cord([(cx-w*0.13, t), (cx-w*0.08, t+h*0.32), (cx, t+h*0.52)], s, "#43a86b", 2.4)
            out += cord([(cx+w*0.13, t), (cx+w*0.08, t+h*0.32), (cx, t+h*0.52)], s, "#43a86b", 2.4)
            out += id_card(cx, t + h*0.52, s, "#43a86b")
        return out
    return draw

# ---------------- Rick's level of detail (the cast now uses these) ----------------
# The user: "rick's detail on things isn't that detailed". Their suits are a flat colour pill with a white shirt V, a
# plain tie and the lapel edges; a uniform adds a few buttons; a vest adds two reflective bands; a coat adds one pocket.
# One identity item at most. No stitching, weave, pockets full of pens, badges, chains or cords.
def plain_jacket(base, f, *, shirt=SHIRT, tie="#1d2a5c", btn=GOLD, n_btn=3, mark=False, bag=False, lapel=True):
    """a suit or uniform jacket: shirt V, plain tie, lapels, a short row of buttons (mark = the trainee's
    beginner mark, bag = a plain shoulder strap)"""
    lap = mix(base, INK, 0.22)
    def draw(cx, t, w, h, s):
        out = shirt_v(cx, t, w, h, s, shirt, tie, 0.36, None)
        if lapel: out += lapels(cx, t, w, h, s, lap, 0.40, notch=True, edge_stitch=False)
        for i in range(n_btn): out += button(cx + f*w*0.04, t + h*(0.48 + 0.15*i), 6.0*s, btn, s, holes=False)
        if mark: out += beginner_mark(cx - f*w*0.27, t + h*0.30, s)
        if bag:
            bd = f"M {cx-f*w*0.36:.1f} {t-6*s:.1f} L {cx+f*w*0.60:.1f} {t+h*0.86:.1f}"
            out += f'<path d="{bd}" stroke="{INK}" stroke-width="{17*s:.1f}" fill="none"/><path d="{bd}" stroke="#7a4f2e" stroke-width="{12*s:.1f}" fill="none"/>'
        return out
    return draw

def plain_vest(shirt_col, f, vest="#c9e23a", tie="#1d2a5c"):
    """platform staff: a light shirt and tie under an open hi-vis vest with two silver bands"""
    def draw(cx, t, w, h, s):
        out = shirt_v(cx, t, w, h, s, mix(shirt_col, "#ffffff", 0.45), tie, 0.32, None)
        for side in (-1, 1):
            g = 0.13
            pts = [(cx+side*w*0.17, t-8*s), (cx+side*w*0.80, t-8*s), (cx+side*w*0.80, t+h*1.1), (cx+side*w*g, t+h*1.1), (cx+side*w*g, t+h*0.42)]
            out += f'<path d="{poly(pts)}" fill="{vest}" {_ol(s, 2.4)}/>'
            for yy in (0.56, 0.76):
                x0, x1 = sorted((cx+side*w*g, cx+side*w*0.80))
                out += f'<rect x="{x0:.1f}" y="{t+h*yy:.1f}" width="{x1-x0:.1f}" height="{11*s:.1f}" fill="{SILVER}" {_ol(s, 1.8)}/>'
        return out
    return draw

def plain_hoodie(col, f, strap="#3b3f4f"):
    """a hoodie: the hood's rim round the neck and two backpack straps"""
    rim = mix(col, INK, 0.25)
    def draw(cx, t, w, h, s):
        out = (f'<path d="M {cx-w*0.42:.1f} {t-6*s:.1f} Q {cx:.1f} {t+h*0.22:.1f} {cx+w*0.42:.1f} {t-6*s:.1f} '
               f'L {cx+w*0.30:.1f} {t-6*s:.1f} Q {cx:.1f} {t+h*0.10:.1f} {cx-w*0.30:.1f} {t-6*s:.1f} Z" fill="{rim}" {_ol(s, 2.2)}/>')
        for side in (-1, 1):
            x0 = cx + side*w*0.30
            out += f'<path d="M {x0:.1f} {t-8*s:.1f} L {x0 + side*w*0.04:.1f} {t+h*0.95:.1f}" stroke="{INK}" stroke-width="{16*s:.1f}" fill="none"/>'
            out += f'<path d="M {x0:.1f} {t-8*s:.1f} L {x0 + side*w*0.04:.1f} {t+h*0.95:.1f}" stroke="{strap}" stroke-width="{11*s:.1f}" fill="none"/>'
        return out
    return draw

def plain_labcoat(f, shirt="#7fb6e8", tie=None, coat="#eeeeea", lanyard=None):
    """a lab coat: shirt V (and tie) between the coat's lapels, one breast pocket with one pen, maybe a lanyard"""
    lap = mix(coat, INK, 0.10)
    def draw(cx, t, w, h, s):
        out = shirt_v(cx, t, w, h, s, shirt, tie, 0.34, None)
        out += lapels(cx, t, w, h, s, lap, 0.42, notch=True, edge_stitch=False)
        x = cx - f*w*0.24 - w*0.09
        out += pocket(x, t + h*0.42, w*0.18, h*0.12, coat, s, False, None, item=pens(x + 6*s, t + h*0.42, s, ("#2f62c9",)))
        if lanyard:
            out += cord([(cx-w*0.12, t), (cx-w*0.07, t+h*0.30), (cx, t+h*0.50)], s, lanyard, 2.4)
            out += cord([(cx+w*0.12, t), (cx+w*0.07, t+h*0.30), (cx, t+h*0.50)], s, lanyard, 2.4)
            out += id_card(cx, t + h*0.50, s, lanyard)
        return out
    return draw

def plain_shirt(col, f, tie=None):
    """a plain shirt: collar points and the button line (and a tie)"""
    dark = mix(col, INK, 0.30)
    def draw(cx, t, w, h, s):
        out = ""
        for side in (-1, 1):
            out += f'<path d="M {cx+side*3*s:.1f} {t+4*s:.1f} L {cx+side*w*0.16:.1f} {t-2*s:.1f} L {cx+side*w*0.10:.1f} {t+h*0.13:.1f} Z" fill="{mix(col, "#ffffff", 0.3)}" {_ol(s, 2.0)}/>'
        out += _line(f"M {cx+f*w*0.02:.1f} {t+h*0.14:.1f} L {cx+f*w*0.02:.1f} {t+h*1.05:.1f}", s, dark, 2.0, 0.55)
        if tie: out += shirt_v(cx, t, w*0.0001, h, s, col, tie, 0.34, None)
        return out
    return draw

def plain_tee(col, f, camera=True):
    """a plain T-shirt (a soft round neck) and, for a tourist, a camera hanging on its strap at the chest"""
    def draw(cx, t, w, h, s):
        out = (f'<path d="M {cx-w*0.20:.1f} {t-4*s:.1f} Q {cx:.1f} {t+h*0.12:.1f} {cx+w*0.20:.1f} {t-4*s:.1f}" '
               f'stroke="{mix(col, INK, 0.35)}" stroke-width="{4*s:.1f}" fill="none" stroke-linecap="round"/>')
        if camera:
            for side in (-1, 1):
                out += f'<path d="M {cx+side*w*0.26:.1f} {t-6*s:.1f} L {cx+side*w*0.12:.1f} {t+h*0.40:.1f}" stroke="{INK}" stroke-width="{5.5*s:.1f}" fill="none" stroke-linecap="round"/>'
            bx, by, bw, bh = cx + f*w*0.02, t + h*0.48, w*0.44, h*0.22
            out += f'<rect x="{bx-bw/2:.1f}" y="{by-bh/2:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="{5*s:.1f}" fill="#2b2f3a" {_ol(s, 3.0)}/>'
            out += f'<rect x="{bx-bw*0.36:.1f}" y="{by-bh/2-7*s:.1f}" width="{bw*0.26:.1f}" height="{8*s:.1f}" rx="{2*s:.1f}" fill="#2b2f3a" {_ol(s, 2.4)}/>'
            out += f'<circle cx="{bx+f*bw*0.08:.1f}" cy="{by+2*s:.1f}" r="{bh*0.36:.1f}" fill="#4a5060" {_ol(s, 3.0)}/>'
            out += f'<circle cx="{bx+f*bw*0.08:.1f}" cy="{by+2*s:.1f}" r="{bh*0.18:.1f}" fill="#141018"/>'
        return out
    return draw

# ---------------- his garment details (round 2, measured on the cop, the bowler man, the white suit, the burglar) ----------
# His inner lines are thin (0.010-0.015 W) and drawn in the garment's own dark shade, never black: pocket outlines,
# flaps, plackets, seams. Every lead has something at the neck (collar, lapels, roll-neck), a front edge or placket,
# flap pockets, often a belt or a layer; texture is fine lines only (no dots, no small round clusters).
def shade_line(base):
    """the garment's line colour: its shadow tone (make_characters.cloth_tones) a touch darker"""
    from make_characters import cloth_tones
    return mix(cloth_tones(base)[2], "#000000", 0.12)

def his_pocket(x, y, pw, ph, base, s, flap=True, btn=None, lw=2.6):
    """his chest pocket (the cop's): a rectangle drawn only with the garment's dark line, a flap strip a touch LIGHTER
    than the cloth across its top with a line under it; an optional small button in the flap"""
    ln = shade_line(base); W = 200*s
    out = ""
    fl = ph*0.26 if flap else 0
    if flap: out += f'<rect x="{x:.1f}" y="{y:.1f}" width="{pw:.1f}" height="{fl:.1f}" fill="#ffffff" opacity="0.13"/>'
    out += (f'<rect x="{x:.1f}" y="{y:.1f}" width="{pw:.1f}" height="{ph:.1f}" rx="{0.01*W:.1f}" fill="none" stroke="{ln}" '
            f'stroke-width="{lw*s:.1f}" stroke-linejoin="round"/>')
    if flap: out += f'<path d="M {x:.1f} {y + fl:.1f} L {x + pw:.1f} {y + fl:.1f}" stroke="{ln}" stroke-width="{lw*s:.1f}"/>'
    if btn: out += f'<circle cx="{x + pw/2:.1f}" cy="{y + fl*0.62:.1f}" r="{0.016*W:.1f}" fill="{btn}" stroke="{ln}" stroke-width="{1.4*s:.1f}"/>'
    return out

def his_button(x, y, r, col, base, s):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{col}" stroke="{shade_line(base)}" stroke-width="{1.6*s:.1f}"/>'

def hood_jacket(jacket="#7b4fc2", jumper="#e3a83b", f=1):
    """fr3 (the purple guy, round 2): an open purple hooded zip jacket over a mustard roll-neck jumper, the layering
    of his burglar (a vest over a shirt). Spec (study3 bodies), u across the torso 0-1, v down from the chin to the
    hem 0-1: the jumper a centre strip u .40-.60 at the top widening to .36-.64 at the hem; a roll-neck band v 0-.10,
    0.55 of the torso wide, with 5 short rib lines; the jacket's two front edges slightly curved, 0.012 W, each with a
    light zip tape just inside; two drawstring cords from the collar to v .35 ending in small rectangles (no beads);
    two slanted hand-warmer pocket welts at v .62-.75; a ribbed hem band v .90-1.0 with 8 rib lines. Flat colours,
    lines only: no text, logos, dots. The hood itself is drawn behind the head (hood_behind)."""
    from make_characters import cloth_tones
    lit, mid, shd = cloth_tones(jacket)
    edge, tape = "#3b2366", "#cfc6e0"
    j_sh = "#b98226"
    def draw(cx, t, w, h, s):
        W = 200*s
        chin = t + 0.120*W; hem = t + 1.02*h
        V = lambda v: chin + v*(hem - chin)
        X = lambda u: cx + (u - 0.5)*w*1.04
        out = ""
        # the jumper strip between the open fronts (its own two tones: a darker side away from the light)
        jl, jr = [(X(0.40 - 0.04*v), V(v)) for v in (0, 0.5, 1.05)], [(X(0.60 + 0.04*v), V(v)) for v in (1.05, 0.5, 0)]
        strip = [(X(0.40), V(-0.12))] + jl + jr + [(X(0.60), V(-0.12))]
        out += f'<path d="{poly(strip)}" fill="{jumper}"/>'
        half = [(X(0.50), V(-0.12)), (X(0.50), V(1.05))] + ([(X(0.64 + 0.01), V(1.05)), (X(0.60), V(-0.12))] if f > 0 else
                                                            [(X(0.36 - 0.01), V(1.05)), (X(0.40), V(-0.12))])
        out += f'<path d="{poly(half)}" fill="{j_sh}" opacity="0.45"/>'
        # the roll-neck: a rounded band under the chin with short rib lines
        rw = 0.55*w; ry0, ry1 = V(-0.06), V(0.10)
        out += (f'<rect x="{cx - rw/2:.1f}" y="{ry0:.1f}" width="{rw:.1f}" height="{ry1 - ry0:.1f}" rx="{0.03*W:.1f}" '
                f'fill="{jumper}" stroke="{j_sh}" stroke-width="{2.4*s:.1f}"/>')
        for k in range(5):
            x = cx - rw*0.36 + k*rw*0.18
            out += f'<path d="M {x:.1f} {ry0 + 0.03*W:.1f} L {x:.1f} {ry1 - 0.012*W:.1f}" stroke="{j_sh}" stroke-width="{2.4*s:.1f}" stroke-linecap="round"/>'
        # the jacket's open front edges with the zip tape just inside, curving out a little toward the hem
        for side, u0, u1 in ((-1, 0.40, 0.36), (1, 0.60, 0.64)):
            a, b, c = (X(u0), V(0.05)), (X(u0 - side*0.015), V(0.55)), (X(u1), V(1.05))
            out += f'<path d="M {a[0]:.1f} {a[1]:.1f} Q {b[0]:.1f} {b[1]:.1f} {c[0]:.1f} {c[1]:.1f}" stroke="{edge}" stroke-width="{0.012*W:.1f}" fill="none"/>'
            ti = -side*0.012*W
            out += (f'<path d="M {a[0] + ti:.1f} {a[1]:.1f} Q {b[0] + ti:.1f} {b[1]:.1f} {c[0] + ti:.1f} {c[1]:.1f}" stroke="{tape}" '
                    f'stroke-width="{0.008*W:.1f}" fill="none" opacity="0.9"/>')
        # the drawstring cords from the collar, ending in small rectangles (aglets)
        for side in (-1, 1):
            x0 = X(0.5 + side*0.135)
            out += (f'<path d="M {x0:.1f} {V(0.04):.1f} Q {x0 + side*0.01*W:.1f} {V(0.20):.1f} {x0 - side*0.004*W:.1f} {V(0.33):.1f}" '
                    f'stroke="#efe8d8" stroke-width="{0.014*W:.1f}" fill="none" stroke-linecap="round"/>')
            out += (f'<rect x="{x0 - side*0.004*W - 0.011*W:.1f}" y="{V(0.33):.1f}" width="{0.022*W:.1f}" height="{0.045*W:.1f}" '
                    f'rx="{0.004*W:.1f}" fill="#d9cfbd" stroke="{edge}" stroke-width="{1.2*s:.1f}"/>')
        # the hand-warmer pocket welts, slanted, near each side
        for side in (-1, 1):
            xa, xb = X(0.5 + side*0.20), X(0.5 + side*0.34)
            out += (f'<path d="M {xa:.1f} {V(0.62):.1f} L {xb:.1f} {V(0.75):.1f}" stroke="{edge}" stroke-width="{0.013*W:.1f}" '
                    f'stroke-linecap="round"/>')
            out += (f'<path d="M {xa + side*0.006*W:.1f} {V(0.62) - 0.012*W:.1f} L {xb + side*0.006*W:.1f} {V(0.75) - 0.012*W:.1f}" '
                    f'stroke="{lit}" stroke-width="{0.006*W:.1f}" stroke-linecap="round" opacity="0.7"/>')
        # the ribbed hem band
        hb0 = V(0.90)
        out += f'<rect x="{cx - w:.1f}" y="{hb0:.1f}" width="{2*w:.1f}" height="{hem - hb0 + 0.05*W:.1f}" fill="{shd}"/>'
        out += f'<path d="M {cx - w:.1f} {hb0:.1f} L {cx + w:.1f} {hb0:.1f}" stroke="{edge}" stroke-width="{0.010*W:.1f}"/>'
        for k in range(8):
            x = cx - w*0.42 + k*w*0.12
            out += f'<path d="M {x:.1f} {hb0 + 0.02*W:.1f} L {x:.1f} {hem - 0.005*W:.1f}" stroke="{edge}" stroke-width="{0.010*W:.1f}" opacity="0.8"/>'
        return out
    return draw

def hood_behind(jacket="#7b4fc2"):
    """the jacket's hood lying down on the back: a rolled collar round the back of the neck that shows 0.06-0.08 W
    beside the jaw on each side, the dark lining showing as a band along its top (drawn after the torso, before the
    head, so the head covers its middle)"""
    from make_characters import cloth_tones, ink_ring
    lit, mid, shd = cloth_tones(jacket)
    lining = mix(shd, "#000000", 0.25)
    def draw(cx, hcy, W, H, s, f):
        y0 = hcy + 0.50*W                                          # the base, on the shoulders under the jaw
        from make_characters import catmull
        k = [(-0.29, 0.11), (-0.40, 0.05), (-0.45, -0.06), (-0.36, -0.20), (-0.18, -0.27), (0.0, -0.28), (0.18, -0.27),
             (0.36, -0.20), (0.45, -0.06), (0.40, 0.05), (0.29, 0.11), (0.16, 0.06), (0.0, 0.05), (-0.16, 0.06)]
        pts = catmull([(cx + x*W, y0 + y*W) for x, y in k], 6)    # a soft rolled hood: round ends that tuck into the shoulders
        out = f'<path d="{poly(pts)}" fill="{mid}"/>'
        out += ink_ring(pts, 5.0*s, 0.4)
        return out
    return draw
