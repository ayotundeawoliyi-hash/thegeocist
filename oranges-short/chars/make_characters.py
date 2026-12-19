import re
"""Hand-drawn cartoon cast: imperfect bean heads, stick limbs, variable-width plum ink.
Run: python make_characters.py  ->  characters/*.png, *.svg
PNG export needs cairosvg (pip install cairosvg) or rsvg-convert; SVGs are always written.
"""
import math, random, subprocess, os, shutil

INK = "#241726"
HEAD = "#fefbf6"                # Rick's face: ONE flat warm white (his cop: every cell of a 9x9 grid is #fefbf6)
HEAD_RIM = "#eee4ef"            # ... with a lilac band along the bottom and the back of the head (see head_fill)
HEAD_SHADE = "#e2dde6"          # (old shade, kept for anything that imports it)
LIGHT = math.radians(-135)      # light from upper-left; ink is thicker on the opposite side
# Rick's light (measured on his cop, the burglar and the ref crops): the ink is thickest at the lower BACK of the head
# and torso (147 deg on screen for a figure facing right, 0 = right, 90 = down) and thinnest at the upper facing side,
# and the lilac rim band sits on the same side. While character() draws, INK_DIR holds that screen angle (radians) and
# every ink_ring follows it; outside character() (None) ink_ring keeps the old LIGHT rule.
INK_DIR = None
FACE_DX = 0.0                   # face point, head widths toward the facing side (his features are centred: -0.01 W)
# his limbs (measured at the same head width W = 200 s): arms 0.057-0.065 W thick, a little thicker than his legs
# (0.052-0.057), hands solid ink balls 0.11-0.12 W across
ARM_W = 12.0                    # arm stroke (x s): 0.060 W (was 9.5 = 0.046 W, thinner than the legs)
HAND_R = 12.0                   # hand ball radius (x s): 0.12 W across (was 11 = 0.11)

def slipper(ax, ay, f, s, W, col="#4a78c8", tilt=0.0):
    """his dad's slippers (the couch shots): a rounded dome 0.55 W long and 0.30 W tall seen in 3/4, light blue with
    a lighter top, a dark opening where the ankle goes in, an ink outline. Drawn over the ankle at (ax, ay), toe
    toward the facing side f; tilt (radians, + = toe down) follows the foot in a walk"""
    Lw, Hh = 0.36*W, 0.19*W                           # on the feet: smaller than the couch close-up's (0.55 x 0.30, near
    x0 = ax - f*0.22*Lw                               # the camera); the heel sits just behind the ankle
    pts = []
    for i in range(41):                               # the dome: half an ellipse over a flat sole
        t = math.pi*i/40
        pts.append((x0 + f*(Lw/2)*(1 - math.cos(t)), ay + 3*s - Hh*math.sin(t)**0.8*(1 - 0.25*(i/40))))
    pts += [(x0 + f*Lw, ay + 4*s), (x0, ay + 4*s)]
    rot = f'transform="rotate({math.degrees(tilt)*f*0.6:.1f} {ax:.1f} {ay:.1f})"'
    hi = mix(col, "#ffffff", 0.35); lo = mix(col, INK, 0.35)
    gid = f"sl{int(ax*10)}{int(ay*10)}"
    d = poly(pts)
    out = f'<g {rot}><clipPath id="{gid}"><path d="{d}"/></clipPath><path d="{d}" fill="{col}"/>'
    out += (f'<g clip-path="url(#{gid})"><ellipse cx="{x0 + f*Lw*0.55:.1f}" cy="{ay - Hh*0.80:.1f}" rx="{Lw*0.34:.1f}" '
            f'ry="{Hh*0.22:.1f}" fill="{hi}"/>'
            f'<rect x="{min(x0, x0 + f*Lw) - 4*s:.1f}" y="{ay - 2*s:.1f}" width="{Lw + 8*s:.1f}" height="{8*s:.1f}" fill="{lo}"/></g>')
    # the opening at the heel: a dark oval the leg goes into
    out += (f'<ellipse cx="{x0 + f*Lw*0.22:.1f}" cy="{ay - Hh*0.62:.1f}" rx="{Lw*0.20:.1f}" ry="{Hh*0.18:.1f}" '
            f'fill="{mix(col, INK, 0.70)}"/>')
    out += f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{4.2*s:.1f}" stroke-linejoin="round"/></g>'
    return out

def shoe(ax, ay, f, s, W, col="#6b4128", tilt=0.0, sole=None, laces=False):
    """a cartoon shoe (Rick-style prop drawing: one chunky shape, flat colour, soft top light, ink outline): a round,
    slightly bulbous toe cap toward the facing side f, a low heel just behind the ankle, a flat sole strip. About
    0.30 W long and 0.13 W tall. Drawn over the ankle at (ax, ay); tilt (radians, + = toe down) follows a walk"""
    L, Hh = 0.34*W, 0.165*W
    x0 = ax - f*0.20*L                                 # heel just behind the ankle
    gy = ay + 4*s                                      # the ground line
    prof = [(0.00, 0.05), (-0.01, 0.50), (0.06, 0.82), (0.20, 0.94), (0.36, 0.90), (0.50, 0.78), (0.66, 0.74),
            (0.84, 0.70), (0.97, 0.52), (1.02, 0.26), (0.97, 0.04), (0.80, 0.00), (0.10, 0.00)]
    pts = catmull([(x0 + f*u*L, gy - v*Hh) for u, v in prof], 6)
    rot = f'transform="rotate({math.degrees(tilt)*f*0.6:.1f} {ax:.1f} {ay:.1f})"'
    d = poly(pts); gid = f"sh{int(ax*10)}{int(ay*10)}{int(L)}"
    hi = mix(col, "#ffffff", 0.32); lo = mix(col, INK, 0.38)
    sole = sole or mix(col, INK, 0.55)
    out = f'<g {rot}><clipPath id="{gid}"><path d="{d}"/></clipPath><path d="{d}" fill="{col}"/>'
    out += f'<g clip-path="url(#{gid})">'
    out += (f'<ellipse cx="{x0 + f*L*0.80:.1f}" cy="{gy - Hh*0.58:.1f}" rx="{L*0.16:.1f}" ry="{Hh*0.14:.1f}" '
            f'fill="{hi}" opacity="0.85"/>')                                  # soft light on the toe cap
    out += (f'<ellipse cx="{x0 + f*L*0.30:.1f}" cy="{gy - Hh*0.70:.1f}" rx="{L*0.22:.1f}" ry="{Hh*0.12:.1f}" '
            f'fill="{hi}" opacity="0.45"/>')
    out += f'<rect x="{min(x0, x0 + f*L) - 4*s:.1f}" y="{gy - Hh*0.24:.1f}" width="{L + 8*s:.1f}" height="{Hh*0.30:.1f}" fill="{sole}"/>'
    out += f'<rect x="{min(x0, x0 + f*L) - 4*s:.1f}" y="{gy - Hh*0.34:.1f}" width="{L + 8*s:.1f}" height="{Hh*0.10:.1f}" fill="{lo}" opacity="0.55"/>'
    if laces:                                                                # two short lace strokes, lines not dots
        for k, u in enumerate((0.42, 0.56)):
            xa, ya = x0 + f*u*L, gy - Hh*(0.86 - 0.12*k)
            out += (f'<path d="M {xa - f*L*0.05:.1f} {ya:.1f} L {xa + f*L*0.06:.1f} {ya + Hh*0.06:.1f}" stroke="{mix(col, "#ffffff", 0.7)}" '
                    f'stroke-width="{2.6*s:.1f}" stroke-linecap="round"/>')
    out += '</g>'
    out += f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{4.2*s:.1f}" stroke-linejoin="round"/></g>'
    return out

def rim_dir(f, rim_side=None):
    """screen angle (radians) of the thick ink / lilac rim: the lower back (rim_side = -f) unless a shot overrides it"""
    side = -f if rim_side is None else rim_side
    return math.radians(147 if side < 0 else 33)

