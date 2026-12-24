"""Hand-drawn cartoon cast: imperfect bean heads, stick limbs, variable-width plum ink.
Run: python make_characters.py  ->  characters/*.png, *.svg
PNG export needs cairosvg (pip install cairosvg) or rsvg-convert; SVGs are always written.
"""
import math, random, subprocess, os, shutil

INK = "#241726"
HEAD = "#fbfaf6"
HEAD_SHADE = "#e2dde6"
LIGHT = math.radians(-135)      # light from upper-left; ink is thicker on the opposite side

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

def ink_ring(pts, w0, var=0.45):
    """Variable-width outline as a filled ring: thick on the shadow (lower-right) side."""
    n = len(pts); outer, inner = [], []
    for i in range(n):
        x0, y0 = pts[i-1]; x1, y1 = pts[i]; x2, y2 = pts[(i+1) % n]
        tx, ty = x2-x0, y2-y0; L = math.hypot(tx, ty) or 1
        nx, ny = ty/L, -tx/L                       # outward normal for clockwise (screen) order
        ang = math.atan2(ny, nx)
        w = w0 * (1 + var*math.cos(ang - (LIGHT + math.pi)))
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
def head_shape(cx, cy, W, f, seed):
    """Imperfect head: an ellipse (H/W ~0.93) with hand-drawn deformations.
    f = +1 facing viewer's right, -1 facing left."""
    def bump(t, c, width):
        d = math.atan2(math.sin(t - c), math.cos(t - c))
        return math.exp(-(d*d) / (2*width*width))
    a, b = W*0.5, W*0.485
    pts = []
    for i in range(200):
        t = 2*math.pi*i/200                       # 0 = right, pi/2 = down (screen coords)
        x, y = math.cos(t), math.sin(t)
        if y > 0:                                  # fuller, slightly flatter lower half
            x = math.copysign(abs(x)**0.88, x); y = math.copysign(abs(y)**0.92, y)
        fx = x*f                                   # +1 = facing side
        tt = math.atan2(y, fx)
        k = 1.0
        k += 0.045*bump(tt, -math.pi/2 - 0.25, 0.22)   # crown: soft point, toward the back
        k += 0.040*bump(tt, 0.30, 0.45)                # cheek bulge on the facing side
        k -= 0.035*bump(tt, math.pi - 0.15, 0.40)      # back of head a little flatter
        k -= 0.020*bump(tt, math.pi/2 + 0.2, 0.30)     # chin slightly tucked
        pts.append((cx + a*x*k, cy + b*y*k))
    return wobble(pts, W*0.008, seed)

BUILDS = {
    "thin":    dict(w=0.62, h=1.22, legs=1.12, egg=0.00),   # tall, narrow (like the top-hat guy)
    "regular": dict(w=1.00, h=1.00, legs=1.00, egg=0.00),
    "chubby":  dict(w=1.30, h=1.02, legs=0.86, egg=0.22),   # wide, round belly
    "stocky":  dict(w=1.15, h=0.90, legs=0.92, egg=0.08),
    "ricks":   dict(w=1.14, h=1.32, legs=0.84, egg=0.16),   # Ricks Clips WWI sack/potato uniform body
    "ricks_stocky": dict(w=1.26, h=1.24, legs=0.82, egg=0.2),
}

def bean_shape(cx, top, w, h, f, seed, egg=0.0):
    ctrl = [( 0.00, 0.00), ( 0.34, 0.05), ( 0.48, 0.30), ( 0.52, 0.62), ( 0.44, 0.92),
            ( 0.05, 1.00), (-0.40, 0.95), (-0.50, 0.66), (-0.44, 0.30), (-0.30, 0.06)]
    # egg > 0: narrower shoulders, fuller belly
    pts = [(cx + x*w*(1 - egg*(1-y)*0.9 + egg*0.35*math.sin(math.pi*y))*f + f*(y-0.5)*w*-0.06, top + y*h) for x, y in ctrl]   # slight lean
    if f < 0: pts = pts[::-1]
    return wobble(catmull(pts), w*0.012, seed)

def stroke(d, s, w=8, color=INK):
    return f'<path d="{d}" stroke="{color}" stroke-width="{w*s}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'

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

