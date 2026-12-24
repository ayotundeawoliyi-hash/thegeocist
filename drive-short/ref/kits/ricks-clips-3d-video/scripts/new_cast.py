"""New cast: Hong Kong 'villain hitting' Short + a Rich vs Poor pair.
Uses make_characters.py (same look as the gravity hill cast)."""
import os, math, random
from make_characters import *

# ---------- clothing details (torso_extra) ----------
def office_shirt(cx, t, w, h, s):
    out = f'<path d="M {cx-w*0.22} {t-3} L {cx} {t+h*0.14} L {cx+w*0.22} {t-3} Z" fill="#ffffff" stroke="{INK}" stroke-width="{2.5*s}"/>'
    out += (f'<path d="M {cx-6*s} {t+h*0.10} L {cx+6*s} {t+h*0.10} L {cx+8*s} {t+h*0.52} L {cx} {t+h*0.60} L {cx-8*s} {t+h*0.52} Z" '
            f'fill="#3a6fc4" stroke="{INK}" stroke-width="{2.5*s}"/>')
    out += f'<path d="M {cx-5*s} {t+h*0.30} L {cx+6*s} {t+h*0.22}" stroke="#2a4f94" stroke-width="{3*s}"/>'
    out += f'<rect x="{cx+w*0.14}" y="{t+h*0.24}" width="{w*0.18}" height="{h*0.14}" rx="{3*s}" fill="none" stroke="{mix("#e9edf2", INK, 0.35)}" stroke-width="{2.5*s}"/>'
    return out

def polo_shirt(cx, t, w, h, s):
    out = f'<path d="M {cx-w*0.24} {t-3} Q {cx-w*0.12} {t+h*0.12} {cx} {t+h*0.05} Q {cx+w*0.12} {t+h*0.12} {cx+w*0.24} {t-3} Z" fill="{mix("#e0b13a", "#ffffff", 0.3)}" stroke="{INK}" stroke-width="{2.5*s}"/>'
    for i in range(2):
        out += f'<circle cx="{cx}" cy="{t+h*(0.16+0.1*i)}" r="{3.5*s}" fill="{INK}" opacity="0.7"/>'
    out += f'<path d="M {cx-w*0.32} {t+h*0.24} L {cx-w*0.12} {t+h*0.24} L {cx-w*0.12} {t+h*0.40} L {cx-w*0.32} {t+h*0.40} Z" fill="none" stroke="{mix("#e0b13a", INK, 0.4)}" stroke-width="{2.5*s}"/>'
    out += f'<path d="M {cx-w*0.27} {t+h*0.18} L {cx-w*0.27} {t+h*0.30}" stroke="#d8423a" stroke-width="{4*s}" stroke-linecap="round"/>'
    return out

def cardigan(cx, t, w, h, s):
    out = f'<path d="M {cx-w*0.08} {t-3} L {cx} {t+h*0.95} L {cx+w*0.08} {t-3} Z" fill="#efe6d6"/>'
    out += f'<path d="M {cx-w*0.09} {t} L {cx-w*0.01} {t+h*0.95}" stroke="{mix("#8e5bd0", INK, 0.35)}" stroke-width="{3*s}"/>'
    for i in range(4):
        out += f'<circle cx="{cx-w*0.05}" cy="{t+h*(0.22+0.17*i)}" r="{4.5*s}" fill="#f4e6b8" stroke="{INK}" stroke-width="{2*s}"/>'
    # pearl necklace
    for k in range(9):
        a = math.pi*(0.15 + 0.7*k/8)
        out += f'<circle cx="{cx+math.cos(a)*w*0.26}" cy="{t+math.sin(a)*h*0.13}" r="{3.6*s}" fill="#fbf6ee" stroke="{INK}" stroke-width="{1.5*s}"/>'
    return out

def rich_suit(cx, t, w, h, s):
    out = f'<path d="M {cx-w*0.18} {t-3} L {cx} {t+h*0.40} L {cx+w*0.18} {t-3} Z" fill="#ffffff"/>'
    out += (f'<path d="M {cx-6*s} {t+h*0.04} L {cx+6*s} {t+h*0.04} L {cx+8*s} {t+h*0.32} L {cx} {t+h*0.40} L {cx-8*s} {t+h*0.32} Z" '
            f'fill="#e7b928" stroke="{INK}" stroke-width="{2.5*s}"/>')
    for side in (-1, 1):   # lapels
        out += f'<path d="M {cx+side*w*0.18} {t-3} L {cx+side*w*0.02} {t+h*0.42} L {cx+side*w*0.30} {t+h*0.18} Z" fill="{mix("#5b2a86", INK, 0.25)}" stroke="{INK}" stroke-width="{2.5*s}" stroke-linejoin="round"/>'
    out += f'<path d="M {cx+w*0.20} {t+h*0.30} l {9*s} {-7*s} l {9*s} {7*s} l {-9*s} {6*s} Z" fill="#e04b6a" stroke="{INK}" stroke-width="{2*s}"/>'  # pocket square
    for i in range(2):
        out += f'<circle cx="{cx+3*s}" cy="{t+h*(0.56+0.16*i)}" r="{5*s}" fill="#e7b928" stroke="{INK}" stroke-width="{2*s}"/>'
    return out

