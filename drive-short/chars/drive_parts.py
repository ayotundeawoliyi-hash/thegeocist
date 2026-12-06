"""Parts for the drive-left cast: the face library (with brows, no teeth), hats, clothes and props,
all in the Ricks-Clips ink style of make_characters.py (this folder's copy)."""
import math, random
import make_characters as M
from make_characters import INK, mix, poly, catmull, wobble, ink_ring, tapered, stroke, skull_cap, ellipse_pts, speckle

DARK = "#2a1a20"
TONGUE = "#e8707a"
WHITE = "#ffffff"

# =====================================================================================
# FACES: x, y = face centre on the eye line; W = head width (200*s); f = facing (+1 right)
# =====================================================================================
def _brows(x, y, s, f, kind, ex):
    out = ""
    by = y - 34*s
    for side in (-1, 1):
        bx = x + side*ex
        near = side == f
        w, arch = 10, 5
        if kind == "relaxed": di, do = 0, 1
        elif kind == "raised": di, do, arch = -9, -5, 6
        elif kind == "high": di, do, arch = -16, -12, 7
        elif kind == "worried": di, do, arch = -10, 5, 2
        elif kind == "angry": di, do, arch, w = 10, -9, -1, 12
        elif kind == "flat": di, do, arch = 3, 3, 1
        elif kind == "skeptic": (di, do, arch) = (-12, -10, 7) if near else (4, 2, 1)
        elif kind == "skeptic_low": (di, do, arch) = (-8, -8, 6) if near else (8, 1, 0)
        else: di, do = 0, 0
        ix, ox = bx - side*15*s, bx + side*17*s
        out += tapered((ix, by + di*s), ((ix+ox)/2, by + (di+do)/2*s - arch*s), (ox, by + do*s), w, s)
    return out

def _eye_dot(x, y, s, rx=8.5, ry=11.5):
    return f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx*s:.1f}" ry="{ry*s:.1f}" fill="{DARK}"/>'

def _eye_wide(x, y, s, r=15, pr=5.5, look=(1.5, 1.0)):
    return (f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r*s:.1f}" fill="{WHITE}" stroke="{INK}" stroke-width="{4.5*s:.1f}"/>'
            f'<circle cx="{x+look[0]*s:.1f}" cy="{y+look[1]*s:.1f}" r="{pr*s:.1f}" fill="{DARK}"/>')

def _eye_happy(x, y, s):
    return tapered((x-13*s, y+5*s), (x, y-12*s), (x+13*s, y+5*s), 7, s)

def _eye_shut(x, y, s, side):
    return stroke(f"M {x-side*11*s:.1f} {y-9*s:.1f} L {x+side*7*s:.1f} {y:.1f} L {x-side*11*s:.1f} {y+9*s:.1f}", s, 5.5)

def _eye_squint(x, y, s):
    return (stroke(f"M {x-15*s:.1f} {y-5*s:.1f} L {x+15*s:.1f} {y-6*s:.1f}", s, 5.5)
            + f'<ellipse cx="{x:.1f}" cy="{y+1.5*s:.1f}" rx="{7*s:.1f}" ry="{5.5*s:.1f}" fill="{DARK}"/>')

def _eye_angry(x, y, s, side):
    """dot eye with the top cut by a slanted lid (inner corner low)"""
    cid = f"ae{int(x*10)}{int(y*10)}"
    lid = [(x - 16*s, y - (2 if side > 0 else 10)*s), (x + 16*s, y - (10 if side > 0 else 2)*s), (x + 16*s, y + 20*s), (x - 16*s, y + 20*s)]
    return (f'<clipPath id="{cid}"><path d="{poly(lid)}"/></clipPath><g clip-path="url(#{cid})">{_eye_dot(x, y, s, 9.5, 12)}</g>'
            + stroke(f"M {lid[0][0]:.1f} {lid[0][1]:.1f} L {lid[1][0]:.1f} {lid[1][1]:.1f}", s, 5))

def _mouth_open(x, y, s, w, h, top_curve=-4, tongue=True):
    """open mouth, no teeth: flat-ish top, round bottom, dark inside + tongue"""
    d = (f"M {x-w*s:.1f} {y:.1f} Q {x:.1f} {y+top_curve*s:.1f} {x+w*s:.1f} {y:.1f} "
         f"Q {x+w*0.9*s:.1f} {y+h*s:.1f} {x:.1f} {y+h*s:.1f} Q {x-w*0.9*s:.1f} {y+h*s:.1f} {x-w*s:.1f} {y:.1f} Z")
    cid = f"mo{int(x*10)}{int(y*10)}{int(w)}"
    out = f'<path d="{d}" fill="{DARK}"/>'
    if tongue:
        out += (f'<clipPath id="{cid}"><path d="{d}"/></clipPath><g clip-path="url(#{cid})">'
                f'<ellipse cx="{x+3*s:.1f}" cy="{y+h*s:.1f}" rx="{w*0.62*s:.1f}" ry="{h*0.42*s:.1f}" fill="{TONGUE}"/></g>')
    out += f'<path d="{d}" fill="none" stroke="{DARK}" stroke-width="{4*s:.1f}" stroke-linejoin="round"/>'
    return out

def _oval_mouth(x, y, s, rx, ry, tongue=True):
    cid = f"om{int(x*10)}{int(y*10)}{int(rx)}"
    out = f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx*s:.1f}" ry="{ry*s:.1f}" fill="{DARK}"/>'
    if tongue:
        out += (f'<clipPath id="{cid}"><ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx*s:.1f}" ry="{ry*s:.1f}"/></clipPath>'
                f'<g clip-path="url(#{cid})"><ellipse cx="{x+2*s:.1f}" cy="{y+ry*0.85*s:.1f}" rx="{rx*0.7*s:.1f}" ry="{ry*0.45*s:.1f}" fill="{TONGUE}"/></g>')
    return out

def sweat(x, y, s):
    d = (f"M {x:.1f} {y-16*s:.1f} Q {x+3*s:.1f} {y-6*s:.1f} {x+9*s:.1f} {y+2*s:.1f} "
         f"A {9.5*s:.1f} {9.5*s:.1f} 0 1 1 {x-9*s:.1f} {y+2*s:.1f} Q {x-3*s:.1f} {y-6*s:.1f} {x:.1f} {y-16*s:.1f} Z")
    return (f'<path d="{d}" fill="#9fd4ff" stroke="{INK}" stroke-width="{3.8*s:.1f}" stroke-linejoin="round"/>'
            f'<ellipse cx="{x-3*s:.1f}" cy="{y+4*s:.1f}" rx="{2.6*s:.1f}" ry="{4*s:.1f}" fill="#e6f5ff"/>')

FACE_NAMES = ["content", "oh", "nervous", "suspicious", "stunned", "smirk", "yell", "angry", "grin", "wow", "big_laugh", "unimpressed"]

def _eye_closed(x, y, s, rx=8.5, ry=11.5):
    """a blink: the eye squeezed to a short soft line (Ricks-Clips blink frame)"""
    return stroke(f"M {x-rx*1.25*s:.1f} {y+1*s:.1f} Q {x:.1f} {y+4*s:.1f} {x+rx*1.25*s:.1f} {y+1*s:.1f}", s, 5.5, DARK)

def face(kind, extra=None):
    """A named reaction face, drawn on the head (no teeth, no lashes, no blush).
    A "_b" suffix (content_b, grin_b, oh_b, smirk_b) is the same face mid-blink."""
    blink = kind.endswith("_b"); kind = kind[:-2] if blink else kind
    eye = _eye_closed if blink else _eye_dot
    def draw(x, y, W, H, s, f):
        ex = W*0.13
        my = y + H*0.235
        out = ""
        if kind == "content":
            out += _brows(x, y, s, f, "relaxed", ex)
            out += eye(x-ex, y, s) + eye(x+ex, y, s)
            out += tapered((x-19*s, my-3*s), (x+f*1*s, my+11*s), (x+19*s, my-4*s), 7.5, s)
        elif kind == "oh":
            out += _brows(x, y, s, f, "raised", ex)
            out += eye(x-ex, y, s) + eye(x+ex, y, s)
            out += _oval_mouth(x+f*2*s, my+6*s, s, 12, 14)
        elif kind == "nervous":
            out += _brows(x, y, s, f, "worried", ex)
            out += _eye_dot(x-ex, y+1*s, s, 7.5, 10) + _eye_dot(x+ex, y+1*s, s, 7.5, 10)
            pts = [(x - 22*s + i*44*s/12, my + 4*s + 3.5*s*math.sin(i*math.pi/2)) for i in range(13)]
            out += stroke(M.poly(pts)[:-2] if False else "M " + " L ".join(f"{px:.1f} {py:.1f}" for px, py in pts), s, 5.5, DARK)
            out += sweat(x - f*W*0.40, y - 8*s, s)
        elif kind == "suspicious":
            out += _brows(x, y, s, f, "skeptic_low", ex)
            out += _eye_squint(x-ex, y+2*s, s) + _eye_squint(x+ex, y+2*s, s)
            out += tapered((x-12*s, my+4*s), (x+f*2*s, my+3*s), (x+14*s, my+1*s), 6, s)
        elif kind == "stunned":
            out += _brows(x, y, s, f, "high", ex)
            out += _eye_wide(x-ex*1.08, y, s, 15, 4.2, (0, 0)) + _eye_wide(x+ex*1.08, y, s, 15, 4.2, (0, 0))
            out += stroke(f"M {x-12*s:.1f} {my+6*s:.1f} L {x+13*s:.1f} {my+5*s:.1f}", s, 5.5, DARK)
        elif kind == "smirk":
            out += _brows(x, y, s, f, "skeptic", ex)
            out += (eye(x-ex, y+6*s, s) + eye(x+ex, y+6*s, s)) if blink else (M.lidded_eye(x-ex, y+6*s, s, -1) + M.lidded_eye(x+ex, y+6*s, s, 1))
            out += tapered((x-f*14*s, my+5*s), (x+f*3*s, my+9*s), (x+f*19*s, my-2*s), 7, s)
        elif kind == "yell":
            out += _brows(x, y-4*s, s, f, "angry", ex)
            out += _eye_shut(x-ex, y-2*s, s, -1) + _eye_shut(x+ex, y-2*s, s, 1)
            out += _mouth_open(x+f*2*s, my-6*s, s, 27, 38, -3)
        elif kind == "angry":
            out += _brows(x, y, s, f, "angry", ex)
            out += _eye_angry(x-ex, y+2*s, s, -1) + _eye_angry(x+ex, y+2*s, s, 1)
            out += _mouth_open(x+f*2*s, my-2*s, s, 21, 26, 4)
        elif kind == "grin":
            out += _brows(x, y, s, f, "raised", ex)
            out += eye(x-ex, y, s) + eye(x+ex, y, s)
            out += tapered((x-31*s, my-9*s), (x+f*1*s, my+19*s), (x+31*s, my-10*s), 8.5, s)
            for side in (-1, 1):
                out += stroke(f"M {x+side*29*s:.1f} {my-15*s:.1f} q {side*6*s:.1f} {4*s:.1f} {side*4*s:.1f} {11*s:.1f}", s, 3.5)
        elif kind == "wow":
            out += _brows(x, y, s, f, "high", ex)
            out += _eye_wide(x-ex*1.08, y, s, 15.5, 6.5, (f*1.5, 0.5)) + _eye_wide(x+ex*1.08, y, s, 15.5, 6.5, (f*1.5, 0.5))
            out += _oval_mouth(x+f*2*s, my+8*s, s, 11, 17)
        elif kind == "big_laugh":
            out += _brows(x, y, s, f, "raised", ex)
            out += _eye_happy(x-ex, y, s) + _eye_happy(x+ex, y, s)
            out += _mouth_open(x+f*2*s, my-8*s, s, 32, 34, -2)
        elif kind == "unimpressed":
            out += _brows(x, y, s, f, "flat", ex)
            out += M.lidded_eye(x-ex, y+8*s, s, -1) + M.lidded_eye(x+ex, y+8*s, s, 1)
            out += stroke(f"M {x-10*s:.1f} {my+6*s:.1f} L {x+12*s:.1f} {my+3*s:.1f}", s, 5.5, DARK)
        if extra: out += extra(x, y, W, H, s, f)
        return out
    return draw