# ---------- character (drive-short v2: thick dark legs with a soft knee, forward-turned shoes, thick arms, ball hands) ----------
SHOE = "#2b2230"

def sample_arm(sx, sy, m1x, m1y, elx, ely, m2x, m2y, hx, hy, n=36):
    """The arm path (line -> quadratic elbow -> line) as a polyline."""
    pts = []
    for i in range(6): t = i/6; pts.append((sx + (m1x-sx)*t, sy + (m1y-sy)*t))
    for i in range(24):
        t = i/24
        pts.append(((1-t)**2*m1x + 2*(1-t)*t*elx + t*t*m2x, (1-t)**2*m1y + 2*(1-t)*t*ely + t*t*m2y))
    for i in range(7): t = i/6; pts.append((m2x + (hx-m2x)*t, m2y + (hy-m2y)*t))
    return pts

def sub_poly(pts, a, b):
    """Part of a polyline between arc-length fractions a..b."""
    L = [0.0]
    for i in range(1, len(pts)): L.append(L[-1] + math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]))
    tot = L[-1] or 1; out = []
    for i, p in enumerate(pts):
        u = L[i]/tot
        if a <= u <= b: out.append(p)
    def at(u):
        d = u*tot
        for i in range(1, len(pts)):
            if L[i] >= d:
                k = (d - L[i-1])/((L[i]-L[i-1]) or 1)
                return (pts[i-1][0] + (pts[i][0]-pts[i-1][0])*k, pts[i-1][1] + (pts[i][1]-pts[i-1][1])*k)
        return pts[-1]
    return [at(a)] + out + [at(b)]

def pl(pts):
    return "M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in pts)

def xform(pts, ox, oy, f, s, ang=0.0):
    a = math.radians(ang); ca, sa = math.cos(a), math.sin(a)
    out = []
    for x, y in pts:
        x, y = x*f*s, y*s
        out.append((ox + x*ca - y*sa, oy + x*sa + y*ca))
    return out

def shoe(ax, ay, f, s, col, ang=0.0, kind="shoe", shin=None, leg_w=24):
    """A small dark shoe (or a cowboy boot) at the ankle, toe turned forward (toward f). Sole bottom ~ ay + 11*s."""
    out = ""
    if kind == "boot" and shin is not None:          # boot shaft up the shin
        kx, ky = shin; dx, dy = kx-ax, ky-ay; L = math.hypot(dx, dy) or 1; ux, uy = dx/L, dy/L; nx, ny = -uy, ux
        hgt = 74*s; w = (leg_w + 12)*s/2
        top = (ax + ux*hgt, ay + uy*hgt)
        shaft = [(ax + nx*w, ay + ny*w), (top[0] + nx*w*1.08, top[1] + ny*w*1.08), (top[0] - nx*w*1.08, top[1] - ny*w*1.08), (ax - nx*w, ay - ny*w)]
        out += f'<path d="{poly(shaft)}" fill="{col}" stroke="{INK}" stroke-width="{5.5*s:.1f}" stroke-linejoin="round"/>'
        for k in (0.35, 0.65):                                     # stitched scrolls on the shaft
            px, py = ax + ux*hgt*k, ay + uy*hgt*k
            out += f'<path d="M {px - nx*w*0.6:.1f} {py - ny*w*0.6:.1f} Q {px + ux*10*s:.1f} {py + uy*10*s:.1f} {px + nx*w*0.6:.1f} {py + ny*w*0.6:.1f}" stroke="{mix(col, INK, 0.45)}" stroke-width="{2.4*s:.1f}" fill="none"/>'
        out += f'<path d="M {top[0] + nx*w*1.08:.1f} {top[1] + ny*w*1.08:.1f} L {top[0] - nx*w*1.08:.1f} {top[1] - ny*w*1.08:.1f}" stroke="{mix(col, INK, 0.35)}" stroke-width="{6*s:.1f}"/>'
        foot = [(-16, -12), (2, -14), (22, -9), (44, -1), (52, 5), (46, 10), (-4, 10), (-6, 15), (-19, 15), (-20, 2)]
    else:
        foot = [(-14, -12), (0, -15), (14, -12), (28, -7), (40, -1), (43, 6), (37, 11), (-14, 11), (-19, 3)]
    pts = catmull(xform(foot, ax, ay, f, s, ang), 6)
    if f < 0: pts = pts[::-1]
    cid = f"sh{int(ax*7)}{int(ay*3)}"
    out += f'<path d="{poly(pts)}" fill="{col}"/>'
    out += (f'<clipPath id="{cid}"><path d="{poly(pts)}"/></clipPath><g clip-path="url(#{cid})">'
            f'<path d="{poly(xform([(-30, 7), (60, 7), (60, 20), (-30, 20)], ax, ay, f, s, ang))}" fill="{mix(col, INK, 0.5)}"/>'
            f'<ellipse cx="{xform([(22, -6)], ax, ay, f, s, ang)[0][0]:.1f}" cy="{xform([(22, -6)], ax, ay, f, s, ang)[0][1]:.1f}" rx="{10*s:.1f}" ry="{4*s:.1f}" fill="{mix(col, "#ffffff", 0.22)}" opacity="0.8"/></g>')
    out += ink_ring(pts, 6*s, 0.35)
    return out