# ---------- geometry helpers ----------
def catmull(ctrl, per=24):
    """Closed Catmull-Rom spline through ctrl points."""
    n = len(ctrl); out = []
    for i in range(n):
        p0, p1, p2, p3 = ctrl[i-1], ctrl[i], ctrl[(i+1) % n], ctrl[(i+2) % n]
        for k in range(per):
            t = k / per; t2, t3 = t*t, t*t*t
            x = 0.5*((2*p1[0]) + (-p0[0]+p2[0])*t + (2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2 + (-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3)
            y = 0.5*((2*p1[1]) + (-p0[1]+p2[1])*t + (2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2 + (-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)
            out.append((x, y))
    return out

def wobble(pts, amp, seed):
    """Low-frequency hand wobble along the normal."""
    rnd = random.Random(seed)
    ph = [rnd.uniform(0, 6.28) for _ in range(3)]
    n = len(pts); cx = sum(p[0] for p in pts)/n; cy = sum(p[1] for p in pts)/n
    out = []
    for i, (x, y) in enumerate(pts):
        u = i / n * 2 * math.pi
        k = amp * (0.6*math.sin(3*u+ph[0]) + 0.3*math.sin(5*u+ph[1]) + 0.15*math.sin(9*u+ph[2]))
        dx, dy = x-cx, y-cy; d = math.hypot(dx, dy) or 1
        out.append((x + dx/d*k, y + dy/d*k))
    return out

def poly(pts):
    return "M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in pts) + " Z"

def ink_ring(pts, w0, var=0.45, thick=None):
    """Variable-width outline as a filled ring: w0*(1 + var*cos(normal - thick)), thickest where the outward normal
    points at `thick` (screen radians); default: INK_DIR while a character is drawn, else the side away from LIGHT."""
    n = len(pts); outer, inner = [], []
    th = thick if thick is not None else (INK_DIR if INK_DIR is not None else LIGHT + math.pi)
    for i in range(n):
        x0, y0 = pts[i-1]; x1, y1 = pts[i]; x2, y2 = pts[(i+1) % n]
        tx, ty = x2-x0, y2-y0; L = math.hypot(tx, ty) or 1
        nx, ny = ty/L, -tx/L                       # outward normal for clockwise (screen) order
        ang = math.atan2(ny, nx)
        w = w0 * (1 + var*math.cos(ang - th))
        outer.append((x1 + nx*w*0.55, y1 + ny*w*0.55))
        inner.append((x1 - nx*w*0.45, y1 - ny*w*0.45))
    return (f'<path d="{poly(outer)} {poly(inner[::-1])}" fill="{INK}" fill-rule="evenodd"/>')

def tapered(p0, p1, p2, w, s):
    """A tapered brush stroke along a quadratic curve (for brows, lids, mouths)."""
    left, right = [], []
    N = 16
    for i in range(N+1):
        t = i/N
        x = (1-t)**2*p0[0] + 2*(1-t)*t*p1[0] + t*t*p2[0]
        y = (1-t)**2*p0[1] + 2*(1-t)*t*p1[1] + t*t*p2[1]
        dx = 2*(1-t)*(p1[0]-p0[0]) + 2*t*(p2[0]-p1[0])
        dy = 2*(1-t)*(p1[1]-p0[1]) + 2*t*(p2[1]-p1[1])
        L = math.hypot(dx, dy) or 1
        nx, ny = -dy/L, dx/L
        ww = w*s*(0.35 + 0.65*math.sin(math.pi*t)) / 2
        left.append((x+nx*ww, y+ny*ww)); right.append((x-nx*ww, y-ny*ww))
    return f'<path d="{poly(left + right[::-1])}" fill="{INK}"/>'

# ---------- body parts ----------
# Rick's cop's head outline (oar.jpg, his head 627 px wide), as the radius of the ink ring's centre line in head widths:
# a 5-harmonic fit to his visible contour (rms 0.0025 W) with the crown taken from the conic through it. Against our
# old bean: no cheek bulge on the facing side, the chin's lowest point 0.07 W toward the BACK, a fuller back-bottom
# with a flat diagonal facet at 140-160 deg, upper sides tucked in, a round crown (H/W 0.956).
HEAD_R = (0.4846, -0.0110, 0.0119, 0.0096, -0.0008, 0.0050, -0.0017, 0.0021, 0.0031, -0.0019, -0.0040)

def head_r(t, f=1):
    """ring radius / W at screen angle t (0 = right, pi/2 = down) for a head facing f"""
    tm = t if f > 0 else math.pi - t
    return HEAD_R[0] + sum(HEAD_R[2*k-1]*math.cos(k*tm) + HEAD_R[2*k]*math.sin(k*tm) for k in range(1, 6))

def head_shape(cx, cy, W, f, seed):
    """Rick's head (see HEAD_R): 200 points of the ink ring's centre line, clockwise on screen, hand wobble 0.004 W.
    f = +1 facing viewer's right, -1 facing left."""
    pts = []
    for i in range(200):
        t = 2*math.pi*i/200                       # 0 = right, pi/2 = down (screen coords)
        r = head_r(t, f)*W
        pts.append((cx + r*math.cos(t), cy + r*math.sin(t)))
    return wobble(pts, W*0.004, seed)

def head_fill(cx, cy, W, f, gid, skin=None, rim_side=None):
    """Rick's head shading as one radial gradient (fitted on his cop, mean error 0.3 G levels): a flat warm white
    inside a circle of radius 0.461 W centred 0.083 W toward the lit side and 0.058 W up, lilac outside it, with a soft
    edge (sigma 0.0176 W). The band shows only at the bottom and the back (0.12 W wide at the lower back, nothing on
    top or on the facing side). skin = another core colour (the band is the same lilac shift of it)."""
    side = -f if rim_side is None else rim_side
    core = skin or HEAD
    rim = mix(core, "#9362c7", 0.15) if skin else HEAD_RIM          # #fefbf6 -> #eee4ef is a 0.15 mix toward #9362c7
    gx, gy = cx - side*0.083*W, cy - 0.058*W
    R, sg = 0.461*W, 0.0176*W
    rg = R + 2.2*sg
    stops = "".join(f'<stop offset="{d/rg:.4f}" stop-color="{mix(core, rim, t)}"/>'
                    for d, t in ((R - 2*sg, 0.023), (R - sg, 0.159), (R, 0.5), (R + sg, 0.841), (R + 2*sg, 0.977)))
    return (f'<radialGradient id="{gid}" gradientUnits="userSpaceOnUse" cx="{gx:.1f}" cy="{gy:.1f}" r="{rg:.1f}">'
            f'<stop offset="0" stop-color="{core}"/>{stops}<stop offset="1" stop-color="{rim}"/></radialGradient>')

def cloth_tones(col):
    """Rick's shirt bands for any cloth colour (his cop: rim #467ae5 / base #1c4ba3 / shadow #0d2b67): the lit rim is
    the same hue with S x0.83 and V x1.40, the shadow S x1.05 and V x0.63"""
    import colorsys
    r, g, b = (int(col[i:i+2], 16)/255 for i in (1, 3, 5))
    h, s_, v = colorsys.rgb_to_hsv(r, g, b)
    def hsv(ks, kv):
        rr, gg, bb = colorsys.hsv_to_rgb(h, min(1.0, s_*ks), min(1.0, v*kv))
        return "#" + "".join(f"{round(c*255):02x}" for c in (rr, gg, bb))
    return hsv(0.83, 1.40), col, hsv(1.05, 0.63)

# Rick's Clips bodies are SKINNY: measured on their frames, the torso is a tall straight-sided pill about 0.6-0.7 of
# the head's width and about one head-width tall. The first table here (regular = 0.82 W, chubby 1.3x) drew torsos
# as wide as the head, which the user called fat. Even "chubby" stays well under the head's width.
BUILDS = {
    # w multiplies the base torso width (0.82 of the head), h the base torso height (1.07 head widths), legs the base
    # legs (1.44 head widths). Measured on their full figures: torso ~0.7 of the head wide and ~1 head tall, legs
    # ~1.1 heads, ~3 head widths in all (the user: ours were "too thin" and "a bit too tall" at w .64 / legs 1.0).
    "thin":    dict(w=0.76, h=1.04, legs=0.80, egg=0.00),
    "regular": dict(w=0.88, h=0.94, legs=0.76, egg=0.00),
    "chubby":  dict(w=1.00, h=0.96, legs=0.72, egg=0.06),
    "stocky":  dict(w=0.95, h=0.88, legs=0.74, egg=0.02),
}

def bean_shape(cx, top, w, h, f, seed, egg=0.0):
    # a pill, like theirs: round shoulders that reach full width early, nearly straight sides, a round bottom
    # (the first shape bulged at the belly and narrowed at the shoulders: a pear, which reads fat)
    ctrl = [( 0.00, 0.00), ( 0.38, 0.04), ( 0.49, 0.22), ( 0.51, 0.55), ( 0.47, 0.88),
            ( 0.05, 1.00), (-0.42, 0.93), (-0.50, 0.58), (-0.48, 0.22), (-0.34, 0.04)]
    # egg > 0: narrower shoulders, fuller belly
    pts = [(cx + x*w*(1 - egg*(1-y)*0.9 + egg*0.35*math.sin(math.pi*y))*f + f*(y-0.5)*w*-0.06, top + y*h) for x, y in ctrl]   # slight lean
    if f < 0: pts = pts[::-1]
    return wobble(catmull(pts), w*0.012, seed)

def stroke(d, s, w=8, color=INK):
    return f'<path d="{d}" stroke="{color}" stroke-width="{w*s}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'

def hand_line(d, amp, seed):
    """a limb path (M / L / Q only) redrawn as a hand line: sampled every few px and pushed off its course by a slow
    wobble of +-amp px along the normal (Rick's limbs are drawn by hand, never perfect vector curves)"""
    tok = re.findall(r"[MLQ]|-?\d+\.?\d*", d); pts = []; i = 0; cur = None
    while i < len(tok):
        c = tok[i]
        if c == "M": cur = (float(tok[i+1]), float(tok[i+2])); pts.append(cur); i += 3
        elif c == "L":
            p1 = (float(tok[i+1]), float(tok[i+2])); n = max(2, int(math.dist(cur, p1)/6))
            pts += [(cur[0] + (p1[0]-cur[0])*k/n, cur[1] + (p1[1]-cur[1])*k/n) for k in range(1, n+1)]; cur = p1; i += 3
        elif c == "Q":
            q, p1 = (float(tok[i+1]), float(tok[i+2])), (float(tok[i+3]), float(tok[i+4]))
            n = max(3, int((math.dist(cur, q) + math.dist(q, p1))/6))
            for k in range(1, n+1):
                t = k/n; pts.append(((1-t)**2*cur[0] + 2*(1-t)*t*q[0] + t*t*p1[0], (1-t)**2*cur[1] + 2*(1-t)*t*q[1] + t*t*p1[1]))
            cur = p1; i += 5
        else: i += 1
    rnd = random.Random(seed); ph = [rnd.uniform(0, 6.28) for _ in range(2)]
    L = 0.0; out = []
    for j, (x, y) in enumerate(pts):
        a, b = pts[max(0, j-1)], pts[min(len(pts)-1, j+1)]
        tx, ty = b[0]-a[0], b[1]-a[1]; tl = math.hypot(tx, ty) or 1
        if j: L += math.dist(pts[j-1], (x, y))
        k = amp*(0.7*math.sin(L/38 + ph[0]) + 0.3*math.sin(L/13 + ph[1]))
        out.append((x - ty/tl*k, y + tx/tl*k))
    return "M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in out)

def mix(c1, c2, t):
    a = [int(c1[i:i+2], 16) for i in (1, 3, 5)]; b = [int(c2[i:i+2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(a[i]+(b[i]-a[i])*t):02x}" for i in range(3))

def round_eye(x, y, s, look=(2, 1), r=18):
    """Big white eye with an ink ring and a dark pupil (for surprised / excited looks)."""
    return (f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r*s:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="{4.5*s:.1f}"/>'
            f'<circle cx="{x+look[0]*s:.1f}" cy="{y+look[1]*s:.1f}" r="{6.5*s:.1f}" fill="{INK}"/>')

def mitten(px, py, ex, ey, s, side):
    """Small dark mitten hand at (ex, ey), pointing away from (px, py), with a thumb nub."""
    ang = math.degrees(math.atan2(ey-py, ex-px))
    return (f'<g transform="translate({ex:.1f} {ey:.1f}) rotate({ang:.1f})">'
            f'<ellipse cx="{3*s:.1f}" cy="0" rx="{9*s:.1f}" ry="{7*s:.1f}" fill="{INK}"/>'
            f'<ellipse cx="{1*s:.1f}" cy="{-side*7*s:.1f}" rx="{4*s:.1f}" ry="{3.2*s:.1f}" fill="{INK}"/></g>')

def speckle(x0, y0, w, h, seed, n, s, colors):
    """Fine painted grain: tiny low-opacity dots (pure SVG, renders anywhere)."""
    rnd = random.Random(seed); out = []
    for _ in range(n):
        x = x0 + rnd.random()*w; y = y0 + rnd.random()*h
        col, op = rnd.choice(colors)
        out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rnd.uniform(0.6, 1.5)*s:.2f}" fill="{col}" opacity="{op}"/>')
    return "".join(out)

def weave(x0, y0, w, h, s, col):
    """Faint diagonal fabric hatching."""
    out = []; step = 7*s; i = 0
    x = x0 - h
    while x < x0 + w:
        out.append(f'<path d="M {x:.1f} {y0+h:.1f} L {x+h*0.6:.1f} {y0:.1f}" stroke="{col}" stroke-width="{0.9*s:.2f}" opacity="0.10"/>')
        x += step; i += 1
    return "".join(out)

# ---------- character ----------
# Rick's Clips clothes are flat colour with a soft gradient and shadow: no hem stitch, grain or weave
# (the user: "rick's detail on things isn't that detailed"). Set True for the old textured look.
FABRIC = False

def character(c, ox, oy):
    """draw a figure; every ink ring inside it is thickest at the lower back (INK_DIR, see rim_dir); c["rim_side"]
    (-1 screen-left, +1 screen-right) moves the thick ink and the head's lilac rim to the other side for a shot"""
    global INK_DIR
    keep = INK_DIR
    INK_DIR = rim_dir(c.get("face_dir", 1), c.get("rim_side"))
    try:
        return _character(c, ox, oy)
    finally:
        INK_DIR = keep

def _character(c, ox, oy):
    s = c.get("scale", 1.0); f = c.get("face_dir", 1)
    W = 200*s; H = 0.93*W
    kid = c.get("kid", False)
    torso_h = (1.0 if kid else 1.15)*H
    legs = (0.95 if kid else 1.55)*H
    torso_w = (0.80 if kid else 0.82)*W
    base_tw = torso_w
    # body type: thin (tall, narrow), regular, chubby (wide round belly), plus optional height tweak
    build = BUILDS[c.get("build", "regular")]
    torso_w *= build["w"]; torso_h *= build["h"]; legs *= build["legs"] * c.get("leg_len", 1.0)
    egg = build["egg"]
    arm_k = torso_w / base_tw              # arm poses stretch with the torso width
    seed = c["seed"]
    g = []
    rest_hip = oy - legs
    # a walk frame lowers the whole upper body (the legs never stretch: when they spread, the hip comes down)
    hip_y = rest_hip + c.get("hip_drop", 0.0)*s
    torso_top = hip_y - torso_h + 8*s
    head_cy = torso_top - H*0.5 + 16*s
    cx = ox

    # Rick draws no ground shadow in most shots (none in 37 of 60 judged, and in his interiors and night scenes):
    # the two grey ovals under the feet are off unless a figure asks for them
    if c.get("ground_shadow", False):
        g.append(f'<ellipse cx="{cx+10*s}" cy="{oy+4*s}" rx="{80*s}" ry="{12*s}" fill="#2a1d3a" opacity="0.10"/>'
                 f'<ellipse cx="{cx+4*s}" cy="{oy+2*s}" rx="{48*s}" ry="{7*s}" fill="#2a1d3a" opacity="0.22"/>')

    # legs: his stick legs, straight (at most 0.02 W of bow), 0.30 W apart at the hem spreading to ~0.37 W at the
    # ankles, each ending in a short ink foot tick (0.10-0.16 W) angled 10-20 deg below the horizontal. A leg keeps
    # its length: when the foot comes closer to the hip (a lifted foot in a walk) the knee bends FORWARD by just as
    # much as the length needs (a scissoring stick leg). Optional per leg: legs = {"near"/"far": dict(dx, lift, toe_a)}
    # in px at scale 1 (dx along the facing way, lift above the ground) and the foot angle in degrees (+ = toe down).
    pants = c.get("pants", INK)
    toe_len = c.get("toe", 24)
    for side in (-f, f):                      # far leg first, near leg on top
        dark = mix(pants, INK, 0.65)
        near = side == f
        col = mix(dark, "#ffffff", c.get("far_leg_light", 0.18)) if not near else dark
        hx = cx + side*torso_w*c.get("hip", 0.20)        # hips sit wide under the torso
        h0y = hip_y - 10*s
        ax0 = cx + side*torso_w*c.get("ankle", 0.21)     # Rick's legs: near parallel, a hint of A-stance
        ay0 = oy - (4 if c.get("hook_feet") else 1)*s     # the round stick end stands on the ground line
        L = math.hypot(ax0 - hx, ay0 - (rest_hip - 10*s))   # the leg's length (standing)
        lp = c.get("legs", {}).get("near" if near else "far")
        # (old option) stride = {"near": (dx, lift)} in px at scale 1
        st = c.get("stride", {}).get("near" if near else "far", (0, 0))
        dx, lift = (lp["dx"], lp["lift"]) if lp else st
        ax, ay = ax0 + f*dx*s, ay0 - lift*s
        d = math.hypot(ax - hx, ay - h0y)
        mx, my = (hx + ax)/2, (h0y + ay)/2
        ux, uy = (ax - hx)/(d or 1), (ay - h0y)/(d or 1)  # hip -> ankle
        nx, ny = -uy, ux                                 # perpendicular ...
        if nx*f < 0: nx, ny = -nx, -ny                   # ... pointing forward (the knee bends forward)
        bend = math.sqrt(max(0.0, L*L - d*d))/2 if d < L else 0.0
        bend = max(bend, c.get("knee_bow", 2.5)*s)       # a straight stick keeps a hint of a knee (<= 0.02 W)
        kx, ky = mx + nx*bend, my + ny*bend
        # one smooth curve that passes through the knee (control = 2*knee - midpoint of hip/ankle)
        qx, qy = 2*kx - mx, 2*ky - my
        # the foot: a short tick toward the facing side, the near one a little longer (3/4 view)
        ta = math.radians(lp["toe_a"] if lp and "toe_a" in lp else (15 if near else 22))
        tl = toe_len*(1.0 if near else 0.86)*s
        tx, ty = ax + f*tl*math.cos(ta), ay + tl*math.sin(ta)
        # his foot: no shoe, the stick leg just bends forward into a short foot with a smooth heel curve (no corner)
        # his foot (no shoe): the stick leg's last stretch curves forward and touches the ground a little in front of
        # the leg line, like a soft hook - no flat foot, no corner. The leg stops 0.5 toe-lengths above the ground.
        # Rick's legs (his frames, S_bodyzoom): straight thick dark sticks that stand flat on the floor - no hook, no
        # foot tick; the hook foot is kept only for a figure that asks for it (hook_feet)
        hook = c.get("hook_feet", False) and not (c.get("slippers") or c.get("shoes"))
        r = 0.50*tl if hook else 0.0
        cosa = math.cos(ta - math.radians(15 if near else 22))      # a walk's toe angle turns the hook with the foot
        foot = (f" Q {ax + f*0.5*s:.1f} {ay + 2*s:.1f} {ax + f*0.62*tl*cosa:.1f} {ay + 3*s - 0.62*tl*(1-cosa):.1f}") if hook else ""
        if c.get("rick_feet"):
            # Rick's railroad cast (his frames at 2x): thin stick legs that leave the torso close together, spread a
            # little to the ankles, and turn forward through a round heel into a short flat foot on the floor (about
            # 0.19 head widths, the far one shorter); in a walk the foot tilts with the step (toe_a)
            lw = c.get("leg_w", 10.5)*s
            fl = c.get("foot_len", 0.19)*W*(1.0 if near else 0.84)
            rr = c.get("heel_r", 1.2)*lw
            yg = ay0 - 0.5*lw + 1*s                              # the stroke's bottom edge sits on the ground line
            phi = ta - math.radians(15 if near else 22) + math.radians(c.get("toe_down", 3))
            ay = yg - rr - lift*s
            hxf, hyf = ax + f*rr, ay + rr                        # where the heel curve meets the foot
            ex, ey = hxf + f*(fl - rr)*math.cos(phi), hyf + (fl - rr)*math.sin(phi)
            # the standing leg is as long as hip -> standing ankle: a standing figure keeps only the knee_bow hint,
            # a step bends the knee just as much as it needs
            L = math.hypot(ax0 - hx, (yg - rr) - (rest_hip - 10*s))
            d = math.hypot(ax - hx, ay - h0y); mx, my = (hx + ax)/2, (h0y + ay)/2
            ux, uy = (ax - hx)/(d or 1), (ay - h0y)/(d or 1); nx, ny = -uy, ux
            if nx*f < 0: nx, ny = -nx, -ny
            bend = max(math.sqrt(max(0.0, L*L - d*d))/2 if d < L else 0.0, c.get("knee_bow", 2.5)*s)
            kx, ky = mx + nx*bend, my + ny*bend; qx, qy = 2*kx - mx, 2*ky - my
            foot = f" Q {ax:.1f} {hyf:.1f} {hxf:.1f} {hyf:.1f} L {ex:.1f} {ey:.1f}"
            r = 0.0
        g.append(stroke(hand_line(f"M {hx:.1f} {h0y:.1f} Q {qx:.1f} {qy - r*0.5:.1f} {ax:.1f} {ay - r:.1f}{foot}", (1.3 if hook else 0.35)*s, seed + int(hx)), s, c.get("leg_w", 10.5), col))
        if c.get("slippers"):                            # his dad's slippers (pyjamas at night)
            g.append(slipper(ax, ay, f, s, W, c["slippers"], ta if lp else 0.0))
        elif c.get("shoes"):
            sc = c["shoes"]
            g.append(shoe(ax, ay, f, s, W*(1.0 if near else 0.94), sc["col"], ta - math.radians(15 if near else 22) if lp else 0.0,
                          sc.get("sole"), sc.get("laces", False)))
        if near and c.get("leg_shine", True):
            g.append(stroke(f"M {hx-2*s:.1f} {h0y+20*s:.1f} Q {qx-2*s:.1f} {qy:.1f} {ax-2*s:.1f} {ay-30*s:.1f}", s, 2, mix(col, "#ffffff", 0.35)))

    # shorts (optional)
    if c.get("shorts"):
        for sh in shorts_shapes(cx, hip_y, torso_w, legs, f, s, seed+31):
            g.append(f'<path d="{poly(sh)}" fill="{c["shorts"]}"/>' + ink_ring(sh, 6*s, 0.4))

    # skirt / dress hem (optional)
    if c.get("skirt"):
        sk = skirt_shape(cx, torso_top + torso_h*0.80, torso_w*0.78, torso_h*0.36, f, seed+21)
        skc = c["skirt"]
        g.append(f'<path d="{poly(sk)}" fill="{skc}"/>')
        g.append(f'<clipPath id="sk{c["id"]}"><path d="{poly(sk)}"/></clipPath><g clip-path="url(#sk{c["id"]})">'
                 + "".join(f'<path d="M {cx + k*torso_w*0.18:.1f} {torso_top+torso_h*0.8:.1f} L {cx + k*torso_w*0.26:.1f} {torso_top+torso_h*1.2:.1f}" stroke="{mix(skc, INK, 0.3)}" stroke-width="{2.4*s:.1f}" opacity="0.6"/>' for k in (-2, -1, 0, 1, 2))
                 + f'<ellipse cx="{cx+torso_w*0.5}" cy="{torso_top+torso_h*1.0}" rx="{torso_w*0.35}" ry="{torso_h*0.4}" fill="#1b1030" opacity="0.15"/></g>')
        g.append(ink_ring(sk, 8*s, 0.5))

    # torso
    tp = bean_shape(cx, torso_top, torso_w, torso_h, f, seed+1, egg)
    tpath = poly(tp); cid = f"tc{c['id']}"
    g.append(f'<clipPath id="{cid}"><path d="{tpath}"/></clipPath>')
    tc = c["torso"]; gid = f"tg{c['id']}"
    # Rick's shirt (his cop, measured across the widest row): three flat bands across, lit from the BACK side (the
    # side of the thick ink): a light rim (u 0-.07), the base (u .16-.57), the shadow half (u .75-1), short ramps
    # between; no vertical change, no shadow from the head, no darker hem
    rim, base, shade = cloth_tones(tc)
    back_left = INK_DIR is not None and math.cos(INK_DIR) < 0
    xa, xb = ("0", "1") if back_left else ("1", "0")
    g.append(f'<defs><linearGradient id="{gid}" x1="{xa}" y1="0" x2="{xb}" y2="0">'
             + "".join(f'<stop offset="{o}" stop-color="{col}"/>' for o, col in
                       ((0, rim), (0.07, rim), (0.16, base), (0.57, base), (0.75, shade), (1, shade)))
             + '</linearGradient></defs>')
    g.append(f'<path d="{tpath}" fill="url(#{gid})"/>')
    g.append(f'<g clip-path="url(#{cid})">'
             + c.get("torso_extra", lambda *a: "")(cx, torso_top, torso_w, torso_h, s) +
             (f'<path d="M {cx-torso_w*0.6} {torso_top+torso_h*0.86} Q {cx} {torso_top+torso_h*0.90} {cx+torso_w*0.6} {torso_top+torso_h*0.86}" '
              f'stroke="#1b1030" stroke-width="{2.4*s}" stroke-dasharray="{9*s} {6*s}" fill="none" opacity="0.35"/>'
              + speckle(cx-torso_w*0.6, torso_top, torso_w*1.2, torso_h, seed+5, int(260*s), s, [("#000000", 0.10), ("#ffffff", 0.12)])
              + weave(cx-torso_w*0.6, torso_top, torso_w*1.2, torso_h, s, mix(tc, "#1b1030", 0.4)) if FABRIC else "") +
             '</g>')
    # his torso line: 0.057 W on the back side, 0.018 W on the facing side
    g.append(ink_ring(tp, 7.4*s, 0.55))
    # his gloss: one thin white curved line (0.012 W, ~60 %) just inside the outline at the shoulder of the dark
    # (facing) side, the rim light of his cop's shirt
    if c.get("gloss", True):
        rs = -1 if back_left else 1                     # the rim (lit) side: the gloss sits there, never on the shadow side
        pts = [p for p in tp if (p[0] - cx)*rs > 0 and torso_top + 0.10*torso_h < p[1] < torso_top + 0.42*torso_h]
        if len(pts) > 3:
            pts.sort(key=lambda p: p[1])
            ins = [(x - rs*0.032*W, y) for x, y in pts]
            g.append(f'<g clip-path="url(#{cid})">' + stroke("M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in ins), s, 0.012*200,
                                                           "#ffffff").replace('fill="none"', 'fill="none" opacity="0.55"') + '</g>')

    # arms: start ON the torso outline at the shoulder, upper arm runs down the side,
    # forearm can come across the front; round ball hands. His arms are 0.057-0.065 W thick (a little thicker than
    # his legs, 0.052), his hands solid ink balls 0.11-0.12 W across
    sh_t = 0.15
    for side in (-1, 1):
        arms = c.get("arms", {})
        pose = arms.get("near" if side == f else "far", arms.get("both", ((0.40, 0.50), (0.44, 0.95))))
        (exr, eyr), (hxr, hyr) = pose
        sy = torso_top + sh_t*torso_h
        # x of the torso outline on this side at shoulder height
        cand = [p for p in tp if (p[0]-cx)*side > 0]
        sx = min(cand, key=lambda p: abs(p[1]-sy))[0] - side*2*s
        k_e = max(arm_k, 1.0) if hyr < 0 else arm_k            # raised arms keep their reach
        elx, ely = cx + side*exr*W*k_e, torso_top + eyr*torso_h
        hx, hy = cx + side*hxr*W*(k_e if hxr > 0.3 else 1.0), torso_top + hyr*torso_h
        # soft elbow: curve from the shoulder, using the elbow as the bend's control point
        m1x, m1y = (sx+elx)/2 + side*3*s, (sy+ely)/2
        m2x, m2y = (elx+hx)/2, (ely+hy)/2
        g.append(stroke(hand_line(f"M {sx:.1f} {sy:.1f} L {m1x:.1f} {m1y:.1f} Q {elx:.1f} {ely:.1f} {m2x:.1f} {m2y:.1f} L {hx:.1f} {hy:.1f}", 1.1*s, seed + 7*side), s, ARM_W))
        g.append(f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{HAND_R*s:.1f}" fill="{INK}"/>')
        c.setdefault("_hands", {})["near" if side == f else "far"] = (hx, hy)

    # back hair / hat back (drawn behind head)
    if "behind" in c: g.append(c["behind"](cx, head_cy, W, H, s, f))

    # head: Rick's outline, his flat white with the lilac rim band, his ink (0.017 W on the upper facing side,
    # 0.065 W at the lower back)
    hp = head_shape(cx, head_cy, W, f, seed)
    hpath = poly(hp); rg = f"hg{c['id']}"
    g.append(f'<defs>{head_fill(cx, head_cy, W, f, rg, c.get("skin"), c.get("rim_side"))}</defs>')
    g.append(f'<path d="{hpath}" fill="url(#{rg})"/>')
    g.append(ink_ring(hp, 8.16*s, 0.59))

    # face: his features are centred on the head (FACE_DX)
    fx = cx + f*W*FACE_DX; ey = head_cy + H*0.08
    g.append(c["face"](fx, ey, W, H, s, f))
    if "hat" in c: g.append(c["hat"](cx, head_cy, W, H, s, f, hp))
    # props held in the hands (drawn last, over everything)
    if "prop" in c: g.append(c["prop"](c["_hands"], s, f))
    return "\n".join(g)

# ---------- faces ----------
def lidded_eye(x, y, s, out_dir=1, color="#2a1a20"):
    """Dark oval eye hanging under a thick, flat lid line (stern, unimpressed look).
    out_dir = +1 if the outer corner is to the right."""
    rx, ry = 10*s, 15*s
    ly = y - ry*0.5                                # the lid cuts off the top of the eye
    cid = f"lid{int(x*10)}{int(y*10)}"
    out = (f'<clipPath id="{cid}"><rect x="{x-rx*2:.1f}" y="{ly:.1f}" width="{rx*4:.1f}" height="{ry*3:.1f}"/></clipPath>'
           f'<g clip-path="url(#{cid})"><ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{color}"/></g>')
    # lid: wider than the eye, shifted a little outward, outer end dips slightly
    x0, x1 = x - out_dir*14*s, x + out_dir*21*s
    out += (f'<path d="M {x0:.1f} {ly:.1f} Q {(x0+x1)/2:.1f} {ly-1.5*s:.1f} {x1:.1f} {ly+1.5*s:.1f}" stroke="{INK}" '
            f'stroke-width="{7*s:.1f}" stroke-linecap="round" fill="none"/>')
    return out

def eye(x, y, s, lid=0.0, r=(10, 9)):
    out = f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{r[0]*s*1.15}" ry="{r[1]*s*1.15}" fill="{INK}"/>'
    if lid > 0:   # heavy lid: cover the top, then a lid line
        ly = y - r[1]*s + lid*2*r[1]*s
        out += f'<rect x="{x-14*s:.1f}" y="{y-18*s:.1f}" width="{28*s}" height="{ly-(y-18*s):.1f}" fill="{HEAD}"/>'
        out += f'<path d="M {x-12*s:.1f} {ly:.1f} Q {x:.1f} {ly-3*s:.1f} {x+12*s:.1f} {ly+1*s:.1f}" stroke="{INK}" stroke-width="{4.5*s}" stroke-linecap="round" fill="none"/>'
    return out

def farmer_face(x, y, W, H, s, f):
    ex = W*0.125
    out = lidded_eye(x-ex, y+10*s, s, -1) + lidded_eye(x+ex, y+10*s, s, 1)
    my = y + H*0.24
    out += (f'<ellipse cx="{x:.1f}" cy="{my:.1f}" rx="{9*s:.1f}" ry="{4.2*s:.1f}" transform="rotate({8*f} {x:.1f} {my:.1f})" fill="#2a1a20"/>')  # small mouth
    # wheat stalk chewed in the corner of the mouth
    sx, sy = x + f*8*s, my - 1*s
    tx, ty = x + f*W*0.36, my - H*0.17
    out += stroke(f"M {sx} {sy} Q {(sx+tx)/2} {(sy+ty)/2+4*s} {tx} {ty}", s, 5)
    out += f'<path d="M {sx} {sy} Q {(sx+tx)/2} {(sy+ty)/2+4*s} {tx} {ty}" stroke="#e9c766" stroke-width="{2.2*s}" fill="none" stroke-linecap="round"/>'
    ang = math.atan2(ty-sy, tx-sx)
    for k in range(3):                                   # a few small grains at the tip
        t = 0.72 + k*0.11
        gx = sx + (tx-sx)*t; gy = sy + (ty-sy)*t + 4*s*4*t*(1-t)
        for side in (-1, 1):
            a2 = ang + side*0.6
            px, py = gx + math.cos(a2)*4.5*s, gy + math.sin(a2)*4.5*s
            out += (f'<ellipse cx="{px:.1f}" cy="{py:.1f}" rx="{4*s}" ry="{2.2*s}" transform="rotate({math.degrees(a2):.1f} {px:.1f} {py:.1f})" '
                    f'fill="#efcf73" stroke="{INK}" stroke-width="{1.6*s}"/>')
    out += (f'<ellipse cx="{tx+math.cos(ang)*3*s:.1f}" cy="{ty+math.sin(ang)*3*s:.1f}" rx="{4.5*s}" ry="{2.4*s}" '
            f'transform="rotate({math.degrees(ang):.1f} {tx+math.cos(ang)*3*s:.1f} {ty+math.sin(ang)*3*s:.1f})" fill="#efcf73" stroke="{INK}" stroke-width="{1.6*s}"/>')
    return out

def teacher_face(x, y, W, H, s, f):
    ex = W*0.13
    out = eye(x-ex, y, s, r=(7, 9)) + eye(x+ex, y, s, r=(7, 9))
    for side in (-1, 1):
        out += f'<ellipse cx="{x+side*ex:.1f}" cy="{y:.1f}" rx="{22*s}" ry="{21*s}" fill="#fff" fill-opacity="0.12" stroke="{INK}" stroke-width="{5*s}"/>'
    out += stroke(f"M {x-ex+22*s} {y-2*s} Q {x} {y-9*s} {x+ex-22*s} {y-2*s}", s, 4.5)
    out += tapered((x-ex-20*s, y-30*s), (x-ex-2*s, y-46*s), (x-ex+16*s, y-32*s), 10, 1)   # raised skeptical brow
    out += tapered((x+ex-16*s, y-29*s), (x+ex, y-31*s), (x+ex+20*s, y-27*s), 10, 1)
    out += tapered((x-14*s, y+H*0.25), (x+2*s, y+H*0.30), (x+20*s, y+H*0.21), 7, 1)      # smug smirk
    return out

def kid_face(x, y, W, H, s, f):
    ex = W*0.12
    out = eye(x-ex, y+2*s, s, r=(7, 10)) + eye(x+ex, y+2*s, s, r=(7, 10))
    out += tapered((x-ex-14*s, y-22*s), (x-ex, y-34*s), (x-ex+14*s, y-24*s), 8, 1)
    out += tapered((x+ex-14*s, y-24*s), (x+ex, y-34*s), (x+ex+14*s, y-22*s), 8, 1)
    my = y + H*0.2
    out += (f'<path d="M {x-15*s} {my} Q {x} {my-4*s} {x+15*s} {my} Q {x+12*s} {my+26*s} {x} {my+26*s} Q {x-12*s} {my+26*s} {x-15*s} {my} Z" '
            f'fill="#5a2232" stroke="{INK}" stroke-width="{5*s}" stroke-linejoin="round"/>')
    out += f'<ellipse cx="{x}" cy="{my+19*s}" rx="{7*s}" ry="{4*s}" fill="#d9707a"/>'
    return out

def strand_tuft(cx, cy, W, H, s, side, color, dark, n=3, length=1.0):
    """Chunky hair strands (like the reference): pointed flame shapes with a dark split line and dot texture."""
    out = ""
    for i in range(n):
        bx = cx + side*i*10*s; by = cy + i*12*s
        tip = (bx + side*(26+6*i)*s*length, by + (10 + 4*i)*s)
        pts = [(bx - side*4*s, by - 8*s), (bx + side*14*s*length, by - 6*s), tip, (bx + side*6*s, by + 10*s)]
        pts = catmull(pts if side > 0 else pts[::-1], 8)
        out += f'<path d="{poly(pts)}" fill="{color}"/>' + ink_ring(pts, 3.5*s, 0.3)
        out += stroke(f"M {bx+side*4*s} {by} Q {bx+side*12*s} {by+2*s} {tip[0]-side*6*s} {tip[1]-2*s}", s, 1.8, dark)
        out += f'<circle cx="{bx+side*10*s:.1f}" cy="{by+3*s:.1f}" r="{1.2*s:.1f}" fill="{dark}"/>'
    return out

def kid_hair_back(cx, hcy, W, H, s, f):
    return strand_tuft(cx - f*W*0.40, hcy - H*0.14, W, H, s, -f, "#8a4f2a", "#5c321a", n=3)

# ---------- hats & hair ----------
def farmer_hair_back(cx, hcy, W, H, s, f):
    out = ""
    for side, big in ((-f, 1.0), (f, 0.55)):
        bx = cx + side*W*0.46
        pts = [(bx - side*10*s, hcy - H*0.30), (bx + side*12*s*big, hcy - H*0.26), (bx + side*16*s*big, hcy - H*0.10),
               (bx + side*6*s*big, hcy - H*0.02), (bx + side*12*s*big, hcy + H*0.08*big), (bx - side*8*s, hcy + H*0.02)]
        pts = catmull(pts if side > 0 else pts[::-1], 10)
        out += f'<path d="{poly(pts)}" fill="#7a4a2a"/>' + ink_ring(pts, 4.5*s, 0.4)
    return out

def ellipse_pts(cx, cy, rx, ry, tilt_deg=0, n=120, curl=0.0):
    t0 = math.radians(tilt_deg); out = []
    for i in range(n):
        a = 2*math.pi*i/n
        x, y = rx*math.cos(a), ry*math.sin(a)
        y -= curl*ry*(abs(math.cos(a))**4)          # brim edges curl upward at the sides
        out.append((cx + x*math.cos(t0) - y*math.sin(t0), cy + x*math.sin(t0) + y*math.cos(t0)))
    return out

def straw_hat(cx, hcy, W, H, s, f, hp):
    STRAW, STRAW_D, STRAW_L, BAND = "#e6bd62", "#c99a43", "#f7dd96", "#7d3b24"
    tilt = -3*f
    bcx, bcy = cx, hcy - H*0.30            # brim centre: the brim covers the top of the head
    rx, ry = W*0.84, W*0.20
    out = ""
    # brim thickness: a darker copy peeking out under the front edge
    under = ellipse_pts(bcx, bcy + 6*s, rx, ry, tilt, curl=0.42)
    out += f'<path d="{poly(under)}" fill="{STRAW_D}"/>' + ink_ring(under, 8*s, 0.4)
    # brim top surface, seen slightly from above
    brim = ellipse_pts(bcx, bcy, rx, ry, tilt, curl=0.42)
    out += f'<path d="{poly(brim)}" fill="{STRAW}"/>'
    out += f'<clipPath id="brimclip"><path d="{poly(brim)}"/></clipPath><g clip-path="url(#brimclip)">'
    for i in range(36):                                  # radial straw weave
        a = 2*math.pi*i/36
        out += (f'<path d="M {bcx+math.cos(a)*rx*0.45:.1f} {bcy+math.sin(a)*ry*0.45:.1f} '
                f'L {bcx+math.cos(a)*rx*1.05:.1f} {bcy+math.sin(a)*ry*1.05:.1f}" stroke="{STRAW_D}" stroke-width="{1.8*s}" opacity="0.55"/>')
    out += '</g>'
    out += ink_ring(brim, 8*s, 0.4)
    # light highlight along the back rim of the brim, left and right of the crown
    for start, step, n in ((math.pi + 0.12, 0.06, 13), (2*math.pi - 0.12, -0.06, 11)):
        hl = [(bcx + math.cos(start+i*step)*rx*0.9, bcy + math.sin(start+i*step)*ry*0.75) for i in range(n)]
        out += stroke("M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in hl), s, 3.2, STRAW_L)

    # crown: the pinched shape you liked; its base follows the brim's oval
    cw = W*0.46; base_y = bcy + ry*0.10
    top = bcy - H*0.50
    crown = [(cx-cw, base_y), (cx-cw*1.02, bcy-H*0.22), (cx-cw*0.80, top+H*0.06), (cx-cw*0.32, top-4*s),
             (cx, top+H*0.06), (cx+cw*0.36, top-4*s), (cx+cw*0.84, top+H*0.06), (cx+cw*1.03, bcy-H*0.22),
             (cx+cw, base_y), (cx, base_y + ry*0.42)]
    crown = catmull(crown, 10)
    out += f'<path d="{poly(crown)}" fill="{STRAW}"/>'
    out += f'<clipPath id="crownclip"><path d="{poly(crown)}"/></clipPath><g clip-path="url(#crownclip)">'
    out += f'<ellipse cx="{cx+cw*0.85}" cy="{bcy-H*0.25}" rx="{cw*0.45}" ry="{H*0.40}" fill="{STRAW_D}" opacity="0.5"/>'
    for i in range(6):                                   # woven straw rows
        y = top + H*0.10 + i*H*0.065
        out += f'<path d="M {cx-cw*1.2} {y} Q {cx} {y+7*s} {cx+cw*1.2} {y}" stroke="{STRAW_D}" stroke-width="{2*s}" fill="none" opacity="0.8"/>'
    out += (f'<path d="M {cx-cw*1.1} {base_y-18*s} Q {cx} {base_y+ry*0.42-12*s} {cx+cw*1.1} {base_y-18*s} '
            f'L {cx+cw*1.1} {base_y+2*s} Q {cx} {base_y+ry*0.42+6*s} {cx-cw*1.1} {base_y+2*s} Z" fill="{BAND}"/>')
    out += '</g>'
    out += tapered((cx-cw*0.05, top+H*0.07), (cx+cw*0.04, top+H*0.17), (cx, top+H*0.28), 5.5, 1)   # centre crease
    out += stroke(f"M {cx-cw*0.7} {top+H*0.10} Q {cx-cw*0.45} {top+H*0.02} {cx-cw*0.2} {top+H*0.04}", s, 3, STRAW_L)  # crown shine
    out += ink_ring(crown, 8.5*s, 0.5)
    return out

def teacher_hair(cx, hcy, W, H, s, f, hp=None):
    out = ""
    for side in (-1, 1):
        bx = cx + side*W*0.47
        pts = [(bx - side*6*s, hcy - H*0.26), (bx + side*14*s, hcy - H*0.2), (bx + side*20*s, hcy - H*0.05),
               (bx + side*12*s, hcy + H*0.06), (bx + side*18*s, hcy + H*0.16), (bx - side*4*s, hcy + H*0.14)]
        pts = catmull(pts if side > 0 else pts[::-1], 10)
        out += f'<path d="{poly(pts)}" fill="#cdc8d5"/>' + ink_ring(pts, 7*s, 0.3)
        for k in range(3):
            yy = hcy - H*0.15 + k*H*0.1
            out += stroke(f"M {bx+side*2*s} {yy} q {side*8*s} {3*s} {side*14*s} {8*s}", s, 1.8, "#9c95a8")
    out += tapered((cx-W*0.10, hcy-H*0.44), (cx-W*0.02, hcy-H*0.56), (cx+W*0.06, hcy-H*0.45), 6, 1)  # lone hair
    return out

def skull_cap(hp, cx, hcy, H, base_y, sag, grow):
    """Top of the head outline above base_y, pushed out a little, closed by a sagging base curve."""
    n = len(hp)
    top = [(cx + (x-cx)*grow, hcy + (y-hcy)*grow) for x, y in hp if y < base_y]
    # order left -> right across the top
    top.sort(key=lambda p: p[0])
    left, right = top[0], top[-1]
    arc = sorted(top, key=lambda p: math.atan2(p[1]-hcy, p[0]-cx))   # from left (-pi) over the top to right (0)
    pts = arc + [(right[0], base_y)]
    steps = 16
    for i in range(1, steps):
        t = i/steps
        x = right[0] + (left[0]-right[0])*t
        y = base_y + sag*math.sin(math.pi*t)
        pts.append((x, y))
    pts.append((left[0], base_y))
    return pts

def kid_cap(cx, hcy, W, H, s, f, hp):
    base = hcy - H*0.24
    dome = skull_cap(hp, cx, hcy, H, base, 8*s, 1.06)
    out = f'<path d="{poly(dome)}" fill="#d8423a"/>'
    # back panels + seam, front panel slightly lighter
    out += f'<path d="M {cx-f*W*0.05} {hcy-H*0.52} Q {cx+f*W*0.10} {hcy-H*0.40} {cx+f*W*0.06} {base+6*s}" stroke="#b8322c" stroke-width="{4*s}" fill="none"/>'
    out += ink_ring(dome, 8.5*s, 0.5)
    out += f'<circle cx="{cx-f*W*0.04}" cy="{hcy-H*0.52}" r="{6*s}" fill="#d8423a" stroke="{INK}" stroke-width="{3*s}"/>'
    # bill: flat, sticks out on the facing side, a bit lower than the base
    bill = [(cx+f*W*0.02, base+4*s), (cx+f*W*0.40, base-2*s), (cx+f*W*0.70, base+6*s),
            (cx+f*W*0.74, base+14*s), (cx+f*W*0.40, base+20*s), (cx+f*W*0.04, base+14*s)]
    bill = catmull(bill if f > 0 else bill[::-1], 8)
    out += f'<path d="{poly(bill)}" fill="#a92c27"/>' + ink_ring(bill, 7*s, 0.4)
    return out

# ---------- torso details ----------
def farmer_torso(cx, t, w, h, s):
    out = ""
    for side in (-1, 1):
        out += f'<path d="M {cx+side*w*0.20} {t-5} L {cx+side*w*0.24} {t+h*0.45}" stroke="#2c4a75" stroke-width="{13*s}"/>'
    out += f'<rect x="{cx-w*0.30}" y="{t+h*0.42}" width="{w*0.62}" height="{h*0.25}" rx="{8*s}" fill="#2c4a75" opacity="0.55"/>'
    for side in (-1, 1):
        out += f'<circle cx="{cx+side*w*0.24}" cy="{t+h*0.43}" r="{6.5*s}" fill="#ecd287" stroke="{INK}" stroke-width="{2.5*s}"/>'
    return out

def teacher_torso(cx, t, w, h, s):
    out = f'<path d="M {cx-w*0.13} {t-4} L {cx} {t+h*0.32} L {cx+w*0.13} {t-4} Z" fill="#f4f1ea"/>'
    out += f'<path d="M {cx-6*s} {t+6*s} L {cx+6*s} {t+6*s} L {cx+5*s} {t+h*0.25} L {cx} {t+h*0.31} L {cx-5*s} {t+h*0.25} Z" fill="#8b2c3a" stroke="{INK}" stroke-width="{2.5*s}"/>'
    for i in range(3):
        out += f'<circle cx="{cx+2*s}" cy="{t+h*(0.46+0.14*i)}" r="{5*s}" fill="{INK}" opacity="0.75"/>'
    return out

def kid_torso(cx, t, w, h, s):
    return "".join(f'<path d="M {cx-w*0.7} {t+h*y} Q {cx} {t+h*(y+0.05)} {cx+w*0.7} {t+h*y}" stroke="#c9541f" stroke-width="{11*s}" fill="none" opacity="0.85"/>' for y in (0.40, 0.64))

CHARS = [
    dict(id="farmer", name="Farmer", seed=11, face_dir=1, torso="#4f7fb8", face=farmer_face, build="stocky",
         behind=farmer_hair_back, hat=straw_hat, torso_extra=farmer_torso, pants="#2c3f6b",
         arms={"both": ((0.45, 0.55), (0.46, 0.96))}),
    dict(id="teacher", name="Teacher", seed=23, face_dir=-1, torso="#d6a03a", face=teacher_face, build="thin",
         hat=teacher_hair, torso_extra=teacher_torso, pants="#4a3b33",
         arms={"both": ((0.45, 0.64), (0.09, 0.60))}),
    dict(id="kid", name="Kid", seed=37, face_dir=1, torso="#ef8a2e", face=kid_face, kid=True, scale=0.88,
         hat=kid_cap, torso_extra=kid_torso, pants="#2f4c8a", arms={"both": ((0.62, 0.02), (0.76, -0.42))}),
]

# ---------- kid crowd (bus scene): hair, hats, faces, shirts, poses ----------
HAIR_COLORS = ["#3b2a20", "#5a3b24", "#8a4f2a", "#c7772f", "#e0b54f", "#1f1a1c", "#6b4a3a"]
SHIRTS = ["#ef8a2e", "#3f8fd6", "#e04b4b", "#43a86b", "#8e5bd0", "#f2c230", "#2fb3b0", "#ea6fa4", "#6c7a89", "#f08c5a"]
PANTS = ["#2f4c8a", "#3a3a48", "#4a3b33", "#2c5d4a", "#5b3a6b"]

def hair_cap(hp, cx, hcy, H, base_y, grow=1.04):
    """Hair (or a hat) shaped exactly like the top of the skull above base_y."""
    return skull_cap(hp, cx, hcy, H, base_y, 0, grow)

def fringe_pts(cx, y, half_w, s, n, depth, f):
    pts = []
    for i in range(n+1):
        x = cx + f*half_w - f*2*half_w*i/n
        pts.append((x, y + (depth if i % 2 else 0)))
    return pts

def make_hair(style, color, seed):
    dark = mix(color, INK, 0.45)
    def draw(cx, hcy, W, H, s, f, hp):
        rnd = random.Random(seed)
        out = ""
        if style in ("bowl", "pigtails", "spiky", "curly", "messy"):
            base = hcy - H*(0.12 if style != "spiky" else 0.20)
            cap = hair_cap(hp, cx, hcy, H, base, 1.05)
            # fringe: bumpy edge along the base
            half = W*0.50
            n = 9
            edge = []
            for i in range(n+1):
                x = cx + half - 2*half*i/n
                bump = (8 + rnd.uniform(-2, 4))*s if i % 2 else rnd.uniform(-2, 2)*s
                edge.append((x, base + bump))
            top = [p for p in cap if p[1] < base - 1]
            shape = sorted(top, key=lambda p: math.atan2(p[1]-hcy, p[0]-cx)) + edge
            out += f'<path d="{poly(shape)}" fill="{color}"/>'
            out += f'<clipPath id="hc{seed}"><path d="{poly(shape)}"/></clipPath><g clip-path="url(#hc{seed})">'
            for k in range(7):                                   # strand lines
                x = cx - W*0.4 + k*W*0.13
                out += stroke(f"M {x:.1f} {hcy-H*0.55:.1f} Q {x+f*8*s:.1f} {hcy-H*0.35:.1f} {x+f*4*s:.1f} {base:.1f}", s, 1.8, dark)
            out += speckle(cx-W*0.5, hcy-H*0.6, W, H*0.5, seed+3, int(60*s), s, [(dark, 0.5)])
            out += '</g>' + ink_ring(shape, 7*s, 0.4)
            if style == "spiky":
                for k in range(5):
                    bx = cx - W*0.30 + k*W*0.15
                    by = hcy - H*0.47 + abs(k-2)*H*0.05
                    tip = (bx + f*rnd.uniform(4, 12)*s, by - rnd.uniform(18, 28)*s)
                    tri = [(bx - 12*s, by + 6*s), tip, (bx + 12*s, by + 6*s)]
                    out += f'<path d="{poly(tri)}" fill="{color}"/>' + ink_ring(catmull(tri, 6), 5*s, 0.3)
            if style == "curly":
                for k in range(7):
                    a = math.pi + 0.35 + k*0.4
                    px, py = cx + math.cos(a)*W*0.46, hcy - H*0.08 + math.sin(a)*H*0.48
                    circ = [(px + math.cos(t)*12*s, py + math.sin(t)*12*s) for t in [i*math.pi/12 for i in range(24)]]
                    out += f'<path d="{poly(circ)}" fill="{color}"/>' + ink_ring(circ, 4.5*s, 0.3)
            if style == "messy":
                for k in range(3):
                    bx = cx - f*W*(0.1 - k*0.12); by = hcy - H*0.50
                    out += stroke(f"M {bx:.1f} {by:.1f} q {f*6*s:.1f} {-16*s:.1f} {f*16*s:.1f} {-12*s:.1f}", s, 5, INK)
                    out += stroke(f"M {bx:.1f} {by:.1f} q {f*6*s:.1f} {-16*s:.1f} {f*16*s:.1f} {-12*s:.1f}", s, 2.5, color)
        elif style == "beanie":
            base = hcy - H*0.16
            cap = skull_cap(hp, cx, hcy, H, base, 6*s, 1.07)
            out += f'<path d="{poly(cap)}" fill="{color}"/>'
            out += f'<clipPath id="bn{seed}"><path d="{poly(cap)}"/></clipPath><g clip-path="url(#bn{seed})">'
            for k in range(-6, 7):                               # knit ribs
                x = cx + k*W*0.08
                out += stroke(f"M {x:.1f} {hcy-H*0.6:.1f} Q {x+k*2*s:.1f} {hcy-H*0.35:.1f} {x+k*3*s:.1f} {base:.1f}", s, 2.4, dark)
            out += '</g>' + ink_ring(cap, 7*s, 0.4)
            band = [(cx - W*0.53, base - 18*s), (cx, base - 10*s), (cx + W*0.53, base - 18*s),
                    (cx + W*0.54, base + 4*s), (cx, base + 12*s), (cx - W*0.54, base + 4*s)]
            band = catmull(band, 8)
            out += f'<path d="{poly(band)}" fill="{mix(color, "#000000", 0.12)}"/>' + ink_ring(band, 6*s, 0.4)
            if seed % 2:
                pom = [(cx - f*W*0.05 + math.cos(t)*16*s, hcy - H*0.60 + math.sin(t)*14*s) for t in [i*math.pi/12 for i in range(24)]]
                out += f'<path d="{poly(pom)}" fill="{mix(color, "#ffffff", 0.35)}"/>' + ink_ring(pom, 5*s, 0.3)
        elif style == "cap":
            out += kid_cap_colored(cx, hcy, W, H, s, f, hp, color)
        elif style == "bald":
            # no hair; every other bald kid gets one little curl on top
            if seed % 2:
                bx, by = cx - f*W*0.04, hcy - H*0.47
                out += tapered((bx - 8*s, by + 4*s), (bx - 2*s, by - 16*s), (bx + 10*s, by - 10*s), 5.5, 1)
        return out
    return draw

def make_behind(style, color, seed):
    def draw(cx, hcy, W, H, s, f):
        out = ""
        if style == "pigtails":
            for side in (-1, 1):
                px, py = cx + side*W*0.55, hcy + H*0.02
                bun = [(px + math.cos(t)*20*s, py + math.sin(t)*24*s) for t in [i*math.pi/14 for i in range(28)]]
                out += f'<path d="{poly(bun)}" fill="{color}"/>' + ink_ring(bun, 6*s, 0.3)
                out += f'<circle cx="{px - side*14*s:.1f}" cy="{py - 8*s:.1f}" r="{6*s:.1f}" fill="#e04b8a" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
        if style in ("cap", "beanie"):
            # a bit of hair peeking out at the back
            bx = cx - f*W*0.46
            tuft = [(bx, hcy - H*0.22), (bx - f*16*s, hcy - H*0.10), (bx - f*6*s, hcy - H*0.02), (bx + f*10*s, hcy - H*0.05)]
            tuft = catmull(tuft if f < 0 else tuft[::-1], 8)
            out += f'<path d="{poly(tuft)}" fill="{color}"/>' + ink_ring(tuft, 5*s, 0.3)
        return out
    return draw

def kid_cap_colored(cx, hcy, W, H, s, f, hp, color):
    base = hcy - H*0.24
    dome = skull_cap(hp, cx, hcy, H, base, 8*s, 1.06)
    out = f'<path d="{poly(dome)}" fill="{color}"/>'
    out += f'<path d="M {cx-f*W*0.05} {hcy-H*0.52} Q {cx+f*W*0.10} {hcy-H*0.40} {cx+f*W*0.06} {base+6*s}" stroke="{mix(color, INK, 0.25)}" stroke-width="{4*s}" fill="none"/>'
    out += ink_ring(dome, 8.5*s, 0.5)
    out += f'<circle cx="{cx-f*W*0.04}" cy="{hcy-H*0.52}" r="{6*s}" fill="{color}" stroke="{INK}" stroke-width="{3*s}"/>'
    bill = [(cx+f*W*0.02, base+4*s), (cx+f*W*0.40, base-2*s), (cx+f*W*0.70, base+6*s),
            (cx+f*W*0.74, base+14*s), (cx+f*W*0.40, base+20*s), (cx+f*W*0.04, base+14*s)]
    bill = catmull(bill if f > 0 else bill[::-1], 8)
    out += f'<path d="{poly(bill)}" fill="{mix(color, INK, 0.2)}"/>' + ink_ring(bill, 7*s, 0.4)
    return out

def make_face(kind):
    def face(x, y, W, H, s, f):
        ex = W*0.12; my = y + H*0.21
        out = ""
        if kind == "scream":
            return kid_face(x, y, W, H, s, f)
        if kind == "wow":
            for side in (-1, 1):
                out += (f'<circle cx="{x+side*ex*1.15:.1f}" cy="{y:.1f}" r="{15*s:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="{4.5*s:.1f}"/>'
                        f'<circle cx="{x+side*ex*1.15+f*2*s:.1f}" cy="{y+1*s:.1f}" r="{6*s:.1f}" fill="{INK}"/>')
            out += f'<ellipse cx="{x:.1f}" cy="{my+6*s:.1f}" rx="{8*s:.1f}" ry="{11*s:.1f}" fill="#5a2232" stroke="{INK}" stroke-width="{4.5*s:.1f}"/>'
        elif kind == "grin":
            out += eye(x-ex, y, s, r=(7, 9)) + eye(x+ex, y, s, r=(7, 9))
            out += tapered((x-ex-13*s, y-22*s), (x-ex, y-30*s), (x-ex+13*s, y-23*s), 7, 1)
            out += tapered((x+ex-13*s, y-23*s), (x+ex, y-30*s), (x+ex+13*s, y-22*s), 7, 1)
            out += (f'<path d="M {x-24*s} {my-4*s} Q {x} {my-2*s} {x+24*s} {my-4*s} Q {x+20*s} {my+22*s} {x} {my+22*s} Q {x-20*s} {my+22*s} {x-24*s} {my-4*s} Z" '
                    f'fill="#ffffff" stroke="{INK}" stroke-width="{4.5*s}" stroke-linejoin="round"/>')
            for k in (-1, 0, 1):
                out += stroke(f"M {x+k*9*s:.1f} {my-2*s:.1f} L {x+k*8*s:.1f} {my+16*s:.1f}", s, 2.2)
            out += stroke(f"M {x-20*s:.1f} {my+7*s:.1f} Q {x:.1f} {my+9*s:.1f} {x+20*s:.1f} {my+7*s:.1f}", s, 2.2)
        elif kind == "laugh":
            for side in (-1, 1):                 # closed happy eyes  ^ ^
                ex2 = x + side*ex
                out += tapered((ex2-11*s, y+4*s), (ex2, y-12*s), (ex2+11*s, y+4*s), 7, 1)
            out += (f'<path d="M {x-18*s} {my-4*s} Q {x} {my-6*s} {x+18*s} {my-4*s} Q {x+14*s} {my+24*s} {x} {my+24*s} Q {x-14*s} {my+24*s} {x-18*s} {my-4*s} Z" '
                    f'fill="#5a2232" stroke="{INK}" stroke-width="{4.5*s}" stroke-linejoin="round"/>')
            out += f'<ellipse cx="{x}" cy="{my+16*s}" rx="{8*s}" ry="{4*s}" fill="#d9707a"/>'
        elif kind == "giggle":
            out += eye(x-ex, y, s, r=(7, 9)) + eye(x+ex, y, s, r=(7, 9))
            out += tapered((x-16*s, my), (x, my+14*s), (x+16*s, my), 7, 1)
        return out
    return face

POSES = {
    "both_up":   ((0.62, 0.02), (0.76, -0.42)),
    "half_up":   ((0.60, 0.10), (0.70, -0.20)),
    "down":      ((0.47, 0.55), (0.48, 0.95)),
    "front":     ((0.46, 0.62), (0.10, 0.60)),
}

# ---------- girls: hairstyles, bows, lashes, skirts ----------
def hair_front(style, color, seed, bow=None):
    """Front hair for girl styles (drawn over the head)."""
    dark = mix(color, INK, 0.45)
    def draw(cx, hcy, W, H, s, f, hp):
        rnd = random.Random(seed); out = ""
        base = hcy - H*0.14
        top = [p for p in skull_cap(hp, cx, hcy, H, base, 0, 1.05) if p[1] < base - 1]
        arc = sorted(top, key=lambda p: math.atan2(p[1]-hcy, p[0]-cx))
        if style == "long":            # side-swept bangs: one side lower than the other
            edge = []
            for i in range(11):
                t = i/10; x = cx + W*0.52 - W*1.04*t
                y = base + (-f)*(t-0.5)*H*0.22 + (5*s if i % 2 else 0)
                edge.append((x, y))
            shape = arc + edge
        else:                          # straight blunt bangs with small notches
            edge = [(cx + W*0.52 - W*1.04*i/12, base + (4*s if i % 2 else 0)) for i in range(13)]
            shape = arc + edge
        out += f'<path d="{poly(shape)}" fill="{color}"/>'
        out += f'<clipPath id="gf{seed}"><path d="{poly(shape)}"/></clipPath><g clip-path="url(#gf{seed})">'
        for k in range(8):
            x = cx - W*0.45 + k*W*0.13
            out += stroke(f"M {x:.1f} {hcy-H*0.56:.1f} Q {x+f*10*s:.1f} {hcy-H*0.36:.1f} {x+f*6*s:.1f} {base+10*s:.1f}", s, 1.8, dark)
        out += f'<path d="M {cx-W*0.30} {hcy-H*0.40} Q {cx-W*0.10} {hcy-H*0.50} {cx+W*0.12} {hcy-H*0.42}" stroke="{mix(color, "#ffffff", 0.35)}" stroke-width="{4*s}" fill="none" opacity="0.7" stroke-linecap="round"/>'
        out += '</g>' + ink_ring(shape, 7*s, 0.4)
        if style == "bob":             # side curtains down to the jaw
            for side in (-1, 1):
                pts = [p for p in hp if (p[0]-cx)*side > W*0.36 and base - 4*s < p[1] < hcy + H*0.36]
                if len(pts) > 3:
                    pts = sorted(pts, key=lambda p: p[1])
                    outer = [(cx + (x-cx)*1.06, y) for x, y in pts]
                    inner = [(cx + side*W*0.35, pts[-1][1] + 4*s), (cx + side*W*0.33, base)]
                    cur = outer + inner
                    out += f'<path d="{poly(cur)}" fill="{color}"/>' + ink_ring(cur, 6*s, 0.4)
        if bow:
            bx, by = cx - f*W*0.22, hcy - H*0.50
            for side in (-1, 1):
                wing = [(bx, by), (bx + side*26*s, by - 16*s), (bx + side*30*s, by + 4*s), (bx + side*22*s, by + 14*s)]
                wing = catmull(wing if side > 0 else wing[::-1], 6)
                out += f'<path d="{poly(wing)}" fill="{bow}"/>' + ink_ring(wing, 5*s, 0.3)
            out += f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="{8*s:.1f}" fill="{mix(bow, INK, 0.2)}" stroke="{INK}" stroke-width="{4*s:.1f}"/>'
        return out
    return draw

def hair_back(style, color, seed):
    """Hair drawn behind the head: long hair, ponytail, braids, buns."""
    dark = mix(color, INK, 0.45)
    def draw(cx, hcy, W, H, s, f):
        rnd = random.Random(seed); out = ""
        if style == "long":
            pts = []
            for i in range(25):                      # over the top
                a = math.pi + math.pi*i/24
                pts.append((cx + math.cos(a)*W*0.58, hcy - H*0.04 + math.sin(a)*H*0.58))
            bottom = hcy + H*0.62
            pts += [(cx + W*0.62, hcy + H*0.25), (cx + W*0.60, bottom - 8*s)]
            for i in range(9):                       # wavy ends
                x = cx + W*0.56 - W*1.12*i/8
                pts.append((x, bottom + (10*s if i % 2 else 0)))
            pts += [(cx - W*0.60, bottom - 8*s), (cx - W*0.62, hcy + H*0.25)]
            out += f'<path d="{poly(pts)}" fill="{mix(color, INK, 0.12)}"/>' + ink_ring(pts, 7*s, 0.4)
            for k in range(6):
                x = cx - W*0.55 + k*W*0.22
                out += stroke(f"M {x:.1f} {hcy+H*0.1:.1f} Q {x+6*s:.1f} {hcy+H*0.35:.1f} {x:.1f} {bottom-4*s:.1f}", s, 1.8, dark)
        if style == "ponytail":
            bx, by = cx - f*W*0.42, hcy - H*0.30
            tail = [(bx, by - 10*s), (bx - f*40*s, by + 6*s), (bx - f*52*s, by + 60*s), (bx - f*36*s, by + 96*s),
                    (bx - f*28*s, by + 60*s), (bx - f*14*s, by + 18*s)]
            tail = catmull(tail if f < 0 else tail[::-1], 8)
            out += f'<path d="{poly(tail)}" fill="{color}"/>' + ink_ring(tail, 6*s, 0.4)
            out += stroke(f"M {bx-f*22*s:.1f} {by+10*s:.1f} Q {bx-f*40*s:.1f} {by+50*s:.1f} {bx-f*34*s:.1f} {by+84*s:.1f}", s, 1.8, dark)
            out += f'<circle cx="{bx-f*8*s:.1f}" cy="{by:.1f}" r="{9*s:.1f}" fill="#e04b8a" stroke="{INK}" stroke-width="{4*s:.1f}"/>'
        if style == "braids":
            for side in (-1, 1):
                x0, y0 = cx + side*W*0.48, hcy - H*0.05
                for k in range(5):
                    yy = y0 + k*20*s; xx = x0 + side*k*3*s
                    seg = [(xx + math.cos(t)*12*s, yy + math.sin(t)*12*s) for t in [i*math.pi/10 for i in range(20)]]
                    out += f'<path d="{poly(seg)}" fill="{color}"/>' + ink_ring(seg, 4.5*s, 0.3)
                out += f'<circle cx="{x0+side*15*s:.1f}" cy="{y0+100*s:.1f}" r="{7*s:.1f}" fill="#3f8fd6" stroke="{INK}" stroke-width="{3.5*s:.1f}"/>'
        if style == "pigtails":
            for side in (-1, 1):
                px, py = cx + side*W*0.56, hcy + H*0.02
                bun = [(px + math.cos(t)*20*s, py + math.sin(t)*26*s) for t in [i*math.pi/14 for i in range(28)]]
                out += f'<path d="{poly(bun)}" fill="{color}"/>' + ink_ring(bun, 6*s, 0.3)
                out += f'<circle cx="{px - side*14*s:.1f}" cy="{py - 10*s:.1f}" r="{6.5*s:.1f}" fill="#e04b8a" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
        return out
    return draw

def with_lashes(face_fn):
    """Adds small eyelash flicks at the outer corner of each eye."""
    def face(x, y, W, H, s, f):
        out = face_fn(x, y, W, H, s, f)
        ex = W*0.12
        for side in (-1, 1):
            ox = x + side*(ex + 9*s); oy = y - 6*s
            out += stroke(f"M {ox:.1f} {oy:.1f} l {side*8*s:.1f} {-6*s:.1f}", s, 3.2)
            out += stroke(f"M {ox-side*2*s:.1f} {oy-5*s:.1f} l {side*6*s:.1f} {-8*s:.1f}", s, 3.2)
        return out
    return face

def skirt_shape(cx, top, w, h, f, seed):
    """A-line skirt hanging from the waist (drawn behind the torso's bottom edge)."""
    pts = [(cx - w*0.48, top), (cx + w*0.48, top), (cx + w*0.72, top + h), (cx - w*0.72, top + h)]
    hem = [(cx + w*0.72 - w*1.44*i/10, top + h + (4*s if i % 2 else 0)) for i in range(11)] if False else None
    return wobble(catmull([(cx - w*0.50, top), (cx, top - 2), (cx + w*0.50, top), (cx + w*0.60, top + h*0.6),
                           (cx + w*0.66, top + h), (cx, top + h*1.05), (cx - w*0.66, top + h), (cx - w*0.60, top + h*0.6)], 8), w*0.01, seed)

# ---------- face library (matched to the reference reactions) ----------
DARK = "#2a1a20"
TONGUE = "#e8707a"

def eyes_dot(x, y, s, ex, r=(7, 9)):
    return eye(x-ex, y, s, r=r) + eye(x+ex, y, s, r=r)

def eyes_tall(x, y, s, ex):
    return (f'<ellipse cx="{x-ex:.1f}" cy="{y:.1f}" rx="{11.5*s:.1f}" ry="{16*s:.1f}" fill="{DARK}"/>'
            f'<ellipse cx="{x+ex:.1f}" cy="{y:.1f}" rx="{11.5*s:.1f}" ry="{16*s:.1f}" fill="{DARK}"/>')

def eyes_lidded(x, y, s, ex, tilt=0.0):
    """tilt > 0 lowers one lid (skeptical)."""
    out = lidded_eye(x-ex, y, s, -1) + lidded_eye(x+ex, y, s, 1)
    if tilt:
        out += stroke(f"M {x+ex-16*s:.1f} {y-9*s:.1f} L {x+ex+22*s:.1f} {y-9*s - tilt*10*s:.1f}", s, 7)
    return out

def eyes_closed(x, y, s, ex):
    return (stroke(f"M {x-ex-15*s:.1f} {y:.1f} Q {x-ex:.1f} {y-2*s:.1f} {x-ex+15*s:.1f} {y:.1f}", s, 6.5)
            + stroke(f"M {x+ex-15*s:.1f} {y:.1f} Q {x+ex:.1f} {y-2*s:.1f} {x+ex+15*s:.1f} {y:.1f}", s, 6.5))

def mouth_oval(x, y, s, rx=12, ry=7, rot=0):
    return f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx*s:.1f}" ry="{ry*s:.1f}" transform="rotate({rot} {x:.1f} {y:.1f})" fill="{DARK}"/>'

def mouth_big_laugh(x, y, s, f):
    w = 42*s
    out = (f'<path d="M {x-w:.1f} {y-6*s:.1f} Q {x:.1f} {y-12*s:.1f} {x+w:.1f} {y-8*s:.1f} Q {x+w*0.7:.1f} {y+24*s:.1f} {x:.1f} {y+24*s:.1f} '
           f'Q {x-w*0.75:.1f} {y+22*s:.1f} {x-w:.1f} {y-6*s:.1f} Z" fill="{DARK}"/>')
    cid = f"ml{int(x)}{int(y)}"
    out += (f'<clipPath id="{cid}"><path d="M {x-w:.1f} {y-6*s:.1f} Q {x:.1f} {y-12*s:.1f} {x+w:.1f} {y-8*s:.1f} Q {x+w*0.7:.1f} {y+24*s:.1f} {x:.1f} {y+24*s:.1f} '
            f'Q {x-w*0.75:.1f} {y+22*s:.1f} {x-w:.1f} {y-6*s:.1f} Z"/></clipPath><g clip-path="url(#{cid})">')
    for k in range(-3, 4):                                   # top teeth
        out += f'<rect x="{x+k*11*s-4.5*s:.1f}" y="{y-9*s:.1f}" width="{9*s:.1f}" height="{8*s:.1f}" rx="{1.5*s:.1f}" fill="#ffffff"/>'
    out += f'<ellipse cx="{x:.1f}" cy="{y+20*s:.1f}" rx="{28*s:.1f}" ry="{10*s:.1f}" fill="{TONGUE}"/></g>'
    return out

def mouth_yell(x, y, s):
    out = f'<ellipse cx="{x:.1f}" cy="{y+10*s:.1f}" rx="{23*s:.1f}" ry="{25*s:.1f}" fill="{DARK}"/>'
    for k in (-1, 0, 1):
        out += f'<rect x="{x+k*10*s-3.5*s:.1f}" y="{y-11*s:.1f}" width="{7*s:.1f}" height="{6*s:.1f}" rx="{1*s:.1f}" fill="#ffffff"/>'
    out += f'<ellipse cx="{x:.1f}" cy="{y+25*s:.1f}" rx="{15*s:.1f}" ry="{8*s:.1f}" fill="{TONGUE}"/>'
    return out

def mouth_smirk(x, y, s, f):
    return tapered((x-f*14*s, y-2*s), (x+f*2*s, y+10*s), (x+f*20*s, y+4*s), 7, 1)

def mouth_gritted(x, y, s):
    w, h = 30*s, 18*s
    out = f'<rect x="{x-w:.1f}" y="{y-h:.1f}" width="{2*w:.1f}" height="{2*h:.1f}" rx="{8*s:.1f}" fill="#ffffff" stroke="{DARK}" stroke-width="{4.5*s:.1f}"/>'
    out += stroke(f"M {x-w+3*s:.1f} {y:.1f} L {x+w-3*s:.1f} {y:.1f}", s, 3, DARK)
    for k in (-1.5, -0.5, 0.5, 1.5):
        out += stroke(f"M {x+k*14*s:.1f} {y-h+2*s:.1f} L {x+k*14*s:.1f} {y+h-2*s:.1f}", s, 3, DARK)
    return out

def mouth_content(x, y, s):
    w = 34*s
    out = (f'<path d="M {x-w:.1f} {y-2*s:.1f} Q {x:.1f} {y+2*s:.1f} {x+w:.1f} {y-4*s:.1f} Q {x:.1f} {y+18*s:.1f} {x-w:.1f} {y-2*s:.1f} Z" fill="{DARK}"/>')
    for k in (-1, 0, 1):
        out += f'<rect x="{x+k*8*s-3*s:.1f}" y="{y+1*s:.1f}" width="{6*s:.1f}" height="{2.5*s:.1f}" fill="#ffffff"/>'
    return out

def face_lib(kind):
    """Named reactions you can give any character: face=face_lib("smirk")."""
    def face(x, y, W, H, s, f):
        big = kind in ("big_laugh", "yell", "nervous", "content", "oh")
        y = y - (12*s if big else 4*s)            # lift the features so big mouths clear the chin
        ex = W*0.13; my = y + H*(0.20 if big else 0.23)
        if kind == "unimpressed": return eyes_lidded(x, y+8*s, s, ex, tilt=0.6) + mouth_oval(x+f*4*s, my, s, 9, 4.5, 25*f)
        if kind == "oh":          return eyes_dot(x, y, s, ex) + mouth_oval(x, my+2*s, s, 18, 11)
        if kind == "big_laugh":   return eyes_dot(x, y-2*s, s, ex) + mouth_big_laugh(x, my, s, f)
        if kind == "yell":        return eyes_tall(x, y-4*s, s, ex) + mouth_yell(x, my, s)
        if kind == "bored":       return eyes_lidded(x, y+8*s, s, ex) + stroke(f"M {x-10*s:.1f} {my:.1f} L {x+12*s:.1f} {my:.1f}", s, 5, DARK)
        if kind == "smirk":       return eyes_lidded(x, y+8*s, s, ex) + mouth_smirk(x, my, s, f)
        if kind == "stunned":     return eyes_dot(x, y, s, ex*0.9, r=(6, 7.5)) + mouth_oval(x+f*6*s, my+6*s, s, 5, 4)
        if kind == "nervous":     return eyes_tall(x, y-6*s, s, ex) + mouth_gritted(x, my+8*s, s)
        if kind == "content":     return eyes_closed(x, y+2*s, s, ex) + mouth_content(x, my, s)
        return make_face(kind)(x, y, W, H, s, f)        # scream, wow, grin, laugh, giggle
    return face

FACE_KINDS = ["unimpressed", "oh", "big_laugh", "yell", "bored", "smirk", "stunned", "nervous", "content",
              "scream", "wow", "grin", "laugh", "giggle"]


def mouth_toothy(x, y, s, w=36, tilt=0.0, f=1):
    """Big crescent grin with two rows of teeth (dark gums, white grid)."""
    w = w*s; t = tilt*f
    top_l, top_r = (x-w, y-6*s - t*8*s), (x+w, y-6*s + t*8*s)
    path = (f"M {top_l[0]:.1f} {top_l[1]:.1f} Q {x:.1f} {y+2*s:.1f} {top_r[0]:.1f} {top_r[1]:.1f} "
            f"Q {x+w*0.55:.1f} {y+28*s:.1f} {x:.1f} {y+28*s:.1f} Q {x-w*0.55:.1f} {y+28*s:.1f} {top_l[0]:.1f} {top_l[1]:.1f} Z")
    cid = f"tg{int(x)}{int(y)}{int(w)}"
    out = f'<path d="{path}" fill="{DARK}"/>'
    out += f'<clipPath id="{cid}"><path d="{path}"/></clipPath><g clip-path="url(#{cid})">'
    for row, (y0, hgt) in enumerate(((y-2*s, 11*s), (y+11*s, 10*s))):
        for k in range(-3, 4):
            out += f'<rect x="{x+k*10.5*s-4.2*s:.1f}" y="{y0 + abs(k)*1.2*s:.1f}" width="{8.4*s:.1f}" height="{hgt:.1f}" rx="{1.6*s:.1f}" fill="#ffffff"/>'
    out += '</g>'
    return out

def cheek_creases(x, y, s, ex):
    return (tapered((x-ex+2*s, y+20*s), (x-ex+10*s, y+12*s), (x-ex+18*s, y+16*s), 4.5, 1)
            + tapered((x+ex-18*s, y+16*s), (x+ex-10*s, y+12*s), (x+ex-2*s, y+20*s), 4.5, 1))

def eyes_squint(x, y, s, ex):
    """Small pupils under long flat lids."""
    out = ""
    for side in (-1, 1):
        cx_ = x + side*ex
        out += stroke(f"M {cx_-18*s:.1f} {y-6*s:.1f} L {cx_+18*s:.1f} {y-7*s:.1f}", s, 5.5)
        out += f'<ellipse cx="{cx_:.1f}" cy="{y+1*s:.1f}" rx="{7*s:.1f}" ry="{6*s:.1f}" fill="{DARK}"/>'
    return out

def eyes_chevron(x, y, s, ex):
    """> <  squeezed-shut laughing eyes."""
    return (stroke(f"M {x-ex-12*s:.1f} {y-9*s:.1f} L {x-ex+8*s:.1f} {y:.1f} L {x-ex-12*s:.1f} {y+9*s:.1f}", s, 5.5)
            + stroke(f"M {x+ex+12*s:.1f} {y-9*s:.1f} L {x+ex-8*s:.1f} {y:.1f} L {x+ex+12*s:.1f} {y+9*s:.1f}", s, 5.5))

def eyes_arch(x, y, s, ex):
    """Closed happy eyes: upside-down U arches."""
    return (tapered((x-ex-15*s, y+5*s), (x-ex, y-14*s), (x-ex+15*s, y+5*s), 7, 1)
            + tapered((x+ex-15*s, y+5*s), (x+ex, y-14*s), (x+ex+15*s, y+5*s), 7, 1))

def face_lib2(kind):
    base = face_lib(kind)
    def face(x, y, W, H, s, f):
        ex = W*0.13
        if kind == "suspicious":
            y2 = y + 4*s
            out = eyes_squint(x, y2, s, ex)
            out += tapered((x-ex-20*s, y2-24*s), (x-ex, y2-28*s), (x-ex+18*s, y2-18*s), 10, 1)      # lowered brow
            out += tapered((x+ex-18*s, y2-34*s), (x+ex, y2-42*s), (x+ex+20*s, y2-36*s), 10, 1)      # raised brow
            return out + mouth_oval(x+f*3*s, y2+H*0.22, s, 10, 4.5, -8*f)
        if kind == "blissful":
            out = eyes_arch(x, y, s, ex)
            return out + f'<ellipse cx="{x:.1f}" cy="{y+H*0.24:.1f}" rx="{17*s:.1f}" ry="{9*s:.1f}" fill="{DARK}"/>' \
                       + f'<ellipse cx="{x:.1f}" cy="{y+H*0.24-4*s:.1f}" rx="{10*s:.1f}" ry="{2*s:.1f}" fill="#6a3a44" opacity="0.8"/>'
        if kind == "lol":
            out = eyes_chevron(x, y, s, ex)
            mx, my = x + f*4*s, y + H*0.22
            out += (f'<g transform="rotate({-18*f} {mx:.1f} {my:.1f})">'
                    f'<ellipse cx="{mx:.1f}" cy="{my:.1f}" rx="{19*s:.1f}" ry="{15*s:.1f}" fill="{DARK}"/>'
                    f'<rect x="{mx-12*s:.1f}" y="{my-14*s:.1f}" width="{24*s:.1f}" height="{6*s:.1f}" rx="{2*s:.1f}" fill="#ffffff"/>'
                    f'<ellipse cx="{mx:.1f}" cy="{my+7*s:.1f}" rx="{12*s:.1f}" ry="{6*s:.1f}" fill="{TONGUE}"/></g>')
            return out
        return base(x, y, W, H, s, f)
    return face

FACE_KINDS = FACE_KINDS + ["suspicious", "blissful", "lol"]

def render_faces(out_dir):
    """A sheet of every reaction as head-and-shoulder close-ups (nested SVG viewports, no extra libraries)."""
    parts = []; cw, ch = 300, 320
    for i, kind in enumerate(FACE_KINDS):
        c = dict(id=f"face{i}", name=kind, seed=300 + i, face_dir=1, torso="#9aa4b2", pants="#3a3a48",
                 face=face_lib2(kind), arms={"both": POSES["down"]}, build="regular")
        x = 20 + (i % 7)*cw; y = 20 + (i // 7)*(ch + 50)
        parts.append(f'<svg x="{x}" y="{y}" width="{cw}" height="{ch}" viewBox="120 250 360 384">{character(c, 300, 950)}</svg>')
        parts.append(f'<text x="{x+cw/2}" y="{y+ch+34}" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="26" fill="{INK}">{kind}</text>')
    rows = (len(FACE_KINDS) + 6) // 7
    open(f"{out_dir}/Faces.svg", "w").write(svg_doc("".join(parts), 20 + 7*cw + 20, rows*(ch+50) + 40, bg="#f3f0ea"))
    to_png(f"{out_dir}/Faces.svg", f"{out_dir}/Faces.png")

# ---------- shorts ----------
def shorts_shapes(cx, hip_y, torso_w, legs, f, s, seed):
    out = []
    for side in (-f, f):
        hx = cx + side*torso_w*0.20
        top = hip_y - 16*s; bot = hip_y + legs*0.26
        pts = [(hx - 15*s, top), (hx + 15*s, top), (hx + side*4*s + 17*s, bot), (hx + side*4*s - 17*s, bot)]
        out.append(wobble(catmull(pts, 6), 2*s, seed + (1 if side > 0 else 2)))
    return out

def make_kids(n=23, seed=2026):
    rnd = random.Random(seed)
    boy_styles = ["cap", "bald", "beanie", "bowl", "spiky", "bald", "curly", "messy"]
    girl_styles = ["long", "ponytail", "pigtails", "braids", "bob", "long"]
    faces = ["scream", "big_laugh", "yell", "wow", "lol", "laugh", "blissful", "oh", "grin", "nervous", "content"]
    builds = ["thin", "regular", "chubby", "stocky"]
    kids = []
    for i in range(n):
        girl = (i % 2 == 1) or i in (10, 20)
        face = faces[(i*3) % len(faces)] if i < 10 else rnd.choice(faces)
        hair = rnd.choice(HAIR_COLORS)
        shirt = SHIRTS[i % len(SHIRTS)]
        pattern = rnd.choice(["stripes", "dots", "plain", "collar"])
        pose = rnd.choice(["both_up", "both_up", "half_up", "down", "front"])
        f = rnd.choice([-1, 1])
        build = builds[i % 4] if i < 8 else rnd.choice(builds)
        k = dict(id=f"kid{i+1:02d}", name=f"Kid_{i+1:02d}", seed=100 + i*7, face_dir=f, torso=shirt,
                 build=build, leg_len=rnd.uniform(0.85, 1.2), kid=True, scale=rnd.uniform(0.80, 0.92),
                 pants=rnd.choice(PANTS), arms={"both": POSES[pose]}, torso_extra=make_pattern(pattern, shirt))
        if girl:
            style = girl_styles[(i // 2) % len(girl_styles)] if i < 14 else rnd.choice(girl_styles)
            bow = rnd.choice([None, "#e04b8a", "#e04b4b", "#8e5bd0", "#f2c230"])
            bottom = rnd.choice(["skirt", "pants"])
            k.update(face=face_lib2(face), hat=hair_front(style, hair, 100 + i*7, bow),
                     behind=hair_back(style, hair, 100 + i*7))
            if bottom == "skirt":  k["skirt"] = rnd.choice([mix(shirt, INK, 0.25), rnd.choice(PANTS), "#e04b8a", "#2f4c8a"])
        else:
            style = boy_styles[(i // 2) % len(boy_styles)] if i < 12 else rnd.choice(boy_styles)
            hat_col = rnd.choice(["#d8423a", "#3f8fd6", "#43a86b", "#f2c230", "#8e5bd0", "#ef8a2e"])
            k.update(face=face_lib2(face), hat=make_hair(style, hat_col if style in ("cap", "beanie") else hair, 100 + i*7),
                     behind=make_behind(style, hair, 100 + i*7))
        kids.append(k)
    return kids

def make_pattern(kind, col):
    dark = mix(col, INK, 0.30); light = mix(col, "#ffffff", 0.45)
    def draw(cx, t, w, h, s):
        if kind == "stripes":
            return "".join(f'<path d="M {cx-w*0.7} {t+h*y} Q {cx} {t+h*(y+0.05)} {cx+w*0.7} {t+h*y}" stroke="{dark}" stroke-width="{10*s}" fill="none" opacity="0.8"/>' for y in (0.38, 0.62))
        if kind == "dots":
            out = ""
            for r in range(5):
                for c2 in range(5):
                    out += f'<circle cx="{cx - w*0.4 + c2*w*0.2 + (r%2)*w*0.1:.1f}" cy="{t + h*(0.18 + r*0.17):.1f}" r="{3.2*s:.1f}" fill="{light}" opacity="0.8"/>'
            return out
        if kind == "collar":
            out = f'<path d="M {cx-w*0.22} {t-2} Q {cx-w*0.1} {t+h*0.16} {cx} {t+h*0.06} Q {cx+w*0.1} {t+h*0.16} {cx+w*0.22} {t-2} Z" fill="{light}" stroke="{INK}" stroke-width="{2.5*s}"/>'
            out += f'<circle cx="{cx}" cy="{t+h*0.24}" r="{3.5*s}" fill="{light}"/><circle cx="{cx}" cy="{t+h*0.38}" r="{3.5*s}" fill="{light}"/>'
            return out
        return ""
    return draw

def render_kids(out_dir="characters/kids"):
    os.makedirs(out_dir, exist_ok=True)
    kids = make_kids()
    for k in kids:
        fn = f"{out_dir}/{k['name']}.svg"
        open(fn, "w").write(svg_doc(character(k, 300, 950), 600, 1000))
        to_png(fn, f"{out_dir}/{k['name']}.png", 800)
    # crowd sheet: three staggered rows, like rows of bus seats
    rows = [kids[0:8], kids[8:16], kids[16:23]]
    W, Hs = 2420, 2000
    parts = []
    for r, row in enumerate(rows):
        y = 660 + r*600
        for i, k in enumerate(row):
            x = 180 + i*260 + (130 if r % 2 else 0)
            parts.append(character(k, x, y))
            parts.append(f'<text x="{x}" y="{y+40}" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="24" fill="{INK}">{k["name"].replace("_", " ")}</text>')
    open(f"{out_dir}/Kids_Lineup.svg", "w").write(svg_doc("".join(parts), W, Hs, bg="#f3f0ea"))
    to_png(f"{out_dir}/Kids_Lineup.svg", f"{out_dir}/Kids_Lineup.png")
    return kids



# ---------- talking + changing reactions ----------
def teacher_eyes(x, y, W, H, s, f):
    ex = W*0.13
    out = eye(x-ex, y, s, r=(7, 9)) + eye(x+ex, y, s, r=(7, 9))
    for side in (-1, 1):
        out += f'<ellipse cx="{x+side*ex:.1f}" cy="{y:.1f}" rx="{22*s}" ry="{21*s}" fill="#fff" fill-opacity="0.12" stroke="{INK}" stroke-width="{5*s}"/>'
    out += stroke(f"M {x-ex+22*s} {y-2*s} Q {x} {y-9*s} {x+ex-22*s} {y-2*s}", s, 4.5)
    out += tapered((x-ex-20*s, y-30*s), (x-ex-2*s, y-46*s), (x-ex+16*s, y-32*s), 10, 1)
    out += tapered((x+ex-16*s, y-29*s), (x+ex, y-31*s), (x+ex+20*s, y-27*s), 10, 1)
    return out

def farmer_eyes(x, y, W, H, s, f):
    return eyes_lidded(x, y+10*s, s, W*0.125)

def kid_eyes(x, y, W, H, s, f):
    ex = W*0.12
    return (eye(x-ex, y+2*s, s, r=(7, 10)) + eye(x+ex, y+2*s, s, r=(7, 10))
            + tapered((x-ex-14*s, y-22*s), (x-ex, y-34*s), (x-ex+14*s, y-24*s), 8, 1)
            + tapered((x+ex-14*s, y-24*s), (x+ex, y-34*s), (x+ex+14*s, y-22*s), 8, 1))

def talk_face(eyes_fn, state, extra=None):
    """Mouth shapes for lip-flap talking, keeping the character's own eyes.
    state 0 = closed, 1 = half open, 2 = open."""
    def face(x, y, W, H, s, f):
        out = eyes_fn(x, y, W, H, s, f)
        my = y + H*0.24
        if state == 0:
            out += stroke(f"M {x-11*s:.1f} {my:.1f} Q {x:.1f} {my+3*s:.1f} {x+11*s:.1f} {my:.1f}", s, 5, DARK)
        elif state == 1:
            out += mouth_oval(x, my+2*s, s, 11, 6)
        else:
            out += (f'<ellipse cx="{x:.1f}" cy="{my+5*s:.1f}" rx="{14*s:.1f}" ry="{12*s:.1f}" fill="{DARK}"/>'
                    f'<ellipse cx="{x:.1f}" cy="{my+11*s:.1f}" rx="{8*s:.1f}" ry="{4.5*s:.1f}" fill="{TONGUE}"/>')
        if extra: out += extra(x, y, W, H, s, f)
        return out
    return face

def glasses_overlay(x, y, W, H, s, f):
    ex = W*0.13
    out = ""
    for side in (-1, 1):
        out += f'<ellipse cx="{x+side*ex:.1f}" cy="{y:.1f}" rx="{22*s}" ry="{21*s}" fill="#fff" fill-opacity="0.10" stroke="{INK}" stroke-width="{5*s}"/>'
    out += stroke(f"M {x-ex+22*s} {y-2*s} Q {x} {y-9*s} {x+ex-22*s} {y-2*s}", s, 4.5)
    return out

def with_overlay(face_fn, overlay):
    def face(x, y, W, H, s, f):
        return face_fn(x, y, W, H, s, f) + overlay(x, y, W, H, s, f)
    return face

ACCESSORY = {"teacher": glasses_overlay}       # stays on for every reaction

TALK_EYES = {"farmer": farmer_eyes, "teacher": teacher_eyes, "kid": kid_eyes}

def render_expressions(out_dir, kinds=None):
    """For each main cast member: 3 talking mouth frames + every reaction, as separate PNGs."""
    kinds = kinds or FACE_KINDS
    os.makedirs(out_dir, exist_ok=True)
    for c in CHARS:
        eyes_fn = TALK_EYES.get(c["id"])
        variants = []
        if eyes_fn:
            for st in (0, 1, 2):
                variants.append((f"talk_{st}", talk_face(eyes_fn, st)))
        acc = ACCESSORY.get(c["id"])
        for k in kinds:
            variants.append((k, with_overlay(face_lib2(k), acc) if acc else face_lib2(k)))
        for name, fn in variants:
            cc = dict(c); cc["face"] = fn
            fn_svg = f"{out_dir}/{c['name']}_{name}.svg"
            open(fn_svg, "w").write(svg_doc(character(cc, 300, 950), 600, 1000))
            to_png(fn_svg, f"{out_dir}/{c['name']}_{name}.png", 800)
            os.remove(fn_svg)

def to_png(svg_path, png_path, width=None):
    try:
        import cairosvg
        cairosvg.svg2png(url=svg_path, write_to=png_path, output_width=width)
        return True
    except ImportError:
        pass
    if shutil.which("rsvg-convert"):
        cmd = ["rsvg-convert", svg_path, "-o", png_path] + (["-w", str(width)] if width else [])
        subprocess.run(cmd, check=True); return True
    print("No PNG renderer found (pip install cairosvg). SVG saved:", svg_path)
    return False

def svg_doc(body, w, h, bg=None):
    bgr = f'<rect width="100%" height="100%" fill="{bg}"/>' if bg else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{bgr}{body}</svg>'

if __name__ == "__main__":
    OUT = "characters"
    os.makedirs(OUT, exist_ok=True)
    for c in CHARS:
        fn = f"{OUT}/{c['name']}.svg"
        open(fn, "w").write(svg_doc(character(c, 300, 950), 600, 1000))
        to_png(fn, f"{OUT}/{c['name']}.png", 1200)
    W, Hs = 1800, 1150
    parts = []
    for i, c in enumerate(CHARS):
        x = 400 + i*520
        parts.append(character(c, x, 1030))
        parts.append(f'<text x="{x}" y="1105" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="40" fill="{INK}">{c["name"]}</text>')
    open(f"{OUT}/Lineup.svg", "w").write(svg_doc("".join(parts), W, Hs, bg="#f3f0ea"))
    to_png(f"{OUT}/Lineup.svg", f"{OUT}/Lineup.png")
    render_kids(f"{OUT}/kids")
    render_faces(OUT)
    render_expressions(f"{OUT}/expressions")
    print("done")