def moustache(col="#2a2024", big=1.0):
    def draw(x, y, W, H, s, f):
        my = y + H*0.17; out = ""
        for side in (-1, 1):
            out += tapered((x + f*2*s, my), (x + f*2*s + side*14*s*big, my + 2*s), (x + f*2*s + side*28*s*big, my + 9*s), 9*big, s).replace(INK, col)
        return out
    return draw

def glasses(x, y, W, H, s, f):
    ex = W*0.13; out = ""
    for side in (-1, 1):
        out += f'<rect x="{x+side*ex-19*s:.1f}" y="{y-14*s:.1f}" width="{38*s:.1f}" height="{30*s:.1f}" rx="{9*s:.1f}" fill="#ffffff" fill-opacity="0.12" stroke="{INK}" stroke-width="{4.5*s:.1f}"/>'
    out += stroke(f"M {x-ex+19*s:.1f} {y-2*s:.1f} Q {x:.1f} {y-7*s:.1f} {x+ex-19*s:.1f} {y-2*s:.1f}", s, 4)
    return out

def stubble(x, y, W, H, s, f):
    rnd = random.Random(int(x) + 5); out = ""
    for _ in range(46):
        a = rnd.uniform(0.12, 0.88)*math.pi; r = rnd.uniform(0.27, 0.43)
        out += f'<circle cx="{x - f*W*0.06 + math.cos(a)*W*r:.1f}" cy="{y + H*0.12 + math.sin(a)*H*0.30:.1f}" r="{1.7*s:.1f}" fill="#7a6a75" opacity="0.5"/>'
    return out

def combine(*fns):
    def draw(*a):
        return "".join(fn(*a) for fn in fns if fn)
    return draw