def leg_geom(lp, near, f, side, cx, torso_w, hip_y, oy, legs, span, s):
    """hip, knee, ankle points + shoe angle + whether the knee is a real bend (polyline) for a leg pose."""
    hx = cx + side*torso_w*0.19; hy = hip_y - 14*s
    ay = oy - 11*s
    ax = cx + side*torso_w*0.21 + f*3*s
    bent = False; ang = 0.0
    if lp in ("walk1", "walk2"):
        fwd = near == (lp == "walk1")
        if fwd:
            ax = hx + f*legs*0.27; kx = hx + f*legs*0.20; ky = hy + (ay-hy)*0.47; ang = -f*6
        else:
            ay -= 10*s; ax = hx - f*legs*0.24; kx = hx - f*legs*0.02 + f*4*s; ky = hy + (ay-hy)*0.50; ang = f*24; bent = True
    elif lp == "jump" and near:
        ay = oy - legs*0.36; ax = hx + f*legs*0.22; kx = hx + f*legs*0.34; ky = hy + legs*0.26; ang = f*28; bent = True
    elif lp == "jump":
        ax = cx + side*torso_w*0.16 - f*legs*0.05; kx = (hx+ax)/2 + f*9*s; ky = hy + (ay-hy)*0.5
    elif lp == "sit":
        kx = hx + f*span*0.38 + side*16*s; ky = hy + span*0.12; ax = kx + f*span*0.04 + side*4*s; bent = True; ang = 0
    elif lp == "ride":
        kx = hx + f*legs*0.24; ky = hy + span*0.36; ax = kx - f*legs*0.03; bent = True; ang = f*8
    else:
        kx = (hx+ax)/2 + f*9*s; ky = hy + (ay-hy)*0.5
    return (hx, hy), (kx, ky), (ax, ay), ang, bent

def steam_puffs(cx, hcy, W, H, s, f):
    """Little white steam clouds bursting from the sides of an angry head."""
    out = ""
    for side, k in ((-1, 0), (1, 1)):
        for j, (dx, dy, r) in enumerate(((0.58, -0.10, 15), (0.73, -0.30, 20), (0.86, -0.54, 25))):
            px, py = cx + side*W*dx, hcy + H*dy
            rnd = random.Random(int(px*3 + py))
            blob = []
            for i in range(5):
                a = i/5*2*math.pi + rnd.uniform(-0.2, 0.2)
                bx, by = px + math.cos(a)*r*0.55*s, py + math.sin(a)*r*0.45*s
                blob += [(bx + math.cos(t)*r*0.62*s, by + math.sin(t)*r*0.62*s) for t in [q*math.pi/10 for q in range(20)]]
            # convex-ish outline of the puff: sort by angle around the centre, keep the farthest per bin
            bins = {}
            for x, y in blob:
                b = int((math.atan2(y-py, x-px) + math.pi)/(2*math.pi)*40) % 40
                d = math.hypot(x-px, y-py)
                if b not in bins or d > bins[b][0]: bins[b] = (d, (x, y))
            ring = [bins[b][1] for b in sorted(bins)]
            ring = wobble(ring, 1.0*s, int(px))
            out += f'<path d="{poly(ring)}" fill="#f7f6fb"/>'
            out += f'<path d="{poly([(x + 3*s, y + 4*s) for x, y in ring])}" fill="#d9d4e6" opacity="0.55" clip-path="url(#st{int(px)}{int(py)})"/>' if False else ""
            out += ink_ring(ring, 4.2*s, 0.4)
    return out