def hoodie(cx, t, w, h, s):
    out = f'<path d="M {cx-w*0.30} {t-2} Q {cx} {t+h*0.20} {cx+w*0.30} {t-2}" stroke="{mix("#7d8590", INK, 0.35)}" stroke-width="{7*s}" fill="none"/>'
    for side in (-1, 1):   # drawstrings
        out += f'<path d="M {cx+side*w*0.10} {t+h*0.08} L {cx+side*w*0.12} {t+h*0.32}" stroke="#d9d4c7" stroke-width="{3*s}" stroke-linecap="round"/>'
    out += f'<path d="M {cx-w*0.30} {t+h*0.60} L {cx+w*0.30} {t+h*0.60} L {cx+w*0.26} {t+h*0.80} L {cx-w*0.26} {t+h*0.80} Z" fill="none" stroke="{mix("#7d8590", INK, 0.4)}" stroke-width="{2.5*s}"/>'
    # stitched patch
    px, py = cx + w*0.26, t + h*0.30
    out += f'<rect x="{px-14*s}" y="{py-12*s}" width="{26*s}" height="{22*s}" rx="{3*s}" fill="#8a6a4a" stroke="{INK}" stroke-width="{2*s}" transform="rotate(-8 {px} {py})"/>'
    out += f'<rect x="{px-10*s}" y="{py-8*s}" width="{18*s}" height="{14*s}" fill="none" stroke="#e8dcc4" stroke-width="{1.6*s}" stroke-dasharray="{3*s} {2.5*s}" transform="rotate(-8 {px} {py})"/>'
    return out

# ---------- hair ----------
def granny_bun_back(color):
    def draw(cx, hcy, W, H, s, f):
        bx, by = cx - f*W*0.06, hcy - H*0.56
        bun = wobble([(bx + math.cos(a)*30*s, by + math.sin(a)*26*s) for a in [i*math.pi/16 for i in range(32)]], 1.5*s, 77)
        out = f'<path d="{poly(bun)}" fill="{color}"/>' + ink_ring(bun, 7*s, 0.4)
        for k in range(3):   # swirl lines in the bun
            out += stroke(f"M {bx-20*s+k*6*s:.1f} {by+8*s:.1f} Q {bx:.1f} {by-22*s+k*8*s:.1f} {bx+18*s-k*4*s:.1f} {by+4*s:.1f}", s, 2, mix(color, INK, 0.4))
        return out
    return draw

def granny_hair(color):
    dark = mix(color, INK, 0.40)
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.20
        cap = hair_cap(hp, cx, hcy, H, base, 1.05)
        # wavy edge dipping down at the sides
        edge = []
        n = 10
        for i in range(n+1):
            x = cx + W*0.53 - 1.06*W*i/n
            dip = (abs(i - n/2)/(n/2))**2 * H*0.16
            edge.append((x, base + dip + (5*s if i % 2 else 0)))
        top = [p for p in cap if p[1] < base - 1]
        shape = sorted(top, key=lambda p: math.atan2(p[1]-hcy, p[0]-cx)) + edge
        out = f'<path d="{poly(shape)}" fill="{color}"/>'
        out += f'<clipPath id="gh{int(cx)}"><path d="{poly(shape)}"/></clipPath><g clip-path="url(#gh{int(cx)})">'
        for k in range(8):
            x = cx - W*0.45 + k*W*0.13
            out += stroke(f"M {cx - f*W*0.05:.1f} {hcy-H*0.50:.1f} Q {x:.1f} {hcy-H*0.42:.1f} {x+ (x-cx)*0.1:.1f} {base+H*0.08:.1f}", s, 1.8, dark)
        out += '</g>' + ink_ring(shape, 7*s, 0.4)
        return out
    return draw

def slick_hair(color):
    dark = mix(color, INK, 0.45)
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.17
        shape = skull_cap(hp, cx, hcy, H, base, -12*s, 1.05)
        out = f'<path d="{poly(shape)}" fill="{color}"/>'
        out += f'<clipPath id="sl{int(cx)}"><path d="{poly(shape)}"/></clipPath><g clip-path="url(#sl{int(cx)})">'
        for k in range(6):   # combed-back lines
            y = hcy - H*0.46 + k*H*0.055
            out += stroke(f"M {cx + f*W*0.16:.1f} {y:.1f} Q {cx - f*W*0.15:.1f} {y-8*s:.1f} {cx - f*W*0.55:.1f} {y+10*s:.1f}", s, 2, dark)
        out += '</g>' + ink_ring(shape, 7*s, 0.4)
        return out
    return draw

# ---------- face overlays ----------
def sunglasses(x, y, W, H, s, f):
    ex = W*0.13; out = ""
    for side in (-1, 1):
        lens = wobble([(x+side*ex + math.cos(a)*24*s, y + 2*s + math.sin(a)*(15 if math.sin(a) < 0 else 19)*s) for a in [i*math.pi/16 for i in range(32)]], 0.8*s, 5+side)
        out += f'<path d="{poly(lens)}" fill="#1c1426"/>' + ink_ring(lens, 4*s, 0.2)
        out += f'<path d="M {x+side*ex-12*s} {y-6*s} l {9*s} {-3*s}" stroke="#6b5a8a" stroke-width="{3*s}" stroke-linecap="round"/>'
    out += stroke(f"M {x-ex+22*s} {y-4*s} Q {x} {y-10*s} {x+ex-22*s} {y-4*s}", s, 4.5)
    return out