# =====================================================================================
# HATS & HAIR (signature: cx, hcy, W, H, s, f, hp)
# =====================================================================================
def brim_hat(col, band, crown="pinch", curl=0.42, rx_k=0.84, ry_k=0.17, lift=0.45, ch=0.46, weave=False, cord=None):
    """Wide-brim hat seen slightly from above: cowboy (pinched crown, curled brim), bush hat, leather hat."""
    D, L = mix(col, INK, 0.30), mix(col, "#fff2d8", 0.25)
    def draw(cx, hcy, W, H, s, f, hp):
        tilt = -4*f
        bcx, bcy = cx + f*W*0.02, hcy - H*lift
        rx, ry = W*rx_k, W*ry_k
        out = ""
        under = ellipse_pts(bcx, bcy + 7*s, rx, ry, tilt, curl=curl)
        out += f'<path d="{poly(under)}" fill="{D}"/>' + ink_ring(under, 8*s, 0.4)
        brim = ellipse_pts(bcx, bcy, rx, ry, tilt, curl=curl)
        cid = f"br{int(cx)}{int(hcy)}{int(rx)}"
        out += f'<path d="{poly(brim)}" fill="{col}"/>'
        out += f'<clipPath id="{cid}"><path d="{poly(brim)}"/></clipPath><g clip-path="url(#{cid})">'
        out += f'<ellipse cx="{bcx+rx*0.35:.1f}" cy="{bcy+ry*0.5:.1f}" rx="{rx*0.75:.1f}" ry="{ry*0.9:.1f}" fill="{D}" opacity="0.45"/>'
        if weave:
            for i in range(36):
                a = 2*math.pi*i/36
                out += f'<path d="M {bcx+math.cos(a)*rx*0.45:.1f} {bcy+math.sin(a)*ry*0.45:.1f} L {bcx+math.cos(a)*rx*1.05:.1f} {bcy+math.sin(a)*ry*1.05:.1f}" stroke="{D}" stroke-width="{1.8*s:.1f}" opacity="0.5"/>'
        out += '</g>' + ink_ring(brim, 8*s, 0.4)
        # light along the back rim of the brim
        for start, step, n in ((math.pi + 0.14, 0.06, 12), (2*math.pi - 0.14, -0.06, 10)):
            hl = [(bcx + math.cos(start+i*step)*rx*0.88, bcy + math.sin(start+i*step)*ry*0.72 - curl*ry*abs(math.cos(start+i*step))**4) for i in range(n)]
            out += stroke("M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in hl), s, 3.2, L)
        cw = W*0.44; base_y = bcy + ry*0.10; top = bcy - H*ch
        if crown == "pinch":
            pts = [(cx-cw, base_y), (cx-cw*1.02, bcy-H*0.22), (cx-cw*0.80, top+H*0.06), (cx-cw*0.32, top-4*s),
                   (cx, top+H*0.07), (cx+cw*0.36, top-4*s), (cx+cw*0.84, top+H*0.06), (cx+cw*1.03, bcy-H*0.22),
                   (cx+cw, base_y), (cx, base_y + ry*0.42)]
        else:   # rounded / flat-topped crown
            pts = [(cx-cw, base_y), (cx-cw*1.0, bcy-H*0.20), (cx-cw*0.86, top+H*0.05), (cx-cw*0.4, top),
                   (cx+cw*0.4, top), (cx+cw*0.86, top+H*0.05), (cx+cw*1.0, bcy-H*0.20),
                   (cx+cw, base_y), (cx, base_y + ry*0.42)]
        crownp = catmull([(x + f*W*0.03, y) for x, y in pts], 10)
        cc = f"cr{int(cx)}{int(hcy)}{int(cw)}"
        out += f'<path d="{poly(crownp)}" fill="{col}"/>'
        out += f'<clipPath id="{cc}"><path d="{poly(crownp)}"/></clipPath><g clip-path="url(#{cc})">'
        out += f'<ellipse cx="{cx+cw*0.85:.1f}" cy="{bcy-H*0.25:.1f}" rx="{cw*0.50:.1f}" ry="{H*0.42:.1f}" fill="{D}" opacity="0.5"/>'
        if weave:
            for i in range(6):
                y = top + H*0.10 + i*H*0.065
                out += f'<path d="M {cx-cw*1.2:.1f} {y:.1f} Q {cx:.1f} {y+7*s:.1f} {cx+cw*1.2:.1f} {y:.1f}" stroke="{D}" stroke-width="{2*s:.1f}" fill="none" opacity="0.8"/>'
        out += (f'<path d="M {cx-cw*1.1:.1f} {base_y-17*s:.1f} Q {cx:.1f} {base_y+ry*0.42-11*s:.1f} {cx+cw*1.1:.1f} {base_y-17*s:.1f} '
                f'L {cx+cw*1.1:.1f} {base_y+2*s:.1f} Q {cx:.1f} {base_y+ry*0.42+6*s:.1f} {cx-cw*1.1:.1f} {base_y+2*s:.1f} Z" fill="{band}"/>')
        if cord:
            out += f'<path d="M {cx-cw*1.1:.1f} {base_y-9*s:.1f} Q {cx:.1f} {base_y+ry*0.42-3*s:.1f} {cx+cw*1.1:.1f} {base_y-9*s:.1f}" stroke="{cord}" stroke-width="{3*s:.1f}" fill="none" stroke-dasharray="{6*s:.1f} {4*s:.1f}"/>'
        out += '</g>'
        if crown == "pinch":
            out += tapered((cx+f*W*0.03-cw*0.05, top+H*0.08), (cx+f*W*0.03+cw*0.04, top+H*0.18), (cx+f*W*0.03, top+H*0.29), 5.5, s)
        out += stroke(f"M {cx-cw*0.7:.1f} {top+H*0.12:.1f} Q {cx-cw*0.45:.1f} {top+H*0.04:.1f} {cx-cw*0.2:.1f} {top+H*0.06:.1f}", s, 3, L)
        out += ink_ring(crownp, 8.5*s, 0.5)
        return out
    return draw

def cap(col, bill=None, mesh=None, logo=None):
    """Baseball / trucker cap: dome over the skull, seam, button, bill on the facing side."""
    bill = bill or mix(col, INK, 0.22)
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.22
        dome = skull_cap(hp, cx, hcy, H, base, 8*s, 1.07)
        cid = f"cp{int(cx)}{int(hcy)}"
        out = f'<path d="{poly(dome)}" fill="{col}"/>'
        out += f'<clipPath id="{cid}"><path d="{poly(dome)}"/></clipPath><g clip-path="url(#{cid})">'
        if mesh:   # trucker mesh on the back half
            mx0 = cx - f*W*0.05
            pts = [(mx0, hcy - H*0.7), (cx - f*W*0.7, hcy - H*0.7), (cx - f*W*0.7, base + 10*s), (mx0 - f*W*0.06, base + 10*s)]
            out += f'<path d="{poly(pts)}" fill="{mesh}"/>'
            for i in range(14):
                for j in range(7):
                    px = cx - f*W*(0.10 + i*0.045); py = hcy - H*0.55 + j*H*0.055
                    out += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{1.8*s:.1f}" fill="{mix(mesh, INK, 0.35)}"/>'
        out += f'<ellipse cx="{cx+W*0.3:.1f}" cy="{base:.1f}" rx="{W*0.45:.1f}" ry="{H*0.2:.1f}" fill="#1b1030" opacity="0.18"/>'
        out += f'<path d="M {cx-f*W*0.05:.1f} {hcy-H*0.52:.1f} Q {cx+f*W*0.10:.1f} {hcy-H*0.40:.1f} {cx+f*W*0.06:.1f} {base+6*s:.1f}" stroke="{mix(col, INK, 0.3)}" stroke-width="{4*s:.1f}" fill="none"/>'
        if logo: out += logo(cx + f*W*0.22, base - H*0.13, s, f)
        out += '</g>' + ink_ring(dome, 8.5*s, 0.5)
        out += f'<circle cx="{cx-f*W*0.04:.1f}" cy="{hcy-H*0.53:.1f}" r="{6*s:.1f}" fill="{col}" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
        bpts = [(cx+f*W*0.02, base+4*s), (cx+f*W*0.40, base-2*s), (cx+f*W*0.72, base+6*s),
                (cx+f*W*0.76, base+15*s), (cx+f*W*0.40, base+21*s), (cx+f*W*0.04, base+14*s)]
        bpts = catmull(bpts if f > 0 else bpts[::-1], 8)
        out += f'<path d="{poly(bpts)}" fill="{bill}"/>' + ink_ring(bpts, 7*s, 0.4)
        return out
    return draw

def bowler(col="#1e1b22"):
    def draw(cx, hcy, W, H, s, f, hp):
        L = mix(col, "#8a86a0", 0.35)
        base = hcy - H*0.26
        dcx = cx + f*W*0.02
        dome = [(dcx + math.cos(a)*W*0.40, base - H*0.02 + math.sin(a)*H*0.50) for a in [math.pi + i*math.pi/30 for i in range(31)]]
        dome += [(dcx + W*0.40, base + 4*s), (dcx - W*0.40, base + 4*s)]
        out = ""
        brim = ellipse_pts(dcx, base + 6*s, W*0.56, H*0.085, -3*f, curl=0.9)
        out += f'<path d="{poly(brim)}" fill="{mix(col, INK, 0.2)}"/>' + ink_ring(brim, 7*s, 0.4)
        cid = f"bw{int(cx)}{int(hcy)}"
        out += f'<path d="{poly(dome)}" fill="{col}"/><clipPath id="{cid}"><path d="{poly(dome)}"/></clipPath><g clip-path="url(#{cid})">'
        out += f'<rect x="{dcx-W*0.5:.1f}" y="{base-H*0.08:.1f}" width="{W:.1f}" height="{H*0.10:.1f}" fill="#3a3340"/>'
        out += f'<ellipse cx="{dcx-W*0.16:.1f}" cy="{base-H*0.34:.1f}" rx="{W*0.12:.1f}" ry="{H*0.08:.1f}" fill="{L}" opacity="0.8"/></g>'
        out += ink_ring(dome, 8*s, 0.5)
        return out
    return draw

def hard_hat(col="#f6f5f0"):
    def draw(cx, hcy, W, H, s, f, hp):
        D = mix(col, "#8a84a0", 0.32)
        base = hcy - H*0.20
        dcx = cx + f*W*0.03
        dome = [(dcx + math.cos(a)*W*0.53, base + math.sin(a)*H*0.40) for a in [math.pi + i*math.pi/32 for i in range(33)]]
        dome += [(dcx + W*0.53, base + 3*s), (dcx - W*0.53, base + 3*s)]
        out = ""
        cid = f"hh{int(cx)}{int(hcy)}"
        out += f'<path d="{poly(dome)}" fill="{col}"/><clipPath id="{cid}"><path d="{poly(dome)}"/></clipPath><g clip-path="url(#{cid})">'
        out += f'<ellipse cx="{dcx+W*0.32:.1f}" cy="{base:.1f}" rx="{W*0.42:.1f}" ry="{H*0.32:.1f}" fill="{D}" opacity="0.55"/>'
        out += f'<path d="M {dcx-W*0.09:.1f} {base:.1f} L {dcx-W*0.07:.1f} {base-H*0.40:.1f} L {dcx+W*0.07:.1f} {base-H*0.40:.1f} L {dcx+W*0.09:.1f} {base:.1f} Z" fill="{mix(col, "#ffffff", 0.4)}" stroke="{D}" stroke-width="{2.5*s:.1f}"/>'
        out += f'<rect x="{dcx+f*W*0.18 - 11*s:.1f}" y="{base-H*0.2:.1f}" width="{22*s:.1f}" height="{14*s:.1f}" rx="{3*s:.1f}" fill="#ff7a1a" stroke="{INK}" stroke-width="{2*s:.1f}"/></g>'
        out += ink_ring(dome, 8*s, 0.5)
        # full brim, longer at the front (facing side)
        bpts = [(dcx - f*W*0.62, base - 2*s), (dcx, base - 6*s), (dcx + f*W*0.80, base - 1*s), (dcx + f*W*0.84, base + 10*s),
                (dcx + f*W*0.2, base + 13*s), (dcx - f*W*0.62, base + 9*s)]
        bpts = catmull(bpts if f > 0 else bpts[::-1], 8)
        out += f'<path d="{poly(bpts)}" fill="{mix(col, "#8a84a0", 0.15)}"/>' + ink_ring(bpts, 6.5*s, 0.4)
        return out
    return draw

def bicorne(col="#17151d", trim="#e3b23c"):
    """Black two-point hat worn sideways, with a gold cockade."""
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.30
        pts = [(cx - W*0.78, base - H*0.02), (cx - W*0.50, base - H*0.28), (cx - W*0.18, base - H*0.52), (cx + f*W*0.04, base - H*0.58),
               (cx + W*0.20, base - H*0.52), (cx + W*0.52, base - H*0.28), (cx + W*0.80, base - H*0.04),
               (cx + W*0.46, base + H*0.06), (cx, base + H*0.10), (cx - W*0.46, base + H*0.06)]
        hat = catmull(pts, 10)
        cid = f"bc{int(cx)}{int(hcy)}"
        out = f'<path d="{poly(hat)}" fill="{col}"/><clipPath id="{cid}"><path d="{poly(hat)}"/></clipPath><g clip-path="url(#{cid})">'
        out += f'<path d="M {cx-W*0.9:.1f} {base:.1f} Q {cx:.1f} {base+H*0.16:.1f} {cx+W*0.9:.1f} {base:.1f}" stroke="{trim}" stroke-width="{7*s:.1f}" fill="none"/>'
        out += f'<ellipse cx="{cx-W*0.18:.1f}" cy="{base-H*0.30:.1f}" rx="{W*0.2:.1f}" ry="{H*0.08:.1f}" fill="#4a4558" opacity="0.6"/></g>'
        out += ink_ring(hat, 8*s, 0.5)
        kx, ky = cx + f*W*0.18, base - H*0.16      # cockade
        out += f'<circle cx="{kx:.1f}" cy="{ky:.1f}" r="{15*s:.1f}" fill="#2f4fb0" stroke="{INK}" stroke-width="{3.5*s:.1f}"/>'
        out += f'<circle cx="{kx:.1f}" cy="{ky:.1f}" r="{9*s:.1f}" fill="#f4f1ea"/><circle cx="{kx:.1f}" cy="{ky:.1f}" r="{4.5*s:.1f}" fill="#c4262e"/>'
        out += stroke(f"M {kx:.1f} {ky-14*s:.1f} L {kx+f*2*s:.1f} {base-H*0.50:.1f}", s, 4, trim)
        return out
    return draw

def helmet(col="#b8bfca", mail="#8d93a0"):
    """Rounded steel helmet with a nose guard; chainmail hood behind the face."""
    def draw(cx, hcy, W, H, s, f, hp):
        D = mix(col, INK, 0.35); L = mix(col, "#ffffff", 0.45)
        base = hcy - H*0.17
        top = [(cx + f*W*0.02 + math.cos(a)*W*0.535, base + math.sin(a)*H*0.43) for a in [math.pi + i*math.pi/32 for i in range(33)]]
        dome = catmull(top[::4] + [(cx + W*0.52, base + 8*s), (cx, base + 13*s), (cx - W*0.52, base + 8*s)], 6)
        cid = f"hm{int(cx)}{int(hcy)}"
        out = f'<path d="{poly(dome)}" fill="{col}"/><clipPath id="{cid}"><path d="{poly(dome)}"/></clipPath><g clip-path="url(#{cid})">'
        out += f'<ellipse cx="{cx+W*0.30:.1f}" cy="{base:.1f}" rx="{W*0.4:.1f}" ry="{H*0.35:.1f}" fill="{D}" opacity="0.55"/>'
        out += f'<ellipse cx="{cx-W*0.18:.1f}" cy="{base-H*0.26:.1f}" rx="{W*0.10:.1f}" ry="{H*0.12:.1f}" fill="{L}" opacity="0.9"/>'
        out += f'<path d="M {cx-W*0.6:.1f} {base:.1f} Q {cx:.1f} {base+12*s:.1f} {cx+W*0.6:.1f} {base:.1f}" stroke="{D}" stroke-width="{10*s:.1f}" fill="none"/>'
        for k in range(-4, 5):
            out += f'<circle cx="{cx + k*W*0.11:.1f}" cy="{base + 2*s + 4*s*(1-(k/5)**2):.1f}" r="{2.6*s:.1f}" fill="{L}"/>'
        out += f'<path d="M {cx+f*W*0.02:.1f} {base-H*0.42:.1f} L {cx+f*W*0.02:.1f} {base+6*s:.1f}" stroke="{D}" stroke-width="{5*s:.1f}"/></g>'
        out += ink_ring(dome, 8*s, 0.5)
        # nose guard down between the eyes
        nx = cx + f*W*0.10
        ng = [(nx - 6*s, base + 6*s), (nx + 6*s, base + 6*s), (nx + 5*s, base + H*0.27), (nx, base + H*0.30), (nx - 5*s, base + H*0.27)]
        out += f'<path d="{poly(ng)}" fill="{col}" stroke="{INK}" stroke-width="{4*s:.1f}" stroke-linejoin="round"/>'
        return out
    return draw

def mail_hood(mail="#8d93a0"):
    """chainmail coif behind the head (drawn behind)"""
    def draw(cx, hcy, W, H, s, f):
        pts = [(cx + math.cos(a)*W*0.62, hcy + H*0.08 + math.sin(a)*H*0.60) for a in [i*2*math.pi/40 for i in range(40)]]
        pts = [(x, min(y, hcy + H*0.62)) for x, y in pts]
        cid = f"mh{int(cx)}{int(hcy)}"
        out = f'<path d="{poly(pts)}" fill="{mail}"/><clipPath id="{cid}"><path d="{poly(pts)}"/></clipPath><g clip-path="url(#{cid})">'
        for j in range(16):
            for i in range(18):
                px = cx - W*0.7 + i*W*0.08 + (j % 2)*W*0.04; py = hcy - H*0.6 + j*H*0.085
                out += f'<path d="M {px-4*s:.1f} {py:.1f} q {4*s:.1f} {5*s:.1f} {8*s:.1f} 0" stroke="{mix(mail, INK, 0.45)}" stroke-width="{1.8*s:.1f}" fill="none"/>'
        out += '</g>' + ink_ring(pts, 7*s, 0.4)
        return out
    return draw

def hair(style, col, seed):
    return M.make_hair(style, col, seed)

def side_part(col):
    """neat dark hair with a side parting"""
    dark = mix(col, INK, 0.45); hi = mix(col, "#ffffff", 0.25)
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.20
        cap_ = skull_cap(hp, cx, hcy, H, base, 0, 1.05)
        top = [p for p in cap_ if p[1] < base - 1]
        arc = sorted(top, key=lambda p: math.atan2(p[1]-hcy, p[0]-cx))
        part_x = cx - f*W*0.16
        edge = []
        for i in range(9):
            t = i/8; x = cx + W*0.52 - W*1.04*t
            sweep = (x - part_x)*f
            y = base + (H*0.10 if sweep > 0 else -H*0.02) * (1 - abs(t - 0.5)) + (abs(t-0.5)*H*0.16)
            edge.append((x, y))
        shape = arc + edge
        cid = f"sp{int(cx)}{int(hcy)}"
        out = f'<path d="{poly(shape)}" fill="{col}"/><clipPath id="{cid}"><path d="{poly(shape)}"/></clipPath><g clip-path="url(#{cid})">'
        for k in range(7):
            yy = hcy - H*0.50 + k*H*0.05
            out += stroke(f"M {part_x:.1f} {yy:.1f} Q {part_x + f*W*0.3:.1f} {yy - 6*s:.1f} {cx + f*W*0.6:.1f} {yy + H*0.12:.1f}", s, 2, dark)
        out += stroke(f"M {part_x - f*W*0.25:.1f} {hcy-H*0.40:.1f} Q {part_x:.1f} {hcy-H*0.47:.1f} {part_x + f*W*0.25:.1f} {hcy-H*0.44:.1f}", s, 4, hi)
        out += '</g>' + ink_ring(shape, 7*s, 0.4)
        out += stroke(f"M {part_x:.1f} {hcy-H*0.52:.1f} L {part_x + f*3*s:.1f} {hcy-H*0.36:.1f}", s, 3, dark)
        return out
    return draw

# =====================================================================================
# CLOTHES (torso_extra: cx, t, w, h, s -> drawn clipped to the torso bean)
# =====================================================================================
def trousers_top(col, belt="#3a2418", buckle=None, y0=0.84):
    """the waistband of the trousers + belt across the bottom of the bean"""
    def draw(cx, t, w, h, s):
        y = t + h*y0
        out = f'<path d="M {cx-w:.1f} {y:.1f} Q {cx:.1f} {y+h*0.05:.1f} {cx+w:.1f} {y:.1f} L {cx+w:.1f} {t+h*1.2:.1f} L {cx-w:.1f} {t+h*1.2:.1f} Z" fill="{col}"/>'
        if belt:
            out += f'<path d="M {cx-w:.1f} {y-5*s:.1f} Q {cx:.1f} {y+h*0.05-5*s:.1f} {cx+w:.1f} {y-5*s:.1f}" stroke="{INK}" stroke-width="{17*s:.1f}" fill="none"/>'
            out += f'<path d="M {cx-w:.1f} {y-5*s:.1f} Q {cx:.1f} {y+h*0.05-5*s:.1f} {cx+w:.1f} {y-5*s:.1f}" stroke="{belt}" stroke-width="{11*s:.1f}" fill="none"/>'
            for k in (-0.34, 0.30):
                out += f'<rect x="{cx+k*w-3*s:.1f}" y="{y-10*s:.1f}" width="{6*s:.1f}" height="{14*s:.1f}" fill="{mix(belt, INK, 0.4)}"/>'
        if buckle:
            out += buckle(cx, y - 3*s, s)
        return out
    return draw

def big_buckle(cx, y, s):
    return (f'<ellipse cx="{cx:.1f}" cy="{y:.1f}" rx="{22*s:.1f}" ry="{15*s:.1f}" fill="#e2b84a" stroke="{INK}" stroke-width="{3.5*s:.1f}"/>'
            f'<ellipse cx="{cx:.1f}" cy="{y:.1f}" rx="{14*s:.1f}" ry="{8.5*s:.1f}" fill="#c9cfd8" stroke="#9a7a2a" stroke-width="{2.4*s:.1f}"/>'
            f'<path d="M {cx-7*s:.1f} {y:.1f} L {cx:.1f} {y-5*s:.1f} L {cx+7*s:.1f} {y:.1f} L {cx:.1f} {y+5*s:.1f} Z" fill="#e2b84a"/>'
            f'<ellipse cx="{cx-9*s:.1f}" cy="{y-7*s:.1f}" rx="{5*s:.1f}" ry="{2.6*s:.1f}" fill="#fff3c4" opacity="0.9"/>')

def plain_buckle(cx, y, s):
    return f'<rect x="{cx-10*s:.1f}" y="{y-9*s:.1f}" width="{20*s:.1f}" height="{16*s:.1f}" rx="{3*s:.1f}" fill="#c9cfd8" stroke="{INK}" stroke-width="{3*s:.1f}"/>'

def collar(col, cx, t, w, h, s, spread=0.20, depth=0.13):
    out = ""
    for sd in (-1, 1):
        out += (f'<path d="M {cx + sd*w*0.02:.1f} {t - 3:.1f} L {cx + sd*w*spread:.1f} {t - 3:.1f} L {cx + sd*w*0.06:.1f} {t + h*depth:.1f} Z" '
                f'fill="{col}" stroke="{INK}" stroke-width="{2.6*s:.1f}" stroke-linejoin="round"/>')
    return out

def western_shirt(col="#8cc3ea", snap="#f6f3ee", pants="#3d5f96"):
    D = mix(col, "#1b3a6a", 0.35)
    tb = trousers_top(pants, "#5a3420", big_buckle)
    def draw(cx, t, w, h, s):
        out = ""
        # pointed western yoke across the chest
        for sd in (-1, 1):
            out += (f'<path d="M {cx + sd*w*0.75:.1f} {t + h*0.10:.1f} L {cx + sd*w*0.30:.1f} {t + h*0.16:.1f} L {cx + sd*w*0.10:.1f} {t + h*0.27:.1f} '
                    f'L {cx + sd*w*0.06:.1f} {t + h*0.12:.1f}" stroke="{D}" stroke-width="{3*s:.1f}" fill="none" stroke-linejoin="round"/>')
            # pocket with a pointed flap + pearl snap
            px = cx + sd*w*0.28; py = t + h*0.30
            out += f'<rect x="{px - w*0.12:.1f}" y="{py:.1f}" width="{w*0.24:.1f}" height="{h*0.16:.1f}" rx="{3*s:.1f}" fill="none" stroke="{D}" stroke-width="{2.6*s:.1f}"/>'
            out += f'<path d="M {px - w*0.13:.1f} {py:.1f} L {px:.1f} {py + h*0.07:.1f} L {px + w*0.13:.1f} {py:.1f} Z" fill="{mix(col, "#1b3a6a", 0.12)}" stroke="{D}" stroke-width="{2.6*s:.1f}" stroke-linejoin="round"/>'
            out += f'<circle cx="{px:.1f}" cy="{py + h*0.045:.1f}" r="{4.2*s:.1f}" fill="{snap}" stroke="{INK}" stroke-width="{1.8*s:.1f}"/>'
        # placket + pearl snaps
        out += f'<path d="M {cx + 2*s:.1f} {t + h*0.10:.1f} L {cx + 2*s:.1f} {t + h*0.86:.1f}" stroke="{D}" stroke-width="{2.6*s:.1f}"/>'
        for i in range(4):
            out += f'<circle cx="{cx + 8*s:.1f}" cy="{t + h*(0.30 + 0.15*i):.1f}" r="{4.6*s:.1f}" fill="{snap}" stroke="{INK}" stroke-width="{1.8*s:.1f}"/>'
        out += collar(mix(col, "#ffffff", 0.15), cx, t, w, h, s, 0.24, 0.12)
        # bolo tie: two cords + a turquoise slide with silver rim
        for sd in (-1, 1):
            out += f'<path d="M {cx + sd*7*s:.1f} {t + h*0.02:.1f} Q {cx + sd*5*s:.1f} {t + h*0.2:.1f} {cx + sd*6*s:.1f} {t + h*0.40:.1f}" stroke="{INK}" stroke-width="{3.4*s:.1f}" fill="none"/>'
            out += f'<path d="M {cx + sd*6*s:.1f} {t + h*0.40:.1f} l {sd*2*s:.1f} {12*s:.1f}" stroke="#c9cfd8" stroke-width="{5*s:.1f}" stroke-linecap="round"/>'
        out += f'<ellipse cx="{cx:.1f}" cy="{t + h*0.13:.1f}" rx="{11*s:.1f}" ry="{13*s:.1f}" fill="#c9cfd8" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
        out += f'<ellipse cx="{cx:.1f}" cy="{t + h*0.13:.1f}" rx="{6.5*s:.1f}" ry="{8*s:.1f}" fill="#2bb3a6"/>'
        out += tb(cx, t, w, h, s)
        return out
    return draw

def plaid_shirt(col="#3f8a4a", pants="#3d5f96", buttons=True):
    D = mix(col, "#0d2a12", 0.45); L = mix(col, "#ffffff", 0.22)
    tb = trousers_top(pants, "#3a2418", plain_buckle)
    def draw(cx, t, w, h, s):
        out = ""
        for k in range(-5, 6):
            x = cx + k*w*0.22
            out += f'<rect x="{x - w*0.06:.1f}" y="{t - 10:.1f}" width="{w*0.12:.1f}" height="{h*1.2:.1f}" fill="{D}" opacity="0.55"/>'
            out += f'<path d="M {x + w*0.11:.1f} {t - 10:.1f} L {x + w*0.11:.1f} {t + h*1.2:.1f}" stroke="#d9442e" stroke-width="{2.2*s:.1f}" opacity="0.75"/>'
        for k in range(0, 7):
            y = t + k*h*0.17
            out += f'<rect x="{cx - w:.1f}" y="{y - h*0.04:.1f}" width="{2*w:.1f}" height="{h*0.08:.1f}" fill="{D}" opacity="0.45"/>'
            out += f'<path d="M {cx - w:.1f} {y + h*0.07:.1f} L {cx + w:.1f} {y + h*0.07:.1f}" stroke="#f0c23a" stroke-width="{1.8*s:.1f}" opacity="0.6"/>'
        out += collar(mix(col, "#0d2a12", 0.2), cx, t, w, h, s, 0.22, 0.12)
        if buttons:
            out += f'<path d="M {cx + 2*s:.1f} {t + h*0.12:.1f} L {cx + 2*s:.1f} {t + h*0.86:.1f}" stroke="{mix(col, INK, 0.5)}" stroke-width="{2.6*s:.1f}"/>'
            for i in range(4):
                out += f'<circle cx="{cx + 8*s:.1f}" cy="{t + h*(0.24 + 0.16*i):.1f}" r="{4*s:.1f}" fill="#efe6d0" stroke="{INK}" stroke-width="{1.6*s:.1f}"/>'
        out += f'<rect x="{cx - w*0.42:.1f}" y="{t + h*0.30:.1f}" width="{w*0.24:.1f}" height="{h*0.15:.1f}" rx="{3*s:.1f}" fill="none" stroke="{mix(col, INK, 0.5)}" stroke-width="{2.6*s:.1f}"/>'
        out += tb(cx, t, w, h, s)
        return out
    return draw

def suit(col="#6f7480", tie="#1e1b22", shirt="#f4f3ef", pants="#4a4e58", square=None):
    D = mix(col, INK, 0.35)
    tb = trousers_top(pants, None, None, 0.9)
    def draw(cx, t, w, h, s):
        out = f'<path d="M {cx - w*0.20:.1f} {t - 3:.1f} L {cx:.1f} {t + h*0.46:.1f} L {cx + w*0.20:.1f} {t - 3:.1f} Z" fill="{shirt}"/>'
        out += (f'<path d="M {cx - 6*s:.1f} {t + h*0.03:.1f} L {cx + 6*s:.1f} {t + h*0.03:.1f} L {cx + 8*s:.1f} {t + h*0.36:.1f} L {cx:.1f} {t + h*0.44:.1f} L {cx - 8*s:.1f} {t + h*0.36:.1f} Z" '
                f'fill="{tie}" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>')
        for sd in (-1, 1):
            out += (f'<path d="M {cx + sd*w*0.20:.1f} {t - 3:.1f} L {cx + sd*w*0.03:.1f} {t + h*0.48:.1f} L {cx + sd*w*0.34:.1f} {t + h*0.20:.1f} L {cx + sd*w*0.26:.1f} {t + h*0.06:.1f} Z" '
                    f'fill="{D}" stroke="{INK}" stroke-width="{2.6*s:.1f}" stroke-linejoin="round"/>')
        out += f'<path d="M {cx + 1*s:.1f} {t + h*0.48:.1f} L {cx + 1*s:.1f} {t + h*0.92:.1f}" stroke="{D}" stroke-width="{2.6*s:.1f}"/>'
        for i in range(2):
            out += f'<circle cx="{cx + 8*s:.1f}" cy="{t + h*(0.58 + 0.15*i):.1f}" r="{4.4*s:.1f}" fill="{D}" stroke="{INK}" stroke-width="{1.8*s:.1f}"/>'
        out += f'<path d="M {cx + w*0.20:.1f} {t + h*0.30:.1f} L {cx + w*0.44:.1f} {t + h*0.28:.1f}" stroke="{D}" stroke-width="{3*s:.1f}"/>'
        if square:
            out += f'<path d="M {cx + w*0.24:.1f} {t + h*0.30:.1f} l {6*s:.1f} {-9*s:.1f} l {6*s:.1f} {7*s:.1f} l {6*s:.1f} {-8*s:.1f} l {4*s:.1f} {10*s:.1f} Z" fill="{square}" stroke="{INK}" stroke-width="{1.8*s:.1f}"/>'
        for sd in (-1, 1):
            out += f'<path d="M {cx + sd*w*0.25:.1f} {t + h*0.70:.1f} L {cx + sd*w*0.55:.1f} {t + h*0.68:.1f}" stroke="{D}" stroke-width="{3*s:.1f}"/>'
        out += tb(cx, t, w, h, s)
        return out
    return draw

def hivis(shirt="#2f4c8a", vest="#ff7a1a", strip="#dfe4ea", pants="#2f3a52"):
    D = mix(vest, "#7a2a00", 0.35)
    tb = trousers_top(pants, "#2a2a30", plain_buckle)
    def draw(cx, t, w, h, s):
        out = f'<rect x="{cx - w:.1f}" y="{t - 10:.1f}" width="{2*w:.1f}" height="{h*1.2:.1f}" fill="{shirt}"/>'
        for sd in (-1, 1):
            panel = [(cx + sd*w*0.10, t - 4), (cx + sd*w*0.42, t - 4), (cx + sd*w*0.9, t + h*0.2), (cx + sd*w*0.9, t + h*0.95), (cx + sd*w*0.06, t + h*0.95), (cx + sd*w*0.06, t + h*0.40)]
            out += f'<path d="{poly(panel)}" fill="{vest}" stroke="{INK}" stroke-width="{2.6*s:.1f}" stroke-linejoin="round"/>'
            out += f'<path d="M {cx + sd*w*0.26:.1f} {t - 4:.1f} L {cx + sd*w*0.24:.1f} {t + h*0.48:.1f}" stroke="{INK}" stroke-width="{13*s:.1f}"/>'
            out += f'<path d="M {cx + sd*w*0.26:.1f} {t - 4:.1f} L {cx + sd*w*0.24:.1f} {t + h*0.48:.1f}" stroke="{strip}" stroke-width="{8.5*s:.1f}"/>'
        for y in (0.50, 0.72):
            out += f'<path d="M {cx - w:.1f} {t + h*y:.1f} L {cx - w*0.06:.1f} {t + h*y:.1f} M {cx + w*0.06:.1f} {t + h*y:.1f} L {cx + w:.1f} {t + h*y:.1f}" stroke="{INK}" stroke-width="{13*s:.1f}"/>'
            out += f'<path d="M {cx - w:.1f} {t + h*y:.1f} L {cx - w*0.06:.1f} {t + h*y:.1f} M {cx + w*0.06:.1f} {t + h*y:.1f} L {cx + w:.1f} {t + h*y:.1f}" stroke="{strip}" stroke-width="{8.5*s:.1f}"/>'
        out += f'<rect x="{cx + w*0.30:.1f}" y="{t + h*0.24:.1f}" width="{w*0.24:.1f}" height="{h*0.10:.1f}" rx="{2*s:.1f}" fill="{D}" opacity="0.6"/>'
        out += f'<path d="M {cx + w*0.37:.1f} {t + h*0.17:.1f} l 0 {h*0.09:.1f}" stroke="#2f6fd0" stroke-width="{4*s:.1f}" stroke-linecap="round"/>'
        out += tb(cx, t, w, h, s)
        return out
    return draw

def work_shirt(col, pants, pockets=2, epaulettes=False, buttons=True, belt="#3a2418"):
    D = mix(col, INK, 0.40)
    tb = trousers_top(pants, belt, plain_buckle if belt else None)
    def draw(cx, t, w, h, s):
        out = collar(mix(col, "#ffffff", 0.12), cx, t, w, h, s, 0.24, 0.13)
        if buttons:
            out += f'<path d="M {cx + 2*s:.1f} {t + h*0.13:.1f} L {cx + 2*s:.1f} {t + h*0.86:.1f}" stroke="{D}" stroke-width="{2.6*s:.1f}"/>'
            for i in range(4):
                out += f'<circle cx="{cx + 8*s:.1f}" cy="{t + h*(0.24 + 0.16*i):.1f}" r="{4*s:.1f}" fill="{mix(col, "#ffffff", 0.35)}" stroke="{INK}" stroke-width="{1.6*s:.1f}"/>'
        for k in range(pockets):
            sd = -1 if k == 0 else 1
            px = cx + sd*w*0.30; py = t + h*0.28
            out += f'<rect x="{px - w*0.13:.1f}" y="{py:.1f}" width="{w*0.26:.1f}" height="{h*0.17:.1f}" rx="{3*s:.1f}" fill="{mix(col, INK, 0.08)}" stroke="{D}" stroke-width="{2.6*s:.1f}"/>'
            out += f'<path d="M {px - w*0.14:.1f} {py:.1f} L {px + w*0.14:.1f} {py:.1f} L {px + w*0.12:.1f} {py + h*0.06:.1f} L {px - w*0.12:.1f} {py + h*0.06:.1f} Z" fill="{mix(col, INK, 0.15)}" stroke="{D}" stroke-width="{2.4*s:.1f}"/>'
            out += f'<circle cx="{px:.1f}" cy="{py + h*0.04:.1f}" r="{3.2*s:.1f}" fill="{D}"/>'
        if epaulettes:
            for sd in (-1, 1):
                out += f'<path d="M {cx + sd*w*0.32:.1f} {t + h*0.04:.1f} L {cx + sd*w*0.72:.1f} {t + h*0.10:.1f}" stroke="{INK}" stroke-width="{12*s:.1f}" stroke-linecap="round"/>'
                out += f'<path d="M {cx + sd*w*0.32:.1f} {t + h*0.04:.1f} L {cx + sd*w*0.72:.1f} {t + h*0.10:.1f}" stroke="{mix(col, INK, 0.12)}" stroke-width="{7*s:.1f}" stroke-linecap="round"/>'
        out += tb(cx, t, w, h, s)
        return out
    return draw

def floral_shirt(col="#1fa59a", flower="#e2384a", leaf="#2f8a3a", pants="#3a3a48", seed=7):
    tb = trousers_top(pants, None, None, 0.88)
    def draw(cx, t, w, h, s):
        rnd = random.Random(seed); out = ""
        for i in range(16):
            x = cx + (rnd.random()-0.5)*w*2.0; y = t + h*(rnd.random()*0.95)
            a0 = rnd.uniform(0, 6.28)
            for k in range(2):
                a = a0 + k*2.4
                out += f'<ellipse cx="{x + math.cos(a)*16*s:.1f}" cy="{y + math.sin(a)*16*s:.1f}" rx="{11*s:.1f}" ry="{5*s:.1f}" transform="rotate({math.degrees(a):.0f} {x + math.cos(a)*16*s:.1f} {y + math.sin(a)*16*s:.1f})" fill="{leaf}"/>'
            for k in range(5):
                a = a0 + k*2*math.pi/5
                px, py = x + math.cos(a)*8*s, y + math.sin(a)*8*s
                out += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{7.5*s:.1f}" fill="{flower}"/>'
            out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{4*s:.1f}" fill="#f6d24a"/>'
            out += f'<path d="M {x:.1f} {y:.1f} l {math.cos(a0)*9*s:.1f} {math.sin(a0)*9*s:.1f}" stroke="#f6d24a" stroke-width="{2*s:.1f}"/>'
        out += collar(mix(col, "#ffffff", 0.15), cx, t, w, h, s, 0.30, 0.18)
        out += f'<path d="M {cx - w*0.07:.1f} {t:.1f} L {cx + 2*s:.1f} {t + h*0.30:.1f} L {cx + w*0.07:.1f} {t:.1f} Z" fill="{M.HEAD}" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>'
        for i in range(3):
            out += f'<circle cx="{cx + 6*s:.1f}" cy="{t + h*(0.40 + 0.16*i):.1f}" r="{4*s:.1f}" fill="#f4efe2" stroke="{INK}" stroke-width="{1.6*s:.1f}"/>'
        out += tb(cx, t, w, h, s)
        return out
    return draw

def tee(col, pants, stripe=None, print_=None):
    tb = trousers_top(pants, "#2a2a30", plain_buckle, 0.86)
    def draw(cx, t, w, h, s):
        out = f'<path d="M {cx - w*0.24:.1f} {t - 2:.1f} Q {cx:.1f} {t + h*0.14:.1f} {cx + w*0.24:.1f} {t - 2:.1f}" stroke="{mix(col, INK, 0.35)}" stroke-width="{6*s:.1f}" fill="none"/>'
        if stripe:
            for y in (0.42, 0.60):
                out += f'<path d="M {cx - w:.1f} {t + h*y:.1f} Q {cx:.1f} {t + h*(y + 0.05):.1f} {cx + w:.1f} {t + h*y:.1f}" stroke="{stripe}" stroke-width="{11*s:.1f}" fill="none"/>'
        if print_: out += print_(cx, t, w, h, s)
        out += tb(cx, t, w, h, s)
        return out
    return draw

def overall_wagoner(shirt="#e8d7b4", pants="#5a4a3a", strap="#6a3e22"):
    tb = trousers_top(pants, None, None, 0.80)
    def draw(cx, t, w, h, s):
        out = ""
        for k in range(-6, 7):   # faint shirt check
            out += f'<path d="M {cx + k*w*0.18:.1f} {t - 5:.1f} L {cx + k*w*0.18:.1f} {t + h*1.2:.1f}" stroke="#c46a4a" stroke-width="{3*s:.1f}" opacity="0.35"/>'
        for k in range(0, 8):
            out += f'<path d="M {cx - w:.1f} {t + k*h*0.15:.1f} L {cx + w:.1f} {t + k*h*0.15:.1f}" stroke="#c46a4a" stroke-width="{3*s:.1f}" opacity="0.35"/>'
        out += collar(mix(shirt, INK, 0.1), cx, t, w, h, s, 0.22, 0.12)
        out += tb(cx, t, w, h, s)
        for sd in (-1, 1):   # suspenders with brass clips
            out += f'<path d="M {cx + sd*w*0.30:.1f} {t - 5:.1f} Q {cx + sd*w*0.24:.1f} {t + h*0.45:.1f} {cx + sd*w*0.22:.1f} {t + h*0.84:.1f}" stroke="{INK}" stroke-width="{15*s:.1f}" fill="none"/>'
            out += f'<path d="M {cx + sd*w*0.30:.1f} {t - 5:.1f} Q {cx + sd*w*0.24:.1f} {t + h*0.45:.1f} {cx + sd*w*0.22:.1f} {t + h*0.84:.1f}" stroke="{strap}" stroke-width="{10*s:.1f}" fill="none"/>'
            out += f'<rect x="{cx + sd*w*0.22 - 7*s:.1f}" y="{t + h*0.74:.1f}" width="{14*s:.1f}" height="{10*s:.1f}" rx="{2*s:.1f}" fill="#e2b84a" stroke="{INK}" stroke-width="{2*s:.1f}"/>'
        return out
    return draw

def general_coat(col="#1f2f66", trim="#e3b23c", sash="#f4f1ea"):
    D = mix(col, INK, 0.35)
    def draw(cx, t, w, h, s):
        out = f'<path d="M {cx - w*0.16:.1f} {t - 3:.1f} L {cx:.1f} {t + h*0.95:.1f} L {cx + w*0.16:.1f} {t - 3:.1f} Z" fill="#f2efe6"/>'   # white waistcoat
        for sd in (-1, 1):
            out += (f'<path d="M {cx + sd*w*0.18:.1f} {t - 3:.1f} L {cx + sd*w*0.05:.1f} {t + h*0.95:.1f} L {cx + sd*w*0.10:.1f} {t + h*1.1:.1f} L {cx + sd*w*0.95:.1f} {t + h*1.1:.1f} L {cx + sd*w*0.95:.1f} {t - 3:.1f} Z" '
                    f'fill="{col}" stroke="{INK}" stroke-width="{2.6*s:.1f}" stroke-linejoin="round"/>')
            out += f'<path d="M {cx + sd*w*0.18:.1f} {t:.1f} L {cx + sd*w*0.06:.1f} {t + h*0.95:.1f}" stroke="{trim}" stroke-width="{4*s:.1f}"/>'
            for i in range(4):
                out += f'<circle cx="{cx + sd*w*0.17:.1f}" cy="{t + h*(0.22 + 0.17*i):.1f}" r="{5*s:.1f}" fill="{trim}" stroke="{INK}" stroke-width="{1.8*s:.1f}"/>'
        out += f'<path d="M {cx - w*0.8:.1f} {t + h*0.05:.1f} L {cx + w*0.9:.1f} {t + h*0.88:.1f}" stroke="{INK}" stroke-width="{24*s:.1f}"/>'
        out += f'<path d="M {cx - w*0.8:.1f} {t + h*0.05:.1f} L {cx + w*0.9:.1f} {t + h*0.88:.1f}" stroke="{sash}" stroke-width="{18*s:.1f}"/>'
        out += f'<path d="M {cx - w*0.8:.1f} {t + h*0.09:.1f} L {cx + w*0.9:.1f} {t + h*0.92:.1f}" stroke="#d6cfc0" stroke-width="{5*s:.1f}"/>'
        out += f'<circle cx="{cx - w*0.30:.1f}" cy="{t + h*0.42:.1f}" r="{9*s:.1f}" fill="#c4262e" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>'
        out += f'<path d="M {cx - w*0.30:.1f} {t + h*0.42:.1f} m {-5*s:.1f} 0 l {5*s:.1f} {-5*s:.1f} l {5*s:.1f} {5*s:.1f} l {-5*s:.1f} {5*s:.1f} Z" fill="{trim}"/>'
        return out
    return draw

def tabard(base="#f4f1ea", emblem="cross", ecol="#c4262e", mail="#8d93a0"):
    def draw(cx, t, w, h, s):
        out = f'<rect x="{cx - w:.1f}" y="{t - 10:.1f}" width="{2*w:.1f}" height="{h*1.2:.1f}" fill="{mail}"/>'
        for j in range(14):
            for i in range(16):
                px = cx - w + i*w*0.14 + (j % 2)*w*0.07; py = t + j*h*0.08
                out += f'<path d="M {px-4*s:.1f} {py:.1f} q {4*s:.1f} {5*s:.1f} {8*s:.1f} 0" stroke="{mix(mail, INK, 0.45)}" stroke-width="{1.8*s:.1f}" fill="none"/>'
        tb = [(cx - w*0.62, t - 4), (cx + w*0.62, t - 4), (cx + w*0.70, t + h*1.1), (cx - w*0.70, t + h*1.1)]
        out += f'<path d="{poly(tb)}" fill="{base}" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
        out += f'<path d="M {cx + w*0.62:.1f} {t:.1f} L {cx + w*0.70:.1f} {t + h*1.1:.1f} L {cx + w*0.30:.1f} {t + h*1.1:.1f} L {cx + w*0.28:.1f} {t:.1f} Z" fill="#1b1030" opacity="0.10"/>'
        if emblem == "cross":
            out += f'<rect x="{cx - 11*s:.1f}" y="{t + h*0.08:.1f}" width="{22*s:.1f}" height="{h*0.62:.1f}" fill="{ecol}" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>'
            out += f'<rect x="{cx - w*0.42:.1f}" y="{t + h*0.28:.1f}" width="{w*0.84:.1f}" height="{20*s:.1f}" fill="{ecol}" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>'
            out += f'<rect x="{cx - 9*s:.1f}" y="{t + h*0.28 + 2*s:.1f}" width="{18*s:.1f}" height="{16*s:.1f}" fill="{ecol}"/>'
        else:   # a yellow lion's head badge
            lx, ly = cx, t + h*0.42
            mane = [(lx + math.cos(a)*(30 if i % 2 else 22)*s, ly + math.sin(a)*(30 if i % 2 else 22)*s) for i, a in enumerate([k*2*math.pi/22 for k in range(22)])]
            out += f'<path d="{poly(mane)}" fill="#e7a52a" stroke="{INK}" stroke-width="{2.6*s:.1f}" stroke-linejoin="round"/>'
            out += f'<circle cx="{lx:.1f}" cy="{ly:.1f}" r="{17*s:.1f}" fill="{ecol}" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>'
            out += f'<circle cx="{lx-6*s:.1f}" cy="{ly-4*s:.1f}" r="{2.6*s:.1f}" fill="{INK}"/><circle cx="{lx+6*s:.1f}" cy="{ly-4*s:.1f}" r="{2.6*s:.1f}" fill="{INK}"/>'
            out += f'<path d="M {lx-4*s:.1f} {ly+5*s:.1f} L {lx:.1f} {ly+8*s:.1f} L {lx+4*s:.1f} {ly+5*s:.1f}" stroke="{INK}" stroke-width="{2.4*s:.1f}" fill="none"/>'
            out += f'<path d="M {lx:.1f} {ly+1*s:.1f} L {lx:.1f} {ly+5*s:.1f}" stroke="{INK}" stroke-width="{2.2*s:.1f}"/>'
            out += f'<path d="M {cx - w*0.62:.1f} {t + h*0.02:.1f} L {cx + w*0.62:.1f} {t + h*0.02:.1f}" stroke="#e7a52a" stroke-width="{8*s:.1f}"/>'
        out += f'<path d="M {cx - w:.1f} {t + h*0.80:.1f} Q {cx:.1f} {t + h*0.85:.1f} {cx + w:.1f} {t + h*0.80:.1f}" stroke="{INK}" stroke-width="{15*s:.1f}" fill="none"/>'
        out += f'<path d="M {cx - w:.1f} {t + h*0.80:.1f} Q {cx:.1f} {t + h*0.85:.1f} {cx + w:.1f} {t + h*0.80:.1f}" stroke="#6a3e22" stroke-width="{10*s:.1f}" fill="none"/>'
        out += f'<rect x="{cx - 9*s:.1f}" y="{t + h*0.80 - 6*s:.1f}" width="{18*s:.1f}" height="{14*s:.1f}" rx="{2*s:.1f}" fill="#e3b23c" stroke="{INK}" stroke-width="{2.2*s:.1f}"/>'
        return out
    return draw

def pattern(kind, col, pants):
    tb = trousers_top(pants, "#2a2a30", plain_buckle, 0.86)
    base = M.make_pattern(kind, col)
    def draw(cx, t, w, h, s):
        return base(cx, t, w, h, s) + tb(cx, t, w, h, s)
    return draw

def jacket(col, inner, pants, zip_=True):
    D = mix(col, INK, 0.35)
    tb = trousers_top(pants, None, None, 0.9)
    def draw(cx, t, w, h, s):
        out = f'<path d="M {cx - w*0.16:.1f} {t - 3:.1f} L {cx + w*0.16:.1f} {t - 3:.1f} L {cx + w*0.12:.1f} {t + h*0.9:.1f} L {cx - w*0.12:.1f} {t + h*0.9:.1f} Z" fill="{inner}"/>'
        for sd in (-1, 1):
            out += f'<path d="M {cx + sd*w*0.16:.1f} {t - 3:.1f} L {cx + sd*w*0.12:.1f} {t + h*0.92:.1f}" stroke="{D}" stroke-width="{3.2*s:.1f}"/>'
            out += f'<path d="M {cx + sd*w*0.40:.1f} {t + h*0.55:.1f} L {cx + sd*w*0.60:.1f} {t + h*0.52:.1f}" stroke="{D}" stroke-width="{3*s:.1f}"/>'
        out += collar(mix(col, INK, 0.15), cx, t, w, h, s, 0.28, 0.14)
        out += tb(cx, t, w, h, s)
        return out
    return draw

# =====================================================================================
# PROPS held in a hand: fn(hx, hy, s, side, f) drawn just before the ball hand
# =====================================================================================
def umbrella_cane(col="#1e1b22", ground=955):
    """closed black umbrella used as a cane: tip on the ground (y = foot line), crook handle above the hand"""
    def draw(hx, hy, s, side, f):
        gy = ground
        tipx = hx + side*58*s
        out = ""
        body = [(hx - 2*s, hy + 22*s), (hx + 16*s, hy + 30*s), (tipx + 4*s, gy - 40*s), (tipx, gy - 22*s), (tipx - 5*s, gy - 40*s), (hx - 10*s, hy + 34*s)]
        out += stroke(f"M {hx:.1f} {hy:.1f} L {tipx:.1f} {gy:.1f}", s, 10, INK) + stroke(f"M {hx:.1f} {hy:.1f} L {tipx:.1f} {gy:.1f}", s, 5, "#9a9fa8")
        out += f'<path d="{poly(catmull(body, 6))}" fill="{col}"/>' + ink_ring(catmull(body, 6), 5*s, 0.3)
        out += f'<path d="M {hx + 4*s:.1f} {hy + 50*s:.1f} L {tipx:.1f} {gy - 46*s:.1f}" stroke="#4a4558" stroke-width="{2.5*s:.1f}"/>'
        out += f'<path d="M {hx:.1f} {hy:.1f} L {hx:.1f} {hy - 24*s:.1f} Q {hx:.1f} {hy - 44*s:.1f} {hx - f*16*s:.1f} {hy - 44*s:.1f} Q {hx - f*30*s:.1f} {hy - 44*s:.1f} {hx - f*30*s:.1f} {hy - 28*s:.1f}" stroke="{INK}" stroke-width="{13*s:.1f}" fill="none" stroke-linecap="round"/>'
        out += f'<path d="M {hx:.1f} {hy:.1f} L {hx:.1f} {hy - 24*s:.1f} Q {hx:.1f} {hy - 44*s:.1f} {hx - f*16*s:.1f} {hy - 44*s:.1f} Q {hx - f*30*s:.1f} {hy - 44*s:.1f} {hx - f*30*s:.1f} {hy - 28*s:.1f}" stroke="#7a4a2a" stroke-width="{7*s:.1f}" fill="none" stroke-linecap="round"/>'
        return out
    return draw

def umbrella_held(col="#1e1b22", ang=-35):
    """closed umbrella held up in a hand (tip pointing up/forward)"""
    def draw(hx, hy, s, side, f):
        a = math.radians(ang*f - 90)
        L = 175*s
        tx, ty = hx + math.cos(a)*L, hy + math.sin(a)*L
        bx, by = hx + math.cos(a)*40*s, hy + math.sin(a)*40*s
        nx, ny = -math.sin(a), math.cos(a)
        out = stroke(f"M {hx:.1f} {hy:.1f} L {tx:.1f} {ty:.1f}", s, 10, INK) + stroke(f"M {hx:.1f} {hy:.1f} L {tx:.1f} {ty:.1f}", s, 5, "#9a9fa8")
        body = [(bx + nx*8*s, by + ny*8*s), (bx + math.cos(a)*40*s + nx*16*s, by + math.sin(a)*40*s + ny*16*s), (tx - math.cos(a)*30*s, ty - math.sin(a)*30*s),
                (bx + math.cos(a)*40*s - nx*16*s, by + math.sin(a)*40*s - ny*16*s), (bx - nx*8*s, by - ny*8*s)]
        out += f'<path d="{poly(catmull(body, 6))}" fill="{col}"/>' + ink_ring(catmull(body, 6), 5*s, 0.3)
        hx2, hy2 = hx - math.cos(a)*28*s, hy - math.sin(a)*28*s
        out += stroke(f"M {hx:.1f} {hy:.1f} L {hx2:.1f} {hy2:.1f} q {nx*14*s:.1f} {ny*14*s + 10*s:.1f} {nx*26*s:.1f} {ny*20*s:.1f}", s, 13, INK)
        out += stroke(f"M {hx:.1f} {hy:.1f} L {hx2:.1f} {hy2:.1f} q {nx*14*s:.1f} {ny*14*s + 10*s:.1f} {nx*26*s:.1f} {ny*20*s:.1f}", s, 7, "#7a4a2a")
        return out
    return draw

def spanner(col="#b9c0ca"):
    def draw(hx, hy, s, side, f):
        a = math.radians(-70*f - 90 + 90)   # pointing up and slightly forward
        a = math.radians(-90 + 18*f)
        L = 120*s
        tx, ty = hx + math.cos(a)*L, hy + math.sin(a)*L
        bx, by = hx - math.cos(a)*30*s, hy - math.sin(a)*30*s
        out = stroke(f"M {bx:.1f} {by:.1f} L {tx:.1f} {ty:.1f}", s, 20, INK) + stroke(f"M {bx:.1f} {by:.1f} L {tx:.1f} {ty:.1f}", s, 12, col)
        # open jaw head
        jaw = [(tx + math.cos(a + k)*24*s, ty + math.sin(a + k)*24*s) for k in [i*2*math.pi/28 for i in range(28)]]
        out += f'<path d="{poly(jaw)}" fill="{col}"/>' + ink_ring(jaw, 5*s, 0.3)
        mx, my = tx + math.cos(a)*14*s, ty + math.sin(a)*14*s
        out += f'<path d="M {mx - math.sin(a)*8*s:.1f} {my + math.cos(a)*8*s:.1f} L {mx + math.cos(a)*14*s:.1f} {my + math.sin(a)*14*s:.1f} L {mx + math.sin(a)*8*s:.1f} {my - math.cos(a)*8*s:.1f} Z" fill="#f0eee6" stroke="{INK}" stroke-width="{3.5*s:.1f}" stroke-linejoin="round"/>'
        out += stroke(f"M {hx + math.cos(a)*30*s:.1f} {hy + math.sin(a)*30*s:.1f} L {hx + math.cos(a)*80*s:.1f} {hy + math.sin(a)*80*s:.1f}", s, 3, "#ffffff")
        return out
    return draw

def whip():
    def draw(hx, hy, s, side, f):
        tx, ty = hx + f*60*s, hy - 150*s
        out = stroke(f"M {hx:.1f} {hy + 14*s:.1f} L {tx:.1f} {ty:.1f}", s, 10, INK) + stroke(f"M {hx:.1f} {hy + 14*s:.1f} L {tx:.1f} {ty:.1f}", s, 5, "#7a4a2a")
        lash = f"M {tx:.1f} {ty:.1f} C {tx + f*70*s:.1f} {ty - 40*s:.1f} {tx + f*130*s:.1f} {ty + 10*s:.1f} {tx + f*110*s:.1f} {ty + 60*s:.1f} S {tx + f*40*s:.1f} {ty + 70*s:.1f} {tx + f*60*s:.1f} {ty + 30*s:.1f}"
        out += f'<path d="{lash}" stroke="{INK}" stroke-width="{4.5*s:.1f}" fill="none" stroke-linecap="round"/>'
        return out
    return draw

def sword(blade="#dfe4ec", ang=-28, L=250):
    """sword held up: blade from the fist toward angle (deg from vertical, + = forward)"""
    def draw(hx, hy, s, side, f):
        a = math.radians(-90 + ang*f)
        ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
        gx, gy = hx + ux*16*s, hy + uy*16*s
        tx, ty = gx + ux*L*s, gy + uy*L*s
        w = 11*s
        bl = [(gx + nx*w, gy + ny*w), (tx - ux*26*s + nx*w*0.9, ty - uy*26*s + ny*w*0.9), (tx, ty), (tx - ux*26*s - nx*w*0.9, ty - uy*26*s - ny*w*0.9), (gx - nx*w, gy - ny*w)]
        out = f'<path d="{poly(bl)}" fill="{blade}" stroke="{INK}" stroke-width="{4.5*s:.1f}" stroke-linejoin="round"/>'
        out += f'<path d="M {gx + ux*10*s:.1f} {gy + uy*10*s:.1f} L {tx - ux*30*s:.1f} {ty - uy*30*s:.1f}" stroke="#a9b0bc" stroke-width="{3.5*s:.1f}"/>'
        out += f'<path d="M {gx + nx*w*0.5 + ux*14*s:.1f} {gy + ny*w*0.5 + uy*14*s:.1f} L {tx - ux*40*s + nx*w*0.4:.1f} {ty - uy*40*s + ny*w*0.4:.1f}" stroke="#ffffff" stroke-width="{2.6*s:.1f}" opacity="0.9"/>'
        cg = 34*s
        out += stroke(f"M {gx + nx*cg:.1f} {gy + ny*cg:.1f} L {gx - nx*cg:.1f} {gy - ny*cg:.1f}", s, 15, INK) + stroke(f"M {gx + nx*cg:.1f} {gy + ny*cg:.1f} L {gx - nx*cg:.1f} {gy - ny*cg:.1f}", s, 8.5, "#e3b23c")
        px, py = hx - ux*22*s, hy - uy*22*s
        out += stroke(f"M {gx:.1f} {gy:.1f} L {px:.1f} {py:.1f}", s, 14, INK) + stroke(f"M {gx:.1f} {gy:.1f} L {px:.1f} {py:.1f}", s, 8, "#6a3e22")
        out += f'<circle cx="{px - ux*6*s:.1f}" cy="{py - uy*6*s:.1f}" r="{9*s:.1f}" fill="#e3b23c" stroke="{INK}" stroke-width="{3.4*s:.1f}"/>'
        return out
    return draw

def reins(tx, ty, col="#5a3420"):
    """reins from the hand to the horse's mouth"""
    def draw(hx, hy, s, side, f):
        return (f'<path d="M {hx:.1f} {hy:.1f} Q {(hx+tx)/2:.1f} {max(hy, ty) + 40*s:.1f} {tx:.1f} {ty:.1f}" stroke="{INK}" stroke-width="{8*s:.1f}" fill="none"/>'
                f'<path d="M {hx:.1f} {hy:.1f} Q {(hx+tx)/2:.1f} {max(hy, ty) + 40*s:.1f} {tx:.1f} {ty:.1f}" stroke="{col}" stroke-width="{4*s:.1f}" fill="none"/>')
    return draw

def sign_board(kind, w=290, h=160):
    """a road sign / board carried above the head, gripped at the bottom corners by both hands (c['prop'])"""
    def draw(hands, s, f):
        (ax, ay), (bx, by) = hands["near"], hands["far"]
        cx = (ax + bx)/2; bot = min(ay, by) + 8*s
        W_, H_ = w*s, h*s
        x0, y0 = cx - W_/2, bot - H_
        out = ""
        out += stroke(f"M {cx - W_*0.28:.1f} {bot:.1f} L {cx - W_*0.28:.1f} {bot + 40*s:.1f} M {cx + W_*0.28:.1f} {bot:.1f} L {cx + W_*0.28:.1f} {bot + 40*s:.1f}", s, 0.1) if False else ""
        if kind == "keep":     # blue roundel with a white arrow on a grey backing plate
            out += f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{W_:.1f}" height="{H_:.1f}" rx="{12*s:.1f}" fill="#cfd3da" stroke="{INK}" stroke-width="{6*s:.1f}"/>'
            r = H_*0.40
            out += f'<circle cx="{cx:.1f}" cy="{y0 + H_/2:.1f}" r="{r:.1f}" fill="#1f5fc4" stroke="#ffffff" stroke-width="{7*s:.1f}"/>'
            out += f'<circle cx="{cx:.1f}" cy="{y0 + H_/2:.1f}" r="{r + 3.5*s:.1f}" fill="none" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
            ay2 = y0 + H_/2
            arrow = [(cx - r*0.55, ay2 - r*0.55), (cx + r*0.10, ay2 + r*0.10), (cx + r*0.10, ay2 - r*0.15), (cx + r*0.5, ay2 + r*0.5), (cx - r*0.15, ay2 + r*0.10), (cx + r*0.05, ay2 + r*0.10), (cx - r*0.55, ay2 - r*0.45)]
            out += f'<path d="M {cx - r*0.5:.1f} {ay2 - r*0.5:.1f} L {cx + r*0.38:.1f} {ay2 + r*0.38:.1f}" stroke="#ffffff" stroke-width="{16*s:.1f}" stroke-linecap="round"/>'
            out += f'<path d="M {cx + r*0.52:.1f} {ay2 + r*0.52:.1f} L {cx + r*0.52:.1f} {ay2 - r*0.02:.1f} L {cx - r*0.02:.1f} {ay2 + r*0.52:.1f} Z" fill="#ffffff" stroke="#ffffff" stroke-width="{6*s:.1f}" stroke-linejoin="round"/>'
        elif kind == "arrow":  # white rectangle with a big black arrow (road works)
            out += f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{W_:.1f}" height="{H_:.1f}" rx="{10*s:.1f}" fill="#f6f4ee" stroke="{INK}" stroke-width="{6*s:.1f}"/>'
            out += f'<rect x="{x0 + 10*s:.1f}" y="{y0 + 10*s:.1f}" width="{W_ - 20*s:.1f}" height="{H_ - 20*s:.1f}" rx="{6*s:.1f}" fill="none" stroke="#d4262e" stroke-width="{9*s:.1f}"/>'
            yy = y0 + H_/2
            out += f'<path d="M {cx - W_*0.30:.1f} {yy:.1f} L {cx + W_*0.12:.1f} {yy:.1f}" stroke="{INK}" stroke-width="{26*s:.1f}"/>'
            out += f'<path d="M {cx + W_*0.10:.1f} {yy - H_*0.28:.1f} L {cx + W_*0.34:.1f} {yy:.1f} L {cx + W_*0.10:.1f} {yy + H_*0.28:.1f} Z" fill="{INK}"/>'
        elif kind == "diamond":   # yellow warning diamond with a "<->" swap mark
            out += f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{W_:.1f}" height="{H_:.1f}" rx="{12*s:.1f}" fill="#4a4e58" stroke="{INK}" stroke-width="{6*s:.1f}"/>'
            d = H_*0.46; yy = y0 + H_/2
            out += f'<path d="M {cx:.1f} {yy - d:.1f} L {cx + d:.1f} {yy:.1f} L {cx:.1f} {yy + d:.1f} L {cx - d:.1f} {yy:.1f} Z" fill="#f2c230" stroke="{INK}" stroke-width="{5*s:.1f}" stroke-linejoin="round"/>'
            out += f'<path d="M {cx - d*0.5:.1f} {yy:.1f} L {cx + d*0.5:.1f} {yy:.1f}" stroke="{INK}" stroke-width="{9*s:.1f}"/>'
            for sd in (-1, 1):
                out += f'<path d="M {cx + sd*d*0.62:.1f} {yy:.1f} L {cx + sd*d*0.30:.1f} {yy - d*0.22:.1f} L {cx + sd*d*0.30:.1f} {yy + d*0.22:.1f} Z" fill="{INK}"/>'
        # shine + hands gripping the bottom corners on top
        out += f'<path d="M {x0 + 16*s:.1f} {y0 + 14*s:.1f} L {x0 + W_*0.4:.1f} {y0 + 14*s:.1f}" stroke="#ffffff" stroke-width="{4*s:.1f}" opacity="0.5" stroke-linecap="round"/>'
        for (hx, hy) in hands.values():
            out += f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{15*s:.1f}" fill="{INK}"/>'
        return out
    return draw


def shirt_tie(col="#f4f5f8", tie="#1f2f5a", pants="#2f3340", badge=True):
    D = mix(col, "#2a3a5a", 0.30)
    tb = trousers_top(pants, "#1e1b22", plain_buckle, 0.86)
    def draw(cx, t, w, h, s):
        out = collar(mix(col, "#ffffff", 0.2), cx, t, w, h, s, 0.22, 0.12)
        out += (f'<path d="M {cx - 7*s:.1f} {t + 5*s:.1f} L {cx + 7*s:.1f} {t + 5*s:.1f} L {cx + 5*s:.1f} {t + 17*s:.1f} L {cx - 5*s:.1f} {t + 17*s:.1f} Z" fill="{mix(tie, INK, 0.25)}" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>')
        out += (f'<path d="M {cx - 5*s:.1f} {t + 17*s:.1f} L {cx + 5*s:.1f} {t + 17*s:.1f} L {cx + 10*s:.1f} {t + h*0.56:.1f} L {cx:.1f} {t + h*0.64:.1f} L {cx - 10*s:.1f} {t + h*0.56:.1f} Z" '
                f'fill="{tie}" stroke="{INK}" stroke-width="{2.4*s:.1f}" stroke-linejoin="round"/>')
        out += f'<path d="M {cx - 6*s:.1f} {t + h*0.30:.1f} L {cx + 7*s:.1f} {t + h*0.24:.1f} M {cx - 7*s:.1f} {t + h*0.44:.1f} L {cx + 8*s:.1f} {t + h*0.38:.1f}" stroke="{mix(tie, "#ffffff", 0.3)}" stroke-width="{3*s:.1f}"/>'
        out += f'<rect x="{cx + w*0.16:.1f}" y="{t + h*0.24:.1f}" width="{w*0.26:.1f}" height="{h*0.15:.1f}" rx="{3*s:.1f}" fill="none" stroke="{D}" stroke-width="{2.6*s:.1f}"/>'
        out += f'<path d="M {cx + w*0.22:.1f} {t + h*0.19:.1f} l 0 {h*0.08:.1f}" stroke="#2f6fd0" stroke-width="{4*s:.1f}" stroke-linecap="round"/>'
        if badge:
            out += f'<path d="M {cx - w*0.12:.1f} {t + 2:.1f} Q {cx - w*0.24:.1f} {t + h*0.2:.1f} {cx - w*0.30:.1f} {t + h*0.36:.1f}" stroke="#d4262e" stroke-width="{4*s:.1f}" fill="none"/>'
            bx, by = cx - w*0.40, t + h*0.36
            out += f'<rect x="{bx:.1f}" y="{by:.1f}" width="{24*s:.1f}" height="{30*s:.1f}" rx="{3*s:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="{2.4*s:.1f}"/><rect x="{bx:.1f}" y="{by:.1f}" width="{24*s:.1f}" height="{8*s:.1f}" fill="#d4262e"/><rect x="{bx + 6*s:.1f}" y="{by + 12*s:.1f}" width="{12*s:.1f}" height="{10*s:.1f}" fill="#9aa6b8"/>'
        out += tb(cx, t, w, h, s)
        return out
    return draw

def skirt(col):
    """skirt hanging from the torso bottom (tails hook, drawn behind the torso)"""
    def draw(cx, t, w, h, s, f):
        top = t + h*0.70; bot = t + h*1.42
        pts = catmull([(cx - w*0.42, top), (cx, top - 4*s), (cx + w*0.42, top), (cx + w*0.56, (top + bot)/2), (cx + w*0.64, bot),
                       (cx, bot + 8*s), (cx - w*0.64, bot), (cx - w*0.56, (top + bot)/2)], 8)
        cid = f"sk{int(cx)}{int(t)}"
        out = f'<path d="{poly(pts)}" fill="{col}"/><clipPath id="{cid}"><path d="{poly(pts)}"/></clipPath><g clip-path="url(#{cid})">'
        for k in (-2, -1, 0, 1, 2):
            out += f'<path d="M {cx + k*w*0.16:.1f} {top + 10*s:.1f} L {cx + k*w*0.24:.1f} {bot + 10*s:.1f}" stroke="{mix(col, INK, 0.3)}" stroke-width="{2.6*s:.1f}" opacity="0.6"/>'
        out += f'<ellipse cx="{cx + w*0.45:.1f}" cy="{bot:.1f}" rx="{w*0.4:.1f}" ry="{h*0.5:.1f}" fill="#1b1030" opacity="0.16"/></g>'
        return out + ink_ring(pts, 8*s, 0.5)
    return draw

def epaulettes(col="#e3b23c"):
    """gold epaulettes on both shoulders (shoulder_over hook)"""
    def draw(cx, t, w, h, s, f, tp):
        out = ""
        for side in (-1, 1):
            sy = t + 0.10*h
            cand = [p for p in tp if (p[0]-cx)*side > 0]
            sx = min(cand, key=lambda p: abs(p[1]-sy))[0] - side*14*s
            for k in range(6):
                fx = sx - side*16*s + side*k*7*s
                out += stroke(f"M {fx:.1f} {sy + 6*s:.1f} L {fx + side*2*s:.1f} {sy + 30*s:.1f}", s, 7, INK) + stroke(f"M {fx:.1f} {sy + 6*s:.1f} L {fx + side*2*s:.1f} {sy + 29*s:.1f}", s, 3.5, col)
            pad = [(sx + math.cos(a)*30*s, sy + math.sin(a)*13*s) for a in [i*2*math.pi/24 for i in range(24)]]
            out += f'<path d="{poly(pad)}" fill="{col}"/>' + ink_ring(pad, 5*s, 0.3)
            out += f'<ellipse cx="{sx - side*4*s:.1f}" cy="{sy - 3*s:.1f}" rx="{12*s:.1f}" ry="{4*s:.1f}" fill="#fff0b8" opacity="0.8"/>'
        return out
    return draw

def tall_boots(col="#1e1b22"):
    """riding boots from just below the knee (leg_extra hook)"""
    def draw(hip, knee, ankle, s, f, near, LW):
        (kx, ky), (ax, ay) = knee, ankle
        k = 0.12
        bx, by = kx + (ax - kx)*k, ky + (ay - ky)*k
        d = f"M {bx:.1f} {by:.1f} L {ax:.1f} {ay:.1f}"
        c = col if near else mix(col, INK, 0.3)
        return (stroke(d, 1, LW + 15*s, INK) + stroke(d, 1, LW + 8*s, c)
                + f'<path d="M {bx - (LW*0.6 + 6*s):.1f} {by:.1f} L {bx + (LW*0.6 + 6*s):.1f} {by - 6*s:.1f}" stroke="{INK}" stroke-width="{12*s:.1f}" stroke-linecap="round"/>'
                + f'<path d="M {bx - (LW*0.6 + 3*s):.1f} {by:.1f} L {bx + (LW*0.6 + 3*s):.1f} {by - 6*s:.1f}" stroke="{mix(c, "#ffffff", 0.18)}" stroke-width="{5*s:.1f}" stroke-linecap="round"/>')
    return draw

def wave_marks(hands, s, f):
    hx, hy = hands["near"]; out = ""
    for k, r in enumerate((34, 50)):
        for sd in (-1, 1):
            a0, a1 = (-0.6, 0.6) if sd > 0 else (math.pi - 0.6, math.pi + 0.6)
            out += f'<path d="M {hx + math.cos(a0)*r*s:.1f} {hy + math.sin(a0)*r*s:.1f} A {r*s:.1f} {r*s:.1f} 0 0 1 {hx + math.cos(a1)*r*s:.1f} {hy + math.sin(a1)*r*s:.1f}" stroke="{INK}" stroke-width="{4.5*s:.1f}" fill="none" stroke-linecap="round"/>'
    return out