def character(c, ox, oy):
    s = c.get("scale", 1.0); f = c.get("face_dir", 1)
    W = 200*s; H = 0.93*W
    kid = c.get("kid", False)
    torso_h = (1.0 if kid else 1.15)*H
    legs = (0.95 if kid else 1.55)*H
    torso_w = (0.80 if kid else 0.82)*W
    base_tw = torso_w
    build = BUILDS[c.get("build", "regular")]
    torso_w *= build["w"]; torso_h *= build["h"]; legs *= build["legs"] * c.get("leg_len", 1.0)
    egg = build["egg"]
    arm_k = torso_w / base_tw
    seed = c["seed"]
    lp = c.get("legs_pose", "stand")
    span = legs*0.40 if lp == "sit" else legs*0.60 if lp == "ride" else legs
    g = []
    hip_y = oy - span
    torso_top = hip_y - torso_h + 8*s
    head_cy = torso_top - H*0.5 + 16*s
    cx = ox
    c["_geo"] = dict(W=W, H=H, s=s, f=f, cx=cx, head_cy=head_cy, torso_top=torso_top, torso_h=torso_h, torso_w=torso_w, hip_y=hip_y)

    if c.get("ground_shadow", True) and lp != "ride":
        g.append(f'<ellipse cx="{cx+8*s}" cy="{oy+2*s}" rx="{86*s}" ry="{12*s}" fill="#2a1d3a" opacity="0.10"/>'
                 f'<ellipse cx="{cx+4*s}" cy="{oy}" rx="{54*s}" ry="{7*s}" fill="#2a1d3a" opacity="0.20"/>')

    # ---- legs: THICK dark trouser legs with a soft forward knee, far leg darker, small shoes turned forward ----
    pants = c.get("pants", INK)
    leg_col = c.get("leg_col") or mix(pants, INK, 0.50)
    LW = c.get("leg_w", 25)*s
    for side in (-f, f):
        near = side == f
        if lp == "ride" and not near: continue
        col = leg_col if near else mix(leg_col, INK, 0.30)
        (hx, hy), (kx, ky), (ax, ay), ang, bent = leg_geom(lp, near, f, side, cx, torso_w, hip_y, oy, legs, span, s)
        if bent:
            d = f"M {hx:.1f} {hy:.1f} Q {(hx+kx)/2 + (ky-hy)*0.08*f:.1f} {(hy+ky)/2:.1f} {kx:.1f} {ky:.1f} Q {(kx+ax)/2 - f*3*s:.1f} {(ky+ay)/2:.1f} {ax:.1f} {ay:.1f}"
        else:
            qx, qy = 2*kx - (hx+ax)/2, 2*ky - (hy+ay)/2
            d = f"M {hx:.1f} {hy:.1f} Q {qx:.1f} {qy:.1f} {ax:.1f} {ay:.1f}"
        if c.get("stick_feet"):   # Ricks Clips stick legs: one thin dark line, a short toe kink, no shoe
            g.append(stroke(d, 1, LW, col))
            tx = ax + f*LW*1.9
            g.append(stroke(f"M {ax:.1f} {ay:.1f} L {tx:.1f} {ay + 2*s:.1f}", 1, LW*1.25, col) + f'<circle cx="{tx:.1f}" cy="{ay + 1*s:.1f}" r="{LW*0.72:.1f}" fill="{col}"/>')
            continue
        g.append(stroke(d, 1, LW + 7*s, INK) + stroke(d, 1, LW, col))
        if near:   # soft lit side down the front of the near leg (a lighter tone, not a white line)
            g.append(f'<path d="{d}" transform="translate({-LW*0.22:.1f} 0)" stroke="{mix(col, "#ffffff", 0.16)}" stroke-width="{LW*0.30:.1f}" fill="none" stroke-linecap="round" opacity="0.75"/>')
        if c.get("leg_extra"): g.append(c["leg_extra"]((hx, hy), (kx, ky), (ax, ay), s, f, near, LW))
        g.append(shoe(ax, ay, f, s, c.get("shoes", SHOE), ang, c.get("shoe_kind", "shoe"), (kx, ky), c.get("leg_w", 25)))

    # skirt / coat tails / dress hem (optional, drawn behind the torso)
    if c.get("tails"): g.append(c["tails"](cx, torso_top, torso_w, torso_h, s, f))

    # torso shape (needed by the arms)
    tp = bean_shape(cx, torso_top, torso_w, torso_h, f, seed+1, egg)

    # ---- arms: sleeve (shirt colour, inked) from the shoulder, then a thick dark forearm and a round ball hand ----
    AW = c.get("arm_w", 22)*s
    sleeve_col = c.get("sleeve", c["torso"]); slen = c.get("sleeve_len", 0.45)
    SW = AW + 13*s
    sh_t = 0.15
    arms_cfg = c.get("arms", {})
    after = []         # forearm + hand + held props, drawn after the torso
    hands = {}
    for side in sorted((-1, 1), key=lambda sd: sd == f):   # far arm first
        near = side == f
        pose = arms_cfg.get("near" if near else "far", arms_cfg.get("both", ((0.40, 0.50), (0.44, 0.95))))
        (exr, eyr), (hxr, hyr) = pose
        sy = torso_top + sh_t*torso_h
        cand = [p for p in tp if (p[0]-cx)*side > 0]
        sx = min(cand, key=lambda p: abs(p[1]-sy))[0] - side*4*s
        k_e = max(arm_k, 1.0) if hyr < 0 else arm_k
        elx, ely = cx + side*exr*W*k_e, torso_top + eyr*torso_h
        hx, hy = cx + side*hxr*W*(k_e if hxr > 0.3 else 1.0), torso_top + hyr*torso_h
        m1x, m1y = (sx+elx)/2 + side*3*s, (sy+ely)/2
        m2x, m2y = (elx+hx)/2, (ely+hy)/2
        P = sample_arm(sx, sy, m1x, m1y, elx, ely, m2x, m2y, hx, hy)
        L = sum(math.hypot(P[i][0]-P[i-1][0], P[i][1]-P[i-1][1]) for i in range(1, len(P))) or 1
        hr = c.get("hand_r", 17)*s
        sl = min(slen, max(0.0, 1 - (hr + 6*s)/L))
        cuffed = 0.02 < sl < 0.98
        rf = (SW/2 + 3.5*s)/L if cuffed else 0.0      # stop the round-capped sleeve so its cap never pokes past the opening
        if sl > 0.02:
            sp = sub_poly(P, 0, max(0.01, sl - rf))
            g.append(stroke(pl(sp), 1, SW + 7*s, INK) + stroke(pl(sp), 1, SW, sleeve_col))
            g.append(f'<path d="{pl(sp)}" transform="translate({SW*0.16:.1f} {SW*0.08:.1f})" stroke="{mix(sleeve_col, "#1b1030", 0.22)}" stroke-width="{SW*0.35:.1f}" fill="none" stroke-linecap="round" opacity="0.55"/>')
        fp = sub_poly(P, max(0.0, sl - 0.04), 1.0) if sl > 0.02 else P
        a = ""
        if sl > 0.02 and sl < 0.98:         # cuff
            cxx, cyy = sub_poly(P, sl, sl)[0]
            a += f'<circle cx="{cxx:.1f}" cy="{cyy:.1f}" r="{(SW+7*s)/2:.1f}" fill="{INK}"/><circle cx="{cxx:.1f}" cy="{cyy:.1f}" r="{SW/2:.1f}" fill="{mix(sleeve_col, "#1b1030", 0.12)}"/>' if False else ""
        a += stroke(pl(fp), 1, AW, c.get("arm_col", INK))
        if cuffed:   # sleeve opening: a FLAT (butt-capped) end drawn over the forearm with a thin ink rim; no round blob
            ep = sub_poly(P, max(0.0, sl - rf - 0.03), sl)
            (x0, y0), (x1, y1) = ep[-2] if len(ep) > 1 else ep[0], ep[-1]
            dl = math.hypot(x1 - x0, y1 - y0) or 1; ux, uy = (x1 - x0)/dl, (y1 - y0)/dl
            rim = ep + [(x1 + ux*3.5*s, y1 + uy*3.5*s)]
            a += f'<path d="{pl(rim)}" stroke="{INK}" stroke-width="{SW + 7*s:.1f}" fill="none" stroke-linecap="butt" stroke-linejoin="round"/>'
            a += f'<path d="{pl(ep)}" stroke="{sleeve_col}" stroke-width="{SW:.1f}" fill="none" stroke-linecap="butt" stroke-linejoin="round"/>'
            sh = sub_poly(P, max(0.0, sl - rf - 0.03), max(0.0, sl - 0.06))
            if len(sh) > 1:
                a += f'<path d="{pl(sh)}" transform="translate({SW*0.16:.1f} {SW*0.08:.1f})" stroke="{mix(sleeve_col, "#1b1030", 0.22)}" stroke-width="{SW*0.35:.1f}" fill="none" stroke-linecap="butt" opacity="0.55"/>'
        hold = c.get("hold", {}).get("near" if near else "far")
        if hold: a += hold(hx, hy, s, side, f)
        if (c.get("no_hand") or {}).get("near" if near else "far"): pass
        else:
            fist = c.get("fist") == ("near" if near else "far")
            r = hr*(1.35 if fist else 1.0)
            a += f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="{r:.1f}" fill="{c.get("hand_col", INK)}"/>'
            if fist:     # knuckle creases + shake marks
                a += f'<path d="M {hx-r*0.55:.1f} {hy-r*0.15:.1f} Q {hx:.1f} {hy-r*0.45:.1f} {hx+r*0.55:.1f} {hy-r*0.15:.1f}" stroke="#4a3a52" stroke-width="{2.6*s:.1f}" fill="none"/>'
                for k, (dx, dy) in enumerate(((-1.9, -0.6), (1.9, -0.6), (-1.6, 0.6), (1.6, 0.6))):
                    sgn = 1 if dx > 0 else -1
                    x0, y0 = hx + dx*r, hy + dy*r - 4*s
                    a += stroke(f"M {x0:.1f} {y0:.1f} q {sgn*7*s:.1f} {-9*s:.1f} 0 {-18*s:.1f}", s, 4.5, INK)
            if c.get("point") == ("near" if near else "far"):   # pointing finger
                ang = math.atan2(hy - P[-6][1], hx - P[-6][0])
                fx2, fy2 = hx + math.cos(ang)*hr*1.9, hy + math.sin(ang)*hr*1.9
                a += stroke(f"M {hx:.1f} {hy:.1f} L {fx2:.1f} {fy2:.1f}", 1, hr*0.85, c.get("hand_col", INK))
            if c.get("palms_up"):        # open palm: a little thumb nub on top
                a += f'<ellipse cx="{hx - side*hr*0.3:.1f}" cy="{hy - hr*0.85:.1f}" rx="{hr*0.42:.1f}" ry="{hr*0.55:.1f}" fill="{c.get("hand_col", INK)}"/>'
        if c.get("arms_behind_torso") and not near: g.append(a)
        else: after.append(a)
        hands["near" if near else "far"] = (hx, hy)
    c["_hands"] = hands

    # ---- torso ----
    tpath = poly(tp); cid = f"tc{c['id']}{seed}"
    g.append(f'<clipPath id="{cid}"><path d="{tpath}"/></clipPath>')
    tc = c["torso"]; gid = f"tg{c['id']}{seed}"
    g.append(f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="1" y2="1">'
             f'<stop offset="0" stop-color="{mix(tc, "#fff4dc", 0.18)}"/><stop offset="0.5" stop-color="{tc}"/>'
             f'<stop offset="1" stop-color="{mix(tc, "#1b1030", 0.30)}"/></linearGradient></defs>')
    g.append(f'<path d="{tpath}" fill="url(#{gid})"/>')
    g.append(f'<g clip-path="url(#{cid})">'
             + c.get("torso_extra", lambda *a: "")(cx, torso_top, torso_w, torso_h, s) +
             f'<ellipse cx="{cx+torso_w*0.62}" cy="{torso_top+torso_h*0.6}" rx="{torso_w*0.40}" ry="{torso_h*0.8}" fill="#1b1030" opacity="0.16"/>'
             + (speckle(cx-torso_w*0.6, torso_top, torso_w*1.2, torso_h, seed+5, int(160*s), s, [("#000000", 0.08), ("#ffffff", 0.10)]) if c.get("grain", True) else "")
             + f'<ellipse cx="{cx+4*s}" cy="{torso_top+2*s}" rx="{torso_w*0.50}" ry="{torso_h*0.15}" fill="#1b1030" opacity="0.20"/>'
             + f'<ellipse cx="{cx}" cy="{torso_top+torso_h*1.02}" rx="{torso_w*0.7}" ry="{torso_h*0.13}" fill="#1b1030" opacity="0.16"/>' +
             '</g>')
    g.append(ink_ring(tp, 9*s, 0.5))
    if c.get("torso_over"): g.append(c["torso_over"](cx, torso_top, torso_w, torso_h, s, f))
    g += after
    if c.get("shoulder_over"): g.append(c["shoulder_over"](cx, torso_top, torso_w, torso_h, s, f, tp))

    # back hair / hat back (drawn behind head)
    if "behind" in c: g.append(c["behind"](cx, head_cy, W, H, s, f))

    # ---- head ----
    hp = head_shape(cx, head_cy, W, f, seed)
    hpath = poly(hp); hid = f"hc{c['id']}{seed}"
    g.append(f'<clipPath id="{hid}"><path d="{hpath}"/></clipPath>')
    rg = f"hg{c['id']}{seed}"
    skin = c.get("skin")
    if skin:
        dark = c.get("skin_dark", mix(skin, "#7a4a44", 0.22))
        h_lit, h_mid, h_dark = mix(skin, "#fffaf2", 0.30), skin, dark
        h_shade = c.get("skin_shade", mix(skin, "#7a4a5a", 0.28))
    else:
        h_lit, h_mid, h_dark, h_shade = "#fffdf8", HEAD, "#d9d3df", HEAD_SHADE
    g.append(f'<defs><radialGradient id="{rg}" cx="0.40" cy="0.36" r="0.72">'
             f'<stop offset="0" stop-color="{h_lit}"/><stop offset="0.62" stop-color="{h_mid}"/>'
             f'<stop offset="1" stop-color="{h_dark}"/></radialGradient></defs>')
    g.append(f'<path d="{hpath}" fill="url(#{rg})"/>')
    g.append(f'<g clip-path="url(#{hid})"><ellipse cx="{cx+W*0.34}" cy="{head_cy+H*0.46}" rx="{W*0.55}" ry="{H*0.40}" fill="{h_shade}" opacity="0.75"/>'
             f'<ellipse cx="{cx-W*0.04}" cy="{head_cy+H*0.02}" rx="{W*0.52}" ry="{H*0.50}" fill="url(#{rg})"/>'
             + (c["head_extra"](cx, head_cy, W, H, s, f) if c.get("head_extra") else "") + '</g>')
    g.append(ink_ring(hp, 9.5*s, 0.5))

    fx = cx + f*W*0.10; ey = head_cy + H*0.09
    if c.get("face_over_hat"):
        if "hat" in c: g.append(c["hat"](cx, head_cy, W, H, s, f, hp))
        g.append(c["face"](fx, ey, W, H, s, f))
    else:
        g.append(c["face"](fx, ey, W, H, s, f))
        if "hat" in c: g.append(c["hat"](cx, head_cy, W, H, s, f, hp))
    if c.get("steam"): g.append(steam_puffs(cx, head_cy, W, H, s, f))
    if "prop" in c: g.append(c["prop"](c["_hands"], s, f))
    body = "\n".join(g)
    lean = c.get("lean", 0)
    if lean: body = f'<g transform="rotate({lean*f:.1f} {ox:.1f} {oy:.1f})">{body}</g>'
    return body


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