def stubble(x, y, W, H, s, f):
    rnd = random.Random(9); out = ""
    for _ in range(40):
        a = rnd.uniform(0.15, 0.85)*math.pi; r = rnd.uniform(0.25, 0.42)
        out += f'<circle cx="{x + math.cos(a)*W*r:.1f}" cy="{y + H*0.10 + math.sin(a)*H*0.30:.1f}" r="{1.6*s:.1f}" fill="#6a6075" opacity="0.55"/>'
    return out

def eye_bags(x, y, W, H, s, f):
    ex = W*0.13
    return "".join(stroke(f"M {x+side*ex-10*s:.1f} {y+14*s:.1f} Q {x+side*ex:.1f} {y+20*s:.1f} {x+side*ex+10*s:.1f} {y+14*s:.1f}", s, 2.2, "#8a7f95") for side in (-1, 1))

# ---------- props (held in the near hand) ----------
def slipper_prop(hands, s, f):
    hx, hy = hands["near"]
    # sole sticking up out of the fist, tilted back like mid-swing
    ang = -25*f
    sole = wobble(catmull([(0, 6), (-16, -20), (-15, -70), (0, -100), (16, -72), (16, -20)], 8), 1.2, 3)
    pts = [(hx + (px*math.cos(math.radians(ang)) - py*math.sin(math.radians(ang)))*s,
            hy + (px*math.sin(math.radians(ang)) + py*math.cos(math.radians(ang)))*s) for px, py in sole]
    out = f'<path d="{poly(pts)}" fill="#e04b6a"/>' + ink_ring(pts, 6*s, 0.4)
    strap = [(hx + (px*math.cos(math.radians(ang)) - py*math.sin(math.radians(ang)))*s,
              hy + (px*math.sin(math.radians(ang)) + py*math.cos(math.radians(ang)))*s) for px, py in [(-17, -62), (0, -54), (17, -62), (17, -78), (0, -70), (-17, -78)]]
    out += f'<path d="{poly(catmull(strap, 4))}" fill="#f2c230"/>' + ink_ring(catmull(strap, 4), 4*s, 0.3)
    out += f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{12*s:.1f}" fill="{INK}"/>'
    return out

def sandwich_prop(hands, s, f):
    hx, hy = hands["near"]
    x, y = hx + f*6*s, hy - 18*s
    bread = wobble([(x + math.cos(a)*30*s, y + math.sin(a)*(12 if math.sin(a) < 0 else 16)*s) for a in [i*math.pi/16 for i in range(32)]], 1*s, 4)
    out = f'<path d="{poly(bread)}" fill="#e8b866"/>' + ink_ring(bread, 5*s, 0.3)
    out += f'<path d="M {x-30*s} {y+2*s} q {10*s} {8*s} {20*s} 0 t {20*s} 0 t {20*s} 0" stroke="#5fb346" stroke-width="{6*s}" fill="none" stroke-linecap="round"/>'
    out += f'<path d="M {x-26*s} {y+8*s} L {x+26*s} {y+8*s}" stroke="#e04b4b" stroke-width="{5*s}" stroke-linecap="round"/>'
    # bite mark
    out += f'<circle cx="{x+f*30*s}" cy="{y-6*s}" r="{9*s}" fill="#f3f0ea" opacity="0"/>'
    out += f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{12*s:.1f}" fill="{INK}"/>'
    return out

def cash_prop(hands, s, f):
    hx, hy = hands["near"]; out = ""
    for k in range(5):   # fan of bills
        a = math.radians(-60 + k*22) * f
        cxp, cyp = hx + math.sin(a)*30*s, hy - math.cos(a)*30*s
        out += (f'<g transform="rotate({math.degrees(a):.1f} {cxp:.1f} {cyp:.1f})">'
                f'<rect x="{cxp-14*s:.1f}" y="{cyp-28*s:.1f}" width="{28*s:.1f}" height="{56*s:.1f}" rx="{3*s:.1f}" fill="#7cc46a" stroke="{INK}" stroke-width="{3.5*s:.1f}"/>'
                f'<circle cx="{cxp:.1f}" cy="{cyp:.1f}" r="{7*s:.1f}" fill="none" stroke="#3f8a3a" stroke-width="{2.5*s:.1f}"/></g>')
    out += f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{12*s:.1f}" fill="{INK}"/>'
    return out

def coin_prop(hands, s, f):
    hx, hy = hands["near"]
    x, y = hx + f*4*s, hy - 22*s
    return (f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{13*s:.1f}" fill="#d9a441" stroke="{INK}" stroke-width="{4*s:.1f}"/>'
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{7*s:.1f}" fill="none" stroke="#a8781e" stroke-width="{2*s:.1f}"/>'
            f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{12*s:.1f}" fill="{INK}"/>')

# ---------- cast ----------
HK_CAST = [
    dict(id="office", name="Office_Worker", seed=401, face_dir=1, build="regular",
         torso="#e9edf2", pants="#3a3a48", torso_extra=office_shirt,
         face=face_lib2("nervous"), hat=make_hair("messy", "#3b2a20", 401), behind=make_behind("none", "#3b2a20", 401),
         arms={"both": POSES["down"]}),
    dict(id="coworker", name="Coworker", seed=402, face_dir=-1, build="chubby",
         torso="#e0b13a", pants="#7a6a52", torso_extra=polo_shirt,
         face=face_lib2("smirk"), hat=make_hair("bald", "#1f1a1c", 403),
         arms={"near": ((0.62, 0.50), (0.58, 0.30)), "far": POSES["down"]}, prop=sandwich_prop),
    dict(id="granny", name="Granny", seed=405, face_dir=1, build="thin", scale=0.9, leg_len=0.85,
         torso="#8e5bd0", pants="#3a3346", skirt="#5b3a6b", torso_extra=cardigan,
         face=face_lib2("unimpressed"), hat=granny_hair("#c9c5d1"), behind=granny_bun_back("#c9c5d1"),
         arms={"near": ((0.62, 0.05), (0.66, -0.38)), "far": POSES["down"]}, prop=slipper_prop),
]

RICH_POOR = [
    dict(id="rich", name="Rich_Guy", seed=411, face_dir=1, build="chubby",
         torso="#5b2a86", pants="#2b1e3c", torso_extra=rich_suit,
         face=with_overlay(face_lib2("smirk"), sunglasses), hat=slick_hair("#1f1a1c"),
         arms={"near": ((0.66, 0.40), (0.70, 0.12)), "far": POSES["down"]}, prop=cash_prop),
    dict(id="poor", name="Poor_Guy", seed=412, face_dir=-1, build="thin",
         torso="#7d8590", pants="#4a4f5a", torso_extra=hoodie,
         face=with_overlay(with_overlay(face_lib2("bored"), eye_bags), stubble), hat=make_hair("beanie", "#b5532e", 412),
         behind=make_behind("beanie", "#5a3b24", 412),
         arms={"near": ((0.50, 0.78), (0.58, 0.38)), "far": POSES["down"]}, prop=coin_prop),
]

if __name__ == "__main__":
    OUT = "characters/new_cast"
    os.makedirs(OUT, exist_ok=True)
    for c in HK_CAST + RICH_POOR:
        fn = f"{OUT}/{c['name']}.svg"
        open(fn, "w").write(svg_doc(character(c, 300, 950), 600, 1000))
        to_png(fn, f"{OUT}/{c['name']}.png", 1200)
    for title, cast, fname in (("Hong Kong villain hitting", HK_CAST, "HK_Cast"), ("Rich vs Poor", RICH_POOR, "Rich_vs_Poor")):
        W = 220 + 500*len(cast); parts = []
        for i, c in enumerate(cast):
            x = 330 + i*500
            parts.append(character(c, x, 1030))
            parts.append(f'<text x="{x}" y="1105" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="40" fill="{INK}">{c["name"].replace("_", " ")}</text>')
        open(f"{OUT}/{fname}.svg", "w").write(svg_doc("".join(parts), W, 1150, bg="#f3f0ea"))
        to_png(f"{OUT}/{fname}.svg", f"{OUT}/{fname}.png")
    print("done")

# ======================= Poor guy v2 (newsboy cap, patched coat, coin raised) =======================
def worn_face(mouth="o"):
    def face(x, y, W, H, s, f):
        ex = W*0.13; out = ""
        for side in (-1, 1):
            exx = x + side*ex
            # sleepy half-closed eyes: dark half-oval under a heavy lid line
            cid = f"we{int(exx*10)}{int(y)}"
            out += (f'<clipPath id="{cid}"><rect x="{exx-16*s:.1f}" y="{y+1*s:.1f}" width="{32*s:.1f}" height="{20*s:.1f}"/></clipPath>'
                    f'<g clip-path="url(#{cid})"><ellipse cx="{exx:.1f}" cy="{y+1*s:.1f}" rx="{11*s:.1f}" ry="{9*s:.1f}" fill="{DARK}"/></g>')
            out += stroke(f"M {exx-16*s:.1f} {y+2*s:.1f} Q {exx:.1f} {y-2*s:.1f} {exx+16*s:.1f} {y+2*s:.1f}", s, 6.5)
            # worried brows: inner end lifted
            out += tapered((exx + side*20*s, y-14*s), (exx + side*4*s, y-20*s), (exx - side*14*s, y-28*s), 7, 1)
        # stubble on cheeks and chin
        rnd = random.Random(int(x) + 7)
        for side in (-1, 1):
            for _ in range(16):
                px = x + side*W*rnd.uniform(0.17, 0.36); py = y + H*rnd.uniform(0.10, 0.30)
                out += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{rnd.uniform(1.6, 3.0)*s:.1f}" fill="#8a7563" opacity="0.75"/>'
        for _ in range(10):
            px = x + W*rnd.uniform(-0.10, 0.10); py = y + H*rnd.uniform(0.34, 0.40)
            out += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{rnd.uniform(1.4, 2.4)*s:.1f}" fill="#8a7563" opacity="0.6"/>'
        my = y + H*0.24
        if mouth == "o":
            out += f'<ellipse cx="{x+f*2*s:.1f}" cy="{my:.1f}" rx="{8*s:.1f}" ry="{10*s:.1f}" fill="{DARK}"/>'
            out += f'<ellipse cx="{x+f*2*s:.1f}" cy="{my+4*s:.1f}" rx="{4.5*s:.1f}" ry="{4*s:.1f}" fill="#c4384a"/>'
        else:   # flat tired line
            out += stroke(f"M {x-12*s:.1f} {my:.1f} Q {x:.1f} {my-2*s:.1f} {x+12*s:.1f} {my+1*s:.1f}", s, 5)
        return out
    return face


def happy_face(stubble=False, blush=False):
    """Closed happy eyes, pink blush, big D-shaped open smile with a top-teeth strip and tongue."""
    def face(x, y, W, H, s, f):
        ex = W*0.13; out = ""
        # blush (soft radial), off by default
        for side in ((-1, 1) if blush else ()):
            gid = f"bl{int(x)}{side+1}"
            bx, by = x + side*W*0.27, y + H*0.15
            out += (f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#f08a9a" stop-opacity="0.75"/>'
                    f'<stop offset="1" stop-color="#f08a9a" stop-opacity="0"/></radialGradient></defs>'
                    f'<ellipse cx="{bx:.1f}" cy="{by:.1f}" rx="{26*s:.1f}" ry="{15*s:.1f}" fill="url(#{gid})"/>')
        if stubble:
            rnd = random.Random(int(x) + 7)
            for side in (-1, 1):
                for _ in range(12):
                    px = x + side*W*rnd.uniform(0.20, 0.38); py = y + H*rnd.uniform(0.22, 0.34)
                    out += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{rnd.uniform(1.6, 2.6)*s:.1f}" fill="#8a7563" opacity="0.6"/>'
        # closed happy eyes: upside-down U arches
        for side in (-1, 1):
            exx = x + side*ex
            out += tapered((exx-15*s, y+5*s), (exx, y-13*s), (exx+15*s, y+5*s), 7, 1)
        # D-shaped open smile
        mx, my = x + f*2*s, y + H*0.20
        w, d = 30*s, 30*s
        mouth = f"M {mx-w:.1f} {my:.1f} Q {mx:.1f} {my-3*s:.1f} {mx+w:.1f} {my:.1f} Q {mx+w*0.95:.1f} {my+d:.1f} {mx:.1f} {my+d:.1f} Q {mx-w*0.95:.1f} {my+d:.1f} {mx-w:.1f} {my:.1f} Z"
        cid = f"hm{int(mx)}{int(my)}"
        out += f'<path d="{mouth}" fill="{DARK}"/>'
        out += (f'<clipPath id="{cid}"><path d="{mouth}"/></clipPath><g clip-path="url(#{cid})">'
                f'<rect x="{mx-w:.1f}" y="{my-4*s:.1f}" width="{2*w:.1f}" height="{10*s:.1f}" fill="#ffffff"/>'
                f'<ellipse cx="{mx:.1f}" cy="{my+d:.1f}" rx="{19*s:.1f}" ry="{12*s:.1f}" fill="#e2566a"/></g>')
        out += f'<path d="{mouth}" fill="none" stroke="{DARK}" stroke-width="{4*s:.1f}" stroke-linejoin="round"/>'
        return out
    return face

def newsboy_cap(color):
    dark = mix(color, INK, 0.35)
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.17
        raw = skull_cap(hp, cx, hcy, H, base, 4*s, 1.11)
        # flatten the crown and puff it forward over the face side
        cap = []
        for x, y in raw:
            y2 = base - (base - y)*0.97
            x2 = x + f*max(0, (base - y))*0.10
            cap.append((x2, y2))
        out = f'<path d="{poly(cap)}" fill="{color}"/>'
        cid = f"nb{int(cx)}{int(hcy)}"
        out += f'<clipPath id="{cid}"><path d="{poly(cap)}"/></clipPath><g clip-path="url(#{cid})">'
        for k in range(-3, 4):   # panel seams
            out += stroke(f"M {cx + f*W*0.12:.1f} {hcy-H*0.44:.1f} Q {cx + k*W*0.16:.1f} {hcy-H*0.36:.1f} {cx + k*W*0.20:.1f} {base:.1f}", s, 2, dark)
        out += speckle(cx-W*0.6, hcy-H*0.6, W*1.2, H*0.5, 61, int(70*s), s, [(dark, 0.4)])
        # band
        out += f'<path d="M {cx-W*0.7} {base-10*s} Q {cx} {base-4*s} {cx+W*0.7} {base-10*s} L {cx+W*0.7} {base+6*s} L {cx-W*0.7} {base+6*s} Z" fill="{dark}" opacity="0.55"/>'
        out += '</g>' + ink_ring(cap, 7*s, 0.4)
        # patch on the crown
        px, py = cx - f*W*0.08, hcy - H*0.40
        out += (f'<g transform="rotate({6*f} {px:.1f} {py:.1f})"><rect x="{px-20*s:.1f}" y="{py-11*s:.1f}" width="{40*s:.1f}" height="{22*s:.1f}" rx="{3*s:.1f}" fill="{mix(color, "#ffffff", 0.35)}" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
                f'<rect x="{px-15*s:.1f}" y="{py-6.5*s:.1f}" width="{30*s:.1f}" height="{13*s:.1f}" fill="none" stroke="{INK}" stroke-width="{1.6*s:.1f}" stroke-dasharray="{3*s:.1f} {2.5*s:.1f}" opacity="0.7"/></g>')
        # short stiff bill on the facing side
        bx0, bx1 = cx - f*W*0.02, cx + f*W*0.66
        bill = catmull([(bx0, base - 4*s), ((bx0+bx1)/2, base - 7*s), (bx1, base + 4*s), (bx1 - f*10*s, base + 16*s), ((bx0+bx1)/2, base + 14*s), (bx0, base + 8*s)], 6)
        out += f'<path d="{poly(bill)}" fill="{dark}"/>' + ink_ring(bill, 6.5*s, 0.4)
        return out
    return draw

def patched_coat(cx, t, w, h, s):
    out = ""
    for i in range(4):   # buttons down the front
        out += f'<circle cx="{cx + w*0.06:.1f}" cy="{t + h*(0.16 + 0.18*i):.1f}" r="{5.5*s:.1f}" fill="#5e3b22" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>'
    out += f'<path d="M {cx-w*0.02} {t} L {cx-w*0.02} {t+h}" stroke="#5e3b22" stroke-width="{2.5*s}" opacity="0.6"/>'
    # big patch with cross-stitches
    px, py, pw, ph = cx - w*0.42, t + h*0.42, w*0.40, h*0.22
    out += f'<rect x="{px:.1f}" y="{py:.1f}" width="{pw:.1f}" height="{ph:.1f}" rx="{3*s:.1f}" fill="#d8b46a" stroke="{INK}" stroke-width="{2.6*s:.1f}" transform="rotate(-3 {px+pw/2:.1f} {py+ph/2:.1f})"/>'
    for k in range(6):
        sx = px + 4*s + k*(pw - 8*s)/5
        out += stroke(f"M {sx:.1f} {py-5*s:.1f} L {sx:.1f} {py+5*s:.1f}", s, 2, INK)
        out += stroke(f"M {sx:.1f} {py+ph-5*s:.1f} L {sx:.1f} {py+ph+5*s:.1f}", s, 2, INK)
    for k in range(3):
        sy = py + 6*s + k*(ph - 12*s)/2
        out += stroke(f"M {px-5*s:.1f} {sy:.1f} L {px+5*s:.1f} {sy:.1f}", s, 2, INK)
        out += stroke(f"M {px+pw-5*s:.1f} {sy:.1f} L {px+pw+5*s:.1f} {sy:.1f}", s, 2, INK)
    # second small patch near the shoulder
    out += f'<rect x="{cx+w*0.18:.1f}" y="{t+h*0.06:.1f}" width="{w*0.18:.1f}" height="{h*0.09:.1f}" rx="{2*s:.1f}" fill="#7a6a5a" stroke="{INK}" stroke-width="{2*s:.1f}"/>'
    return out

def big_coin_prop(hands, s, f):
    hx, hy = hands["near"]
    x, y = hx + f*8*s, hy - 34*s
    out = f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{38*s:.1f}" fill="#e7b928" stroke="{INK}" stroke-width="{6*s:.1f}"/>'
    out += f'<circle cx="{x+3*s:.1f}" cy="{y+3*s:.1f}" r="{29*s:.1f}" fill="#c99515" opacity="0.6"/>'
    out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{29*s:.1f}" fill="none" stroke="#b07f0d" stroke-width="{3.5*s:.1f}"/>'
    # embossed "1"
    out += (f'<path d="M {x-7*s:.1f} {y-10*s:.1f} L {x+3*s:.1f} {y-18*s:.1f} L {x+3*s:.1f} {y+16*s:.1f} M {x-7*s:.1f} {y+16*s:.1f} L {x+13*s:.1f} {y+16*s:.1f}" '
            f'stroke="#9a6d08" stroke-width="{6*s:.1f}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>')
    # shine (on the coin only, not on the character)
    out += f'<path d="M {x-24*s:.1f} {y-8*s:.1f} A {26*s:.1f} {26*s:.1f} 0 0 1 {x-6*s:.1f} {y-25*s:.1f}" stroke="#fff3c4" stroke-width="{4*s:.1f}" fill="none" stroke-linecap="round"/>'
    out += f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{13*s:.1f}" fill="{INK}"/>'
    return out

POOR_V2 = dict(id="poor2", name="Poor_Guy_v2", seed=421, face_dir=-1, build="regular", leg_len=1.15,
               torso="#9a6a3e", pants="#3a3346", torso_extra=patched_coat, skin="#f1d2b4",
               face=happy_face(), hat=newsboy_cap("#8d8a92"),
               arms={"near": ((0.66, 0.12), (0.82, -0.42)), "far": ((0.46, 0.55), (0.48, 1.00))},
               prop=big_coin_prop)

if __name__ == "__main__":
    OUT = "characters/new_cast"
    fn = f"{OUT}/Poor_Guy_v2.svg"
    open(fn, "w").write(svg_doc(character(POOR_V2, 300, 950), 600, 1000))
    to_png(fn, f"{OUT}/Poor_Guy_v2.png", 1200)

# ======================= Railroad worker (striped engineer cap, teal vest, neckerchief, hacksaw) =======================
def engineer_cap(base_col="#2f4f9a", stripe_col="#eef1f6"):
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.15
        raw = skull_cap(hp, cx, hcy, H, base, 4*s, 1.14)
        cap = [(x + f*max(0, (base - y))*0.16, base - (base - y)*1.06) for x, y in raw]   # puffy, leaning forward
        out = f'<path d="{poly(cap)}" fill="{base_col}"/>'
        cid = f"ec{int(cx)}{int(hcy)}"
        out += f'<clipPath id="{cid}"><path d="{poly(cap)}"/></clipPath><g clip-path="url(#{cid})">'
        top_x = cx + f*W*0.14
        top_y = min(p[1] for p in cap)
        for k in range(-9, 10):   # pinstripes that follow the dome (bunch together toward the sides)
            u = k/9.5
            bx = cx + f*W*0.10 + u*W*0.72
            tx = top_x + u*W*0.30
            mx = (tx + bx)/2 + u*W*0.10
            out += f'<path d="M {tx:.1f} {top_y-4*s:.1f} Q {mx:.1f} {(top_y+base)/2:.1f} {bx:.1f} {base+6*s:.1f}" stroke="{stripe_col}" stroke-width="{3.6*s:.1f}" fill="none"/>'
        out += f'<ellipse cx="{cx+W*0.30}" cy="{base-H*0.05}" rx="{W*0.45}" ry="{H*0.16}" fill="#10183a" opacity="0.22"/>'
        out += '</g>' + ink_ring(cap, 7*s, 0.4)
        out += f'<circle cx="{top_x:.1f}" cy="{min(p[1] for p in cap)+6*s:.1f}" r="{6.5*s:.1f}" fill="{stripe_col}" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
        # short bill
        bx0, bx1 = cx + f*W*0.02, cx + f*W*0.62
        bill = catmull([(bx0, base - 3*s), ((bx0+bx1)/2, base - 6*s), (bx1, base + 6*s), (bx1 - f*10*s, base + 17*s), ((bx0+bx1)/2, base + 14*s), (bx0, base + 9*s)], 6)
        out += f'<path d="{poly(bill)}" fill="{mix(base_col, INK, 0.35)}"/>' + ink_ring(bill, 6*s, 0.4)
        return out
    return draw

def side_hair(color):
    """Hair showing under the cap at the back and side of the head (drawn behind the head)."""
    def draw(cx, hcy, W, H, s, f):
        bx = cx - f*W*0.40
        pts = catmull([(bx + f*W*0.30, hcy - H*0.30), (bx - f*W*0.16, hcy - H*0.26), (bx - f*W*0.16, hcy + H*0.10),
                       (bx + f*W*0.05, hcy + H*0.16), (bx + f*W*0.12, hcy - H*0.05)], 8)
        return f'<path d="{poly(pts)}" fill="{color}"/>' + ink_ring(pts, 6*s, 0.4)
    return draw

def side_hair_front(color):
    """Sideburn patch in front of the head on the back side, below the cap."""
    def draw(cx, hcy, W, H, s, f, hp):
        x0 = cx - f*W*0.47
        pts = catmull([(x0 - f*2*s, hcy - H*0.22), (x0 + f*W*0.26, hcy - H*0.22), (x0 + f*W*0.20, hcy - H*0.04),
                       (x0 + f*W*0.12, hcy + H*0.10), (x0 + f*W*0.03, hcy + H*0.06)], 8)
        dark = mix(color, INK, 0.4)
        out = f'<path d="{poly(pts)}" fill="{color}"/>'
        for k in range(3):
            out += stroke(f"M {x0 + f*W*(0.05+0.05*k):.1f} {hcy-H*0.18:.1f} L {x0 + f*W*(0.04+0.04*k):.1f} {hcy+H*0.0:.1f}", s, 1.8, dark)
        return out + ink_ring(pts, 5*s, 0.4)
    return draw

def whistle_face(x, y, W, H, s, f):
    ex = W*0.13; out = ""
    for side in (-1, 1):   # closed happy eyes
        exx = x + side*ex
        out += tapered((exx-14*s, y+5*s), (exx, y-12*s), (exx+14*s, y+5*s), 7, 1)
    mx, my = x + f*6*s, y + H*0.24
    # puckered lips (whistling)
    out += f'<ellipse cx="{mx:.1f}" cy="{my:.1f}" rx="{9*s:.1f}" ry="{11*s:.1f}" fill="{DARK}"/>'
    out += f'<ellipse cx="{mx:.1f}" cy="{my:.1f}" rx="{4*s:.1f}" ry="{5*s:.1f}" fill="#5a2232"/>'
    return out

def rail_vest(cx, t, w, h, s):
    col = "#2fae9e"; dark = mix(col, INK, 0.45)
    out = ""
    # red neckerchief with white dots
    nk = [(cx - w*0.30, t - 2*s), (cx + w*0.30, t - 2*s), (cx + w*0.08, t + h*0.22), (cx, t + h*0.26), (cx - w*0.08, t + h*0.22)]
    out += f'<path d="{poly(catmull(nk, 4))}" fill="#d8423a" stroke="{INK}" stroke-width="{2.6*s:.1f}" stroke-linejoin="round"/>'
    for (dx, dy) in ((-0.14, 0.05), (0.0, 0.08), (0.14, 0.05), (-0.05, 0.15), (0.06, 0.14)):
        out += f'<circle cx="{cx+w*dx:.1f}" cy="{t+h*dy:.1f}" r="{2.6*s:.1f}" fill="#ffffff"/>'
    # vest seams with stitching
    for side in (-1, 1):
        out += f'<path d="M {cx+side*w*0.12} {t+h*0.20} Q {cx+side*w*0.18} {t+h*0.60} {cx+side*w*0.10} {t+h*0.98}" stroke="{dark}" stroke-width="{3*s}" fill="none"/>'
        out += f'<path d="M {cx+side*w*0.17} {t+h*0.22} Q {cx+side*w*0.23} {t+h*0.60} {cx+side*w*0.15} {t+h*0.98}" stroke="#e8f2ee" stroke-width="{1.8*s}" stroke-dasharray="{4*s} {3*s}" fill="none" opacity="0.6"/>'
    # chest pocket
    px, py = cx + w*0.20, t + h*0.34
    out += f'<rect x="{px:.1f}" y="{py:.1f}" width="{w*0.22:.1f}" height="{h*0.13:.1f}" rx="{2*s:.1f}" fill="{mix(col, INK, 0.12)}" stroke="{dark}" stroke-width="{2.4*s:.1f}"/>'
    out += f'<path d="M {px} {py+h*0.04} L {px+w*0.22} {py+h*0.04}" stroke="{dark}" stroke-width="{2*s}"/>'
    return out

def hacksaw_prop(hands, s, f):
    hx, hy = hands["near"]
    # frame: handle in the fist, bow frame reaching forward and down, blade along the bottom
    L = 150*s; Hh = 46*s
    x0, y0 = hx, hy
    x1, y1 = hx + f*L, hy + 40*s
    frame = f"M {x0:.1f} {y0:.1f} L {x0+f*10*s:.1f} {y0-Hh:.1f} L {x1:.1f} {y1-Hh:.1f} L {x1:.1f} {y1:.1f}"
    out = f'<path d="{frame}" stroke="{INK}" stroke-width="{11*s:.1f}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'
    out += f'<path d="{frame}" stroke="#e46a2c" stroke-width="{5.5*s:.1f}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'
    # blade with teeth
    out += f'<path d="M {x0:.1f} {y0:.1f} L {x1:.1f} {y1:.1f}" stroke="#c9ccd4" stroke-width="{6*s:.1f}" stroke-linecap="round"/>'
    n = 14
    for i in range(1, n):
        t = i/n; tx, ty = x0 + (x1-x0)*t, y0 + (y1-y0)*t
        out += f'<path d="M {tx:.1f} {ty+2*s:.1f} l {f*4*s:.1f} {5*s:.1f} l {f*4*s:.1f} {-5*s:.1f}" stroke="#8a8f9c" stroke-width="{1.6*s:.1f}" fill="none"/>'
    # wooden handle grip
    out += f'<path d="M {x0-f*4*s:.1f} {y0+12*s:.1f} L {x0+f*4*s:.1f} {y0-22*s:.1f}" stroke="{INK}" stroke-width="{16*s:.1f}" stroke-linecap="round"/>'
    out += f'<path d="M {x0-f*4*s:.1f} {y0+12*s:.1f} L {x0+f*4*s:.1f} {y0-22*s:.1f}" stroke="#8a5a34" stroke-width="{9*s:.1f}" stroke-linecap="round"/>'
    out += f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{13*s:.1f}" fill="{INK}"/>'
    return out

RAIL_WORKER = dict(id="rail", name="Rail_Worker", seed=431, face_dir=1, build="regular", leg_len=1.0,
                   torso="#2fae9e", pants="#5a4630", torso_extra=rail_vest,
                   face=whistle_face,
                   hat=lambda cx, hcy, W, H, s, f, hp: side_hair_front("#8a5a34")(cx, hcy, W, H, s, f, hp) + engineer_cap()(cx, hcy, W, H, s, f, hp),
                   arms={"near": ((0.58, 0.60), (0.62, 0.55)), "far": POSES["down"]},
                   prop=hacksaw_prop)

if __name__ == "__main__":
    OUT = "characters/new_cast"
    fn = f"{OUT}/Rail_Worker.svg"
    open(fn, "w").write(svg_doc(character(RAIL_WORKER, 260, 950), 640, 1000))
    to_png(fn, f"{OUT}/Rail_Worker.png", 1280)
