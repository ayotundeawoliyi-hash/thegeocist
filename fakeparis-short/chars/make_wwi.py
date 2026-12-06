"""WWI cast for "The Fake Paris of World War I", drawn to match the Ricks Clips WWI short
(fakeparis-short/ref/ricks_tree_*.jpg): big round white heads with a thick ink outline, big circle eyes with
dot pupils, short thick brows, small mouths, a sack/bean uniform body with printed pockets, belts and pouches,
thin dark stick limbs with ball hands, and a speckled steel helmet that sits low on the head.

Run:  python3 make_wwi.py [name_prefix ...]
  -> iceland-short/public/fakeparis/chars/<char>_<pose>_<face>.png  (600x1000 frame rendered at 900x1500,
     soles at 95.5 % down, like the drive cast)
"""
import math, os, sys, random
import cairosvg

OUT = "/home/user/thegeocist/iceland-short/public/fakeparis/chars"
INK = "#231a22"
LIMB = "#2b2028"
W, H = 600, 1000
FEET = 955
PX = 900

def mix(a, b, t):
    a = a.lstrip("#"); b = b.lstrip("#")
    ca = [int(a[i:i + 2], 16) for i in (0, 2, 4)]; cb = [int(b[i:i + 2], 16) for i in (0, 2, 4)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(ca, cb))

def cat(ctrl, per=16, closed=True):
    n = len(ctrl); out = []
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0 = ctrl[i - 1] if (closed or i > 0) else ctrl[0]
        p1, p2 = ctrl[i], ctrl[(i + 1) % n]
        p3 = ctrl[(i + 2) % n] if (closed or i + 2 < n) else ctrl[-1]
        for k in range(per):
            t = k / per; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    if not closed: out.append(ctrl[-1])
    return out

def P(pts, close=True):
    return "M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in pts) + (" Z" if close else "")

def line(pts, w, col=LIMB, cap="round"):
    return f'<path d="{P(pts, False)}" stroke="{col}" stroke-width="{w:.1f}" fill="none" stroke-linecap="{cap}" stroke-linejoin="round"/>'

def quad(a, c, b, n=14):
    return [((1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]) for t in [i / n for i in range(n + 1)]]

_gid = [0]
def gid(p="g"):
    _gid[0] += 1; return f"{p}{_gid[0]}"

def speckle(clip, x0, y0, w, h, base, seed, n=160):
    r = random.Random(seed); s = f'<g clip-path="url(#{clip})">'
    for _ in range(n):
        x, y = x0 + r.random() * w, y0 + r.random() * h; rr = 1.2 + r.random() * 2.6
        c = mix(base, "#ffffff", 0.35) if r.random() < 0.45 else mix(base, INK, 0.35)
        s += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rr:.1f}" fill="{c}" opacity="{0.35 + r.random() * 0.4:.2f}"/>'
    return s + "</g>"

# ---------------------------------------------------------------- head + face
class Head:
    def __init__(s, cx, cy, R, f):
        s.cx, s.cy, s.R, s.f = cx, cy, R, f

def head_pts(h):
    # a round head, a touch wider than tall, slightly fuller at the jaw
    pts = []
    for i in range(72):
        a = i / 72 * 2 * math.pi; c, sn = math.cos(a), math.sin(a)
        rx = h.R * 1.04 * (1 + 0.03 * max(0, sn)); ry = h.R * (0.97 + 0.03 * max(0, sn))
        e = 2.25; x = math.copysign(abs(c) ** (2 / e), c) * rx; y = math.copysign(abs(sn) ** (2 / e), sn) * ry
        pts.append((h.cx + x, h.cy + y))
    return pts

def draw_head(h, skin="#ffffff"):
    g = gid("hg"); pts = head_pts(h)
    out = (f'<defs><radialGradient id="{g}" cx="{0.42 - 0.08 * h.f:.2f}" cy="0.36" r="0.78">'
           f'<stop offset="0" stop-color="{skin}"/><stop offset="0.62" stop-color="{mix(skin, "#f1e6e8", 0.5)}"/>'
           f'<stop offset="1" stop-color="{mix(skin, "#d9c6cc", 0.85)}"/></radialGradient></defs>')
    out += f'<path d="{P(pts)}" fill="url(#{g})" stroke="{INK}" stroke-width="9.5" stroke-linejoin="round"/>'
    return out

def eye_xy(h):
    dx = h.R * 0.29; ox = h.f * h.R * 0.15; y = h.cy - h.R * 0.1
    return (h.cx + ox - dx, y), (h.cx + ox + dx, y)

def round_eye(x, y, r, look=(0, 0), pr=None):
    pr = pr or r * 0.34
    return (f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="6.5"/>'
            f'<circle cx="{x + look[0] * r * 0.22:.1f}" cy="{y + look[1] * r * 0.22:.1f}" r="{pr:.1f}" fill="{INK}"/>')

def half_eye(x, y, r, look=(0, 0.2), lid=0.15):
    """a half-lidded eye: the lower part of the circle with a straight heavy lid line across"""
    g = gid("he"); top = y - r * lid
    out = f'<clipPath id="{g}"><rect x="{x - r - 6:.1f}" y="{top:.1f}" width="{2 * r + 12:.1f}" height="{r * 2 + 6:.1f}"/></clipPath>'
    out += f'<g clip-path="url(#{g})"><circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="7"/>'
    out += f'<circle cx="{x + look[0] * r * 0.3:.1f}" cy="{y + r * 0.32:.1f}" r="{r * 0.34:.1f}" fill="{INK}"/></g>'
    out += line([(x - r - 3, top), (x + r + 3, top)], 8, INK)
    return out

def brow(x, y, r, ang, side, w=8.5, ln=1.0):
    """short thick brow; ang > 0 raises the inner end (worried), < 0 lowers it (angry)"""
    L = r * 0.95 * ln; a = math.radians(ang) * side
    x0, y0 = x - side * L * 0.55, y; x1, y1 = x + side * L * 0.55, y
    # rotate about centre
    def rot(px, py):
        dx, dy = px - x, py - y; return (x + dx * math.cos(a) - dy * math.sin(a), y + dx * math.sin(a) + dy * math.cos(a))
    p0, p1 = rot(x0, y0), rot(x1, y1); mid = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 - r * 0.12)
    return line(quad(p0, mid, p1), w, INK)

def closed_eye(x, y, r, kind="flat"):
    if kind == "flat":       # calm / sleepy: a flat line with a slight droop
        return line(quad((x - r * 0.75, y), (x, y + r * 0.18), (x + r * 0.75, y)), 7.5, INK)
    if kind == "arc":        # shut tight, curved down (the ref's gritted-teeth soldiers)
        return line(quad((x - r * 0.75, y - r * 0.15), (x, y + r * 0.55), (x + r * 0.75, y - r * 0.15)), 7.5, INK)
    if kind == "happy":      # ^ arcs
        return line(quad((x - r * 0.7, y + r * 0.25), (x, y - r * 0.55), (x + r * 0.7, y + r * 0.25)), 8, INK)
    if kind == "squeeze":    # > <  squeezed shut
        return line([(x - r * 0.7, y - r * 0.4), (x + r * 0.35, y), (x - r * 0.7, y + r * 0.4)], 7.5, INK)
    return ""

def mouth(h, kind):
    x, y, R = h.cx + h.f * h.R * 0.16, h.cy + h.R * (0.5 if getattr(h, "mous", None) else 0.36), h.R
    if kind == "flat":
        return line([(x - R * 0.1, y), (x + R * 0.1, y)], 7, INK)
    if kind == "small_frown":
        return line(quad((x - R * 0.13, y + R * 0.04), (x, y - R * 0.06), (x + R * 0.13, y + R * 0.04)), 7, INK)
    if kind == "tick":       # tiny vertical tick (calm, ref British soldier)
        return line([(x, y - R * 0.05), (x, y + R * 0.06)], 6.5, INK)
    if kind == "smile":
        return line(quad((x - R * 0.17, y - R * 0.03), (x, y + R * 0.1), (x + R * 0.17, y - R * 0.03)), 7, INK)
    if kind == "smirk":
        return line(quad((x - R * 0.16, y + R * 0.03), (x + R * 0.02, y + R * 0.06), (x + h.f * R * 0.2 if h.f else x + R * 0.2, y - R * 0.08)), 7, INK)
    if kind == "o":
        return f'<ellipse cx="{x:.1f}" cy="{y + R * 0.02:.1f}" rx="{R * 0.07:.1f}" ry="{R * 0.09:.1f}" fill="{INK}"/>'
    if kind == "O":
        return (f'<ellipse cx="{x:.1f}" cy="{y + R * 0.05:.1f}" rx="{R * 0.15:.1f}" ry="{R * 0.2:.1f}" fill="#3a1820" stroke="{INK}" stroke-width="6"/>'
                f'<ellipse cx="{x:.1f}" cy="{y + R * 0.17:.1f}" rx="{R * 0.08:.1f}" ry="{R * 0.05:.1f}" fill="#d9576a"/>')
    if kind == "wavy":
        pts = [(x - R * 0.2 + i * R * 0.4 / 12, y + math.sin(i / 12 * math.pi * 3) * R * 0.035) for i in range(13)]
        return line(pts, 6.5, INK)
    if kind in ("teeth", "teeth_wide"):
        w = R * (0.3 if kind == "teeth" else 0.42); hh = R * (0.2 if kind == "teeth" else 0.22)
        out = f'<rect x="{x - w / 2:.1f}" y="{y - hh / 2:.1f}" width="{w:.1f}" height="{hh:.1f}" rx="{hh * 0.35:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="6"/>'
        n = 4 if kind == "teeth" else 6
        for i in range(1, n): out += line([(x - w / 2 + w * i / n, y - hh / 2 + 2), (x - w / 2 + w * i / n, y + hh / 2 - 2)], 3.5, INK)
        out += line([(x - w / 2 + 3, y), (x + w / 2 - 3, y)], 3.5, INK)
        return out
    if kind == "grin":       # wide open D smile with a tongue
        a, b = (x - R * 0.3, y - R * 0.06), (x + R * 0.3, y - R * 0.06)
        pts = [a, b] + quad(b, (x, y + R * 0.5), a)[1:]
        g = gid("mo")
        return (f'<clipPath id="{g}"><path d="{P(pts)}"/></clipPath><path d="{P(pts)}" fill="#3a1820"/>'
                f'<g clip-path="url(#{g})"><ellipse cx="{x:.1f}" cy="{y + R * 0.3:.1f}" rx="{R * 0.16:.1f}" ry="{R * 0.1:.1f}" fill="#d9576a"/>'
                f'<rect x="{a[0]:.1f}" y="{a[1] - 2:.1f}" width="{R * 0.6:.1f}" height="{R * 0.08:.1f}" fill="#ffffff"/></g>'
                f'<path d="{P(pts)}" fill="none" stroke="{INK}" stroke-width="6.5" stroke-linejoin="round"/>')
    if kind == "yell":
        pts = cat([(x - R * 0.2, y - R * 0.05), (x, y - R * 0.12), (x + R * 0.2, y - R * 0.05), (x + R * 0.14, y + R * 0.26), (x - R * 0.14, y + R * 0.26)], 10)
        g = gid("my")
        return (f'<clipPath id="{g}"><path d="{P(pts)}"/></clipPath><path d="{P(pts)}" fill="#3a1820"/>'
                f'<g clip-path="url(#{g})"><ellipse cx="{x:.1f}" cy="{y + R * 0.26:.1f}" rx="{R * 0.13:.1f}" ry="{R * 0.08:.1f}" fill="#d9576a"/></g>'
                f'<path d="{P(pts)}" fill="none" stroke="{INK}" stroke-width="6.5"/>')
    return ""

def sweat(h):
    x, y = h.cx - h.f * h.R * 0.72, h.cy - h.R * 0.32
    return (f'<path d="M {x:.1f} {y - 24:.1f} Q {x + 13:.1f} {y + 2:.1f} {x:.1f} {y + 10:.1f} Q {x - 13:.1f} {y + 2:.1f} {x:.1f} {y - 24:.1f} Z" '
            f'fill="#8fd0ff" stroke="{INK}" stroke-width="4"/>')

FACES = ["shock", "stare", "wow", "worry", "calm", "grit", "smug", "grin", "angry", "yell", "susp", "sad"]

def draw_face(h, kind):
    (lx, ly), (rx, ry) = eye_xy(h); r = h.R * 0.215; f = h.f; out = ""
    look = (f * 0.6, 0.0)
    if kind in ("shock", "wow", "stare", "worry", "angry", "sad"):
        pr = r * (0.24 if kind in ("shock", "wow", "angry") else 0.3)
        lk = (f * 0.4, 0.55) if kind == "sad" else look
        out += round_eye(lx, ly, r, lk, pr) + round_eye(rx, ry, r, lk, pr)
        by = ly - r * 1.38
        if kind == "shock": out += brow(lx, by - 6, r, 8, -1) + brow(rx, by - 6, r, 8, 1)
        if kind == "wow": out += brow(lx, by - 10, r, 4, -1) + brow(rx, by - 10, r, 4, 1)
        if kind == "stare":   # the ref "staring" look: one brow down, one level
            out += brow(lx, by + 4, r, -14, -1) + brow(rx, by - 2, r, 0, 1)
        if kind == "worry": out += brow(lx, by, r, 22, -1) + brow(rx, by, r, 22, 1)
        if kind == "angry": out += brow(lx, by + 10, r, -26, -1, 10) + brow(rx, by + 10, r, -26, 1, 10)
        if kind == "sad": out += brow(lx, by + 2, r, 18, -1) + brow(rx, by + 2, r, 18, 1)
        out += mouth(h, {"shock": "o", "wow": "O", "stare": "small_frown", "worry": "wavy", "angry": "teeth", "sad": "small_frown"}[kind])
        if kind == "worry": out += sweat(h)
    elif kind in ("calm", "grit", "grin", "yell"):
        ck = {"calm": "flat", "grit": "arc", "grin": "happy", "yell": "squeeze"}[kind]
        if kind == "yell":
            out += closed_eye(lx, ly, r, "squeeze")
            out += line([(rx + r * 0.7, ry - r * 0.4), (rx - r * 0.35, ry), (rx + r * 0.7, ry + r * 0.4)], 7.5, INK)
            out += brow(lx, ly - r * 1.2, r, -24, -1, 10) + brow(rx, ry - r * 1.2, r, -24, 1, 10)
        else:
            out += closed_eye(lx, ly, r, ck) + closed_eye(rx, ry, r, ck)
            if kind == "grit": out += brow(lx, ly - r * 1.1, r, -8, -1, 7) + brow(rx, ry - r * 1.1, r, -8, 1, 7)
        out += mouth(h, {"calm": "tick", "grit": "teeth", "grin": "grin", "yell": "yell"}[kind])
    elif kind in ("smug", "susp"):
        out += half_eye(lx, ly, r, (f * 0.5, 0), 0.05 if kind == "smug" else -0.05) + half_eye(rx, ry, r, (f * 0.5, 0), 0.05 if kind == "smug" else -0.05)
        if kind == "smug": out += brow(lx, ly - r * 1.25, r, -6, -1) + brow(rx, ry - r * 1.45, r, 10, 1)
        else: out += brow(lx, ly - r * 1.05, r, -18, -1) + brow(rx, ry - r * 1.3, r, 0, 1)
        out += mouth(h, "smirk" if kind == "smug" else "flat")
    return out

def moustache(h, kind="walrus", col="#2a1d1f"):
    x, y, R = h.cx + h.f * h.R * 0.16, h.cy + h.R * 0.26, h.R
    if kind == "walrus":
        pts = cat([(x - R * 0.36, y + R * 0.14), (x - R * 0.2, y - R * 0.04), (x, y - R * 0.02), (x + R * 0.2, y - R * 0.04), (x + R * 0.36, y + R * 0.14), (x + R * 0.12, y + R * 0.08), (x, y + R * 0.1), (x - R * 0.12, y + R * 0.08)], 8)
        return f'<path d="{P(pts)}" fill="{col}" stroke="{INK}" stroke-width="3"/>'
    if kind == "curl":       # waxed, curled tips (the lighting man)
        out = ""
        for sd in (-1, 1):
            pts = quad((x, y + R * 0.06), (x + sd * R * 0.18, y + R * 0.02), (x + sd * R * 0.3, y + R * 0.0))
            out += line(pts, 11, col)
            cx2, cy2 = x + sd * R * 0.31, y - R * 0.02
            out += f'<path d="M {cx2:.1f} {cy2 + 4:.1f} q {sd * 10:.1f} -4 {sd * 6:.1f} -12 q {sd * -4:.1f} -5 {sd * -9:.1f} 0" stroke="{col}" stroke-width="5.5" fill="none" stroke-linecap="round"/>'
        return out
    if kind == "brush":
        return f'<rect x="{x - R * 0.2:.1f}" y="{y - R * 0.05:.1f}" width="{R * 0.4:.1f}" height="{R * 0.11:.1f}" rx="{R * 0.05:.1f}" fill="{col}"/>'
    return ""

# ---------------------------------------------------------------- hats
def hat_adrian(h, col="#7d8ca3"):
    cx, cy, R, f = h.cx + h.f * h.R * 0.05, h.cy, h.R, h.f
    rim = cy - R * 0.33
    dark, light = mix(col, INK, 0.35), mix(col, "#ffffff", 0.3)
    out = ""
    # brim: a thin flared lens just wider than the dome, the front peak dipping toward the face side
    brim = cat([(cx - R * 1.24, rim + R * 0.05), (cx - R * 0.6, rim - R * 0.06), (cx + R * 0.6, rim - R * 0.06), (cx + R * 1.24, rim + R * 0.05),
                (cx + f * R * 0.5 + R * 0.5, rim + R * 0.2), (cx + f * R * 0.2, rim + R * 0.22), (cx - R * 0.6, rim + R * 0.16)], 10)
    out += f'<path d="{P(brim)}" fill="{dark}" stroke="{INK}" stroke-width="8" stroke-linejoin="round"/>'
    dome = [(cx + math.cos(a) * R * 1.0, rim + math.sin(a) * R * 0.86) for a in [math.pi + i * math.pi / 40 for i in range(41)]]
    dome += [(cx + R * 1.0, rim + R * 0.04), (cx - R * 1.0, rim + R * 0.04)]
    g = gid("ad"); gr = gid("adg")
    out += (f'<defs><linearGradient id="{gr}" x1="0" x2="1" y1="0" y2="0.3"><stop offset="0" stop-color="{light}"/><stop offset="0.45" stop-color="{col}"/><stop offset="1" stop-color="{dark}"/></linearGradient>'
            f'<clipPath id="{g}"><path d="{P(dome)}"/></clipPath></defs>')
    out += f'<path d="{P(dome)}" fill="url(#{gr})"/>'
    out += speckle(g, cx - R, rim - R, 2 * R, R * 1.05, col, int(cx * 3 + cy))
    # soft highlight stripe + rim band
    out += f'<g clip-path="url(#{g})"><path d="M {cx - R * 0.55:.1f} {rim - R * 0.62:.1f} Q {cx - R * 0.2:.1f} {rim - R * 0.86:.1f} {cx + R * 0.15:.1f} {rim - R * 0.8:.1f}" stroke="#ffffff" stroke-opacity="0.45" stroke-width="{R * 0.1:.1f}" fill="none" stroke-linecap="round"/>'
    out += f'<rect x="{cx - R * 1.1:.1f}" y="{rim - R * 0.13:.1f}" width="{R * 2.2:.1f}" height="{R * 0.17:.1f}" fill="{dark}" opacity="0.55"/></g>'
    out += f'<path d="{P(dome)}" fill="none" stroke="{INK}" stroke-width="8.5" stroke-linejoin="round"/>'
    out += line([(cx - R * 1.0, rim - R * 0.12), (cx + R * 1.0, rim - R * 0.12)], 4.5, INK)
    # crest ridge along the top (seen from the front: a narrow raised fin on the dome centre line)
    kx = cx + f * R * 0.12
    crest = cat([(kx - R * 0.09, rim - R * 0.8), (kx - R * 0.04, rim - R * 0.93), (kx + R * 0.04, rim - R * 0.93), (kx + R * 0.09, rim - R * 0.8), (kx + R * 0.06, rim - R * 0.55), (kx - R * 0.06, rim - R * 0.55)], 8)
    out += f'<path d="{P(crest)}" fill="{light}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>'
    # grenade badge
    bx, by = kx, rim - R * 0.36
    out += f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="{R * 0.085:.1f}" fill="#c8b06a" stroke="{INK}" stroke-width="4"/>'
    out += line([(bx, by - R * 0.08), (bx + 3, by - R * 0.19)], 4.5, "#c8b06a") + line([(bx - 4, by - R * 0.2), (bx + 8, by - R * 0.22)], 3.5, "#c8b06a")
    # side rivet + chin strap
    for sd in (-1, 1):
        out += f'<circle cx="{cx + sd * R * 0.86:.1f}" cy="{rim - R * 0.26:.1f}" r="5" fill="{dark}" stroke="{INK}" stroke-width="3"/>'
    sx = cx - f * R * 0.9
    out += line([(sx, rim + R * 0.12), (sx + f * R * 0.06, cy + R * 0.55), (cx - f * R * 0.62, cy + R * 0.88)], 4.5, "#c98a62")
    return out

def hat_kepi(h):
    cx, cy, R, f = h.cx + h.f * R_(h) * 0.06, h.cy, h.R, h.f
    base = cy - R * 0.62; top = cy - R * 1.42; wb, wt = R * 0.86, R * 0.74
    body = [(cx - wb, base), (cx - wt, top + R * 0.06), (cx - wt + 8, top), (cx + wt - 8, top), (cx + wt, top + R * 0.06), (cx + wb, base)]
    g = gid("kp"); out = f'<defs><clipPath id="{g}"><path d="{P(body)}"/></clipPath></defs>'
    out += f'<path d="{P(body)}" fill="#b5242c"/>'
    out += f'<g clip-path="url(#{g})"><rect x="{cx - R:.1f}" y="{base - R * 0.32:.1f}" width="{2 * R:.1f}" height="{R * 0.34:.1f}" fill="#24304f"/>'
    for k in range(3): out += line([(cx - R, top + R * 0.12 + k * 9), (cx + R, top + R * 0.12 + k * 9)], 3.5, "#e2be52")
    out += line([(cx - R, base - R * 0.33), (cx + R, base - R * 0.33)], 5, "#e2be52")
    out += f'<rect x="{cx + R * 0.25:.1f}" y="{top:.1f}" width="{R * 0.5:.1f}" height="{base - top:.1f}" fill="#000" opacity="0.18"/>'
    # oak-leaf embroidery on the band
    for k in range(5): out += f'<ellipse cx="{cx - R * 0.6 + k * R * 0.3:.1f}" cy="{base - R * 0.16:.1f}" rx="{R * 0.09:.1f}" ry="{R * 0.045:.1f}" fill="#e2be52" transform="rotate({(-1) ** k * 25} {cx - R * 0.6 + k * R * 0.3:.1f} {base - R * 0.16:.1f})"/>'
    out += '</g>'
    out += f'<path d="{P(body)}" fill="none" stroke="{INK}" stroke-width="8" stroke-linejoin="round"/>'
    out += f'<ellipse cx="{cx:.1f}" cy="{top + 2:.1f}" rx="{wt - 4:.1f}" ry="{R * 0.08:.1f}" fill="#c8323a" stroke="{INK}" stroke-width="6"/>'
    vis = cat([(cx - R * 0.85, base - 4), (cx + R * 0.85, base - 4), (cx + f * R * 0.3 + R * 0.55, base + R * 0.2), (cx + f * R * 0.3 - R * 0.55, base + R * 0.2)], 8)
    out += f'<path d="{P(vis)}" fill="#141318" stroke="{INK}" stroke-width="6"/>'
    out += f'<circle cx="{cx - f * R * 0.75:.1f}" cy="{base - R * 0.06:.1f}" r="6" fill="#e2be52" stroke="{INK}" stroke-width="2.5"/>'
    return out

def R_(h): return h.R

def hat_bowler(h):
    cx, cy, R, f = h.cx + h.f * h.R * 0.04, h.cy, h.R, h.f
    base = cy - R * 0.6
    out = f'<ellipse cx="{cx:.1f}" cy="{base:.1f}" rx="{R * 1.12:.1f}" ry="{R * 0.17:.1f}" fill="#1e1a1e" stroke="{INK}" stroke-width="7"/>'
    dome = [(cx + math.cos(a) * R * 0.76, base - R * 0.05 + math.sin(a) * R * 0.82) for a in [math.pi + i * math.pi / 30 for i in range(31)]]
    g = gid("bw")
    out += f'<defs><radialGradient id="{g}" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#4a4048"/><stop offset="1" stop-color="#151215"/></radialGradient></defs>'
    out += f'<path d="{P(dome)}" fill="url(#{g})" stroke="{INK}" stroke-width="7"/>'
    out += f'<rect x="{cx - R * 0.76:.1f}" y="{base - R * 0.24:.1f}" width="{R * 1.52:.1f}" height="{R * 0.16:.1f}" fill="#6e2a2e"/>'
    out += f'<path d="M {cx - R * 0.4:.1f} {base - R * 0.62:.1f} Q {cx - R * 0.2:.1f} {base - R * 0.8:.1f} {cx + R * 0.05:.1f} {base - R * 0.78:.1f}" stroke="#fff" stroke-opacity="0.35" stroke-width="7" fill="none" stroke-linecap="round"/>'
    return out

def hat_aviator(h):
    """leather flying helmet with ear flaps and goggles pushed up on the forehead"""
    cx, cy, R, f = h.cx, h.cy, h.R, h.f
    col, dark = "#7a4a2a", "#4e2c18"
    outer = [(cx + math.cos(a) * R * 1.08, cy - R * 0.08 + math.sin(a) * R * 1.02) for a in [i * 2 * math.pi / 60 for i in range(60)]]
    outer = [(x, min(y, cy + R * 0.55)) for x, y in outer]
    hole = [(cx + h.f * R * 0.08 + math.cos(a) * R * 0.8, cy + R * 0.22 + math.sin(a) * R * 0.8) for a in [-i * 2 * math.pi / 60 for i in range(60)]]
    g = gid("av")
    out = f'<defs><linearGradient id="{g}" x1="0" x2="1"><stop offset="0" stop-color="{mix(col, "#ffffff", 0.2)}"/><stop offset="1" stop-color="{dark}"/></linearGradient></defs>'
    co = gid("avc")
    out += f'<defs><clipPath id="{co}"><path d="{P(outer)}"/></clipPath></defs>'
    out += f'<g clip-path="url(#{co})"><path d="{P(outer)} {P(hole)}" fill="url(#{g})" fill-rule="evenodd"/><path d="{P(hole)}" fill="none" stroke="{INK}" stroke-width="8"/></g>'
    out += f'<path d="{P(outer)}" fill="none" stroke="{INK}" stroke-width="8" stroke-linejoin="round"/>'
    out += line([(cx - R * 0.15, cy - R * 1.1), (cx - R * 0.12, cy - R * 0.3)], 4, dark) + line([(cx + R * 0.25, cy - R * 1.08), (cx + R * 0.22, cy - R * 0.3)], 4, dark)
    # goggles on the forehead
    gy = cy - R * 0.5
    out += line([(cx - R * 0.98, gy + 6), (cx + R * 0.98, gy + 6)], 12, "#3a2a22")
    for sd in (-1, 1):
        gx = cx + f * R * 0.1 + sd * R * 0.34
        out += f'<circle cx="{gx:.1f}" cy="{gy:.1f}" r="{R * 0.27:.1f}" fill="#b98a3a" stroke="{INK}" stroke-width="6"/>'
        out += f'<circle cx="{gx:.1f}" cy="{gy:.1f}" r="{R * 0.19:.1f}" fill="#9fc6d6" stroke="{INK}" stroke-width="3"/>'
        out += f'<path d="M {gx - R * 0.1:.1f} {gy - R * 0.06:.1f} q {R * 0.06:.1f} {-R * 0.08:.1f} {R * 0.14:.1f} {-R * 0.04:.1f}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>'
    return out

def hat_flatcap(h, col="#6b5d4f"):
    cx, cy, R, f = h.cx + h.f * h.R * 0.05, h.cy, h.R, h.f
    base = cy - R * 0.5
    crown = cat([(cx - R * 1.0, base + 4), (cx - R * 0.9, base - R * 0.5), (cx - R * 0.2, base - R * 0.72), (cx + R * 0.8, base - R * 0.55), (cx + R * 1.06, base + 2)], 10)
    out = f'<path d="{P(crown)}" fill="{col}" stroke="{INK}" stroke-width="8" stroke-linejoin="round"/>'
    out += line([(cx - R * 0.5, base - R * 0.55), (cx + R * 0.3, base - R * 0.2)], 4, mix(col, INK, 0.4))
    peak = cat([(cx + f * R * 0.1 - R * 0.75, base), (cx + f * R * 0.1 + R * 0.75, base), (cx + f * R * 0.45 + R * 0.6, base + R * 0.2), (cx + f * R * 0.45 - R * 0.6, base + R * 0.2)], 8)
    out += f'<path d="{P(peak)}" fill="{mix(col, INK, 0.3)}" stroke="{INK}" stroke-width="6"/>'
    return out

def hat_cloche(h, col="#b8455a"):
    cx, cy, R, f = h.cx, h.cy, h.R, h.f
    # dark bob hair behind first
    out = ""
    base = cy - R * 0.32
    dome = [(cx + math.cos(a) * R * 1.08, base + math.sin(a) * R * 0.92) for a in [math.pi + i * math.pi / 36 for i in range(37)]]
    dome += [(cx + R * 1.16, base + R * 0.12), (cx - R * 1.16, base + R * 0.12)]
    out += f'<path d="{P(dome)}" fill="{col}" stroke="{INK}" stroke-width="8" stroke-linejoin="round"/>'
    out += f'<rect x="{cx - R * 1.06:.1f}" y="{base - R * 0.2:.1f}" width="{R * 2.12:.1f}" height="{R * 0.14:.1f}" fill="{mix(col, INK, 0.45)}"/>'
    out += f'<circle cx="{cx + f * R * 0.55 + R * 0.2:.1f}" cy="{base - R * 0.15:.1f}" r="{R * 0.12:.1f}" fill="#f4e4c8" stroke="{INK}" stroke-width="4"/>'
    return out

def hair_bob(h):
    cx, cy, R = h.cx, h.cy, h.R
    pts = cat([(cx - R * 1.12, cy - R * 0.3), (cx - R * 1.16, cy + R * 0.35), (cx - R * 0.8, cy + R * 0.62), (cx + R * 0.8, cy + R * 0.62), (cx + R * 1.16, cy + R * 0.35), (cx + R * 1.12, cy - R * 0.3), (cx, cy - R * 1.1)], 10)
    return f'<path d="{P(pts)}" fill="#3a2422" stroke="{INK}" stroke-width="8"/>'

def hat_stahl(h, col="#8a8f86"):
    cx, cy, R, f = h.cx, h.cy, h.R, h.f
    rim = cy - R * 0.34
    pts = [(cx + math.cos(a) * R * 1.12, rim + math.sin(a) * R * 0.95) for a in [math.pi + i * math.pi / 40 for i in range(41)]]
    pts += [(cx + R * 1.16, rim + R * 0.1), (cx + R * 1.28, rim + R * 0.42), (cx + R * 0.96, rim + R * 0.36), (cx + R * 0.9, rim + R * 0.06),
            (cx - R * 0.9, rim + R * 0.06), (cx - R * 0.96, rim + R * 0.36), (cx - R * 1.28, rim + R * 0.42), (cx - R * 1.16, rim + R * 0.1)]
    g = gid("st"); gr = gid("stg")
    out = (f'<defs><linearGradient id="{gr}" x1="0" x2="1"><stop offset="0" stop-color="{mix(col, "#ffffff", 0.3)}"/><stop offset="1" stop-color="{mix(col, INK, 0.3)}"/></linearGradient>'
           f'<clipPath id="{g}"><path d="{P(pts)}"/></clipPath></defs><path d="{P(pts)}" fill="url(#{gr})"/>')
    out += speckle(g, cx - 1.3 * R, rim - R, 2.6 * R, 1.5 * R, col, int(cx + cy))
    out += f'<path d="{P(pts)}" fill="none" stroke="{INK}" stroke-width="8.5" stroke-linejoin="round"/>'
    out += line([(cx - R * 1.12, rim - R * 0.04), (cx + R * 1.12, rim - R * 0.04)], 5, INK)
    for sd in (-1, 1): out += f'<circle cx="{cx + sd * R * 0.98:.1f}" cy="{rim - R * 0.28:.1f}" r="7" fill="{mix(col, INK, 0.2)}" stroke="{INK}" stroke-width="3"/>'
    return out

# ---------------------------------------------------------------- bodies
def body_pts(cx, top, w, h, lean=0.0):
    k = [(-0.33, 0.07), (0, 0), (0.33, 0.07), (0.49, 0.42), (0.47, 0.82), (0.25, 1.0), (-0.25, 1.0), (-0.47, 0.82), (-0.49, 0.42)]
    return cat([(cx + x * w + lean * (y - 0.5) * w * 0.15, top + y * h) for x, y in k], 14)

def draw_body(cx, top, w, h, col, extra, lean=0.0):
    pts = body_pts(cx, top, w, h, lean); g = gid("bd"); c = gid("bc")
    out = (f'<defs><linearGradient id="{g}" x1="0" x2="1" y1="0" y2="0.25"><stop offset="0" stop-color="{mix(col, "#ffffff", 0.16)}"/>'
           f'<stop offset="0.55" stop-color="{col}"/><stop offset="1" stop-color="{mix(col, INK, 0.32)}"/></linearGradient>'
           f'<clipPath id="{c}"><path d="{P(pts)}"/></clipPath></defs>')
    out += f'<path d="{P(pts)}" fill="url(#{g})"/>'
    out += f'<g clip-path="url(#{c})">{extra(cx, top, w, h)}'
    out += f'<ellipse cx="{cx + w * 0.3:.1f}" cy="{top + h * 0.95:.1f}" rx="{w * 0.5:.1f}" ry="{h * 0.25:.1f}" fill="{INK}" opacity="0.10"/></g>'
    out += f'<path d="{P(pts)}" fill="none" stroke="{INK}" stroke-width="8.5" stroke-linejoin="round"/>'
    return out

def pouch_belt(cx, top, w, h, y, belt="#5b3a22", pouch="#6c4a2c", n=3, buckle="#c9b06a"):
    out = f'<rect x="{cx - w:.1f}" y="{y - 11:.1f}" width="{2 * w:.1f}" height="22" fill="{belt}"/>' + line([(cx - w, y - 11), (cx + w, y - 11)], 3, INK) + line([(cx - w, y + 11), (cx + w, y + 11)], 3, INK)
    for sd in (-1, 1):
        for k in range(n):
            px = cx + sd * (w * 0.2 + k * w * 0.13)
            out += f'<rect x="{px - w * 0.055:.1f}" y="{y - 16:.1f}" width="{w * 0.11:.1f}" height="30" rx="4" fill="{pouch}" stroke="{INK}" stroke-width="3.5"/>'
            out += line([(px - w * 0.05, y - 6), (px + w * 0.05, y - 6)], 2.5, INK) + f'<circle cx="{px:.1f}" cy="{y - 1:.1f}" r="2.6" fill="{buckle}"/>'
    out += f'<rect x="{cx - 12:.1f}" y="{y - 13:.1f}" width="24" height="26" rx="3" fill="{buckle}" stroke="{INK}" stroke-width="3.5"/>'
    return out

def pocket(x, y, w, h, col):
    dk = mix(col, INK, 0.38)
    return (f'<rect x="{x - w / 2:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="3" fill="none" stroke="{dk}" stroke-width="3.5"/>'
            f'<path d="M {x - w / 2 - 2:.1f} {y:.1f} L {x + w / 2 + 2:.1f} {y:.1f} L {x + w / 2:.1f} {y + h * 0.38:.1f} L {x:.1f} {y + h * 0.48:.1f} L {x - w / 2:.1f} {y + h * 0.38:.1f} Z" fill="{mix(col, INK, 0.12)}" stroke="{dk}" stroke-width="3"/>'
            f'<circle cx="{x:.1f}" cy="{y + h * 0.34:.1f}" r="3.4" fill="#c9b06a"/>')

def coat_poilu(col):
    def ex(cx, top, w, h):
        dk = mix(col, INK, 0.38); out = ""
        out += line([(cx, top + h * 0.12), (cx + 4, top + h)], 3.5, dk)
        for sd in (-1, 1):
            for j in range(4): out += f'<circle cx="{cx + sd * w * 0.13:.1f}" cy="{top + h * (0.2 + 0.13 * j):.1f}" r="5" fill="#c9b06a" stroke="{dk}" stroke-width="2"/>'
            out += pocket(cx + sd * w * 0.3, top + h * 0.22, w * 0.2, h * 0.14, col)
        out += pouch_belt(cx, top, w, h, top + h * 0.66)
        out += line([(cx - w, top + h * 0.86), (cx + w, top + h * 0.86)], 3, dk)
        # turned-down collar with red tabs
        out += f'<path d="M {cx - w * 0.3:.1f} {top:.1f} L {cx:.1f} {top + h * 0.16:.1f} L {cx + w * 0.3:.1f} {top:.1f} Z" fill="{mix(col, "#ffffff", 0.1)}" stroke="{dk}" stroke-width="3.5"/>'
        for sd in (-1, 1): out += f'<rect x="{cx + sd * w * 0.17 - 7:.1f}" y="{top + h * 0.05:.1f}" width="14" height="12" fill="#b5242c"/>'
        return out
    return ex

def coat_general(col="#2b3758"):
    def ex(cx, top, w, h):
        dk = mix(col, INK, 0.4); out = ""
        for j in range(5): out += f'<circle cx="{cx:.1f}" cy="{top + h * (0.18 + 0.12 * j):.1f}" r="6" fill="#e2be52" stroke="{dk}" stroke-width="2"/>'
        out += f'<rect x="{cx - w:.1f}" y="{top + h * 0.6:.1f}" width="{2 * w:.1f}" height="{h * 0.09:.1f}" fill="#b5242c"/>'
        out += f'<rect x="{cx - 13:.1f}" y="{top + h * 0.6 - 2:.1f}" width="26" height="{h * 0.09 + 4:.1f}" rx="3" fill="#e2be52" stroke="{INK}" stroke-width="3"/>'
        mx = cx - w * 0.27
        for k, c in enumerate(["#d23b3b", "#3b6ad2", "#e8c44a", "#3ba45a"]):
            out += f'<rect x="{mx - 30 + k * 15:.1f}" y="{top + h * 0.2:.1f}" width="13" height="10" fill="{c}" stroke="{INK}" stroke-width="2"/>'
            out += f'<circle cx="{mx - 24 + k * 15:.1f}" cy="{top + h * 0.2 + 22:.1f}" r="6" fill="#e8c44a" stroke="{INK}" stroke-width="2"/>'
        # gold epaulettes / collar
        out += f'<path d="M {cx - w * 0.3:.1f} {top:.1f} L {cx:.1f} {top + h * 0.12:.1f} L {cx + w * 0.3:.1f} {top:.1f} Z" fill="#b5242c" stroke="{dk}" stroke-width="3"/>'
        out += line([(cx - w * 0.42, top + h * 0.1), (cx - w * 0.2, top + h * 0.34), (cx - w * 0.44, top + h * 0.42)], 5, "#e2be52")
        return out
    return ex

def coat_engineer(col="#6b4c34"):
    def ex(cx, top, w, h):
        dk = mix(col, INK, 0.4); out = ""
        v = [(cx - w * 0.24, top), (cx, top + h * 0.5), (cx + w * 0.24, top)]
        out += f'<path d="{P(v)}" fill="#f4f0e6" stroke="{dk}" stroke-width="3"/>'
        out += f'<path d="M {cx - w * 0.15:.1f} {top + h * 0.12:.1f} L {cx + w * 0.15:.1f} {top + h * 0.12:.1f} L {cx:.1f} {top + h * 0.5:.1f} Z" fill="#8a3a2a"/>'
        out += f'<path d="M {cx - 26:.1f} {top + 6:.1f} L {cx:.1f} {top + 16:.1f} L {cx - 26:.1f} {top + 28:.1f} Z M {cx + 26:.1f} {top + 6:.1f} L {cx:.1f} {top + 16:.1f} L {cx + 26:.1f} {top + 28:.1f} Z" fill="#b5242c" stroke="{INK}" stroke-width="3"/>'
        out += f'<circle cx="{cx:.1f}" cy="{top + 16:.1f}" r="6" fill="#8a1a20"/>'
        for sd in (-1, 1): out += line([(cx + sd * w * 0.24, top), (cx + sd * w * 0.06, top + h * 0.62), (cx + sd * w * 0.1, top + h)], 4, dk)
        for j in range(3): out += f'<circle cx="{cx + 2:.1f}" cy="{top + h * (0.3 + 0.08 * j):.1f}" r="3.5" fill="#d8cfa6"/>'
        out += f'<path d="M {cx + 6:.1f} {top + h * 0.38:.1f} Q {cx + w * 0.2:.1f} {top + h * 0.5:.1f} {cx + w * 0.28:.1f} {top + h * 0.4:.1f}" stroke="#e2be52" stroke-width="3" fill="none"/>'
        out += pocket(cx - w * 0.32, top + h * 0.6, w * 0.2, h * 0.12, col)
        return out
    return ex

def coat_pilot(col="#7a4b2c"):
    def ex(cx, top, w, h):
        dk = mix(col, INK, 0.4); out = ""
        out += f'<path d="M {cx - w * 0.45:.1f} {top + 2:.1f} Q {cx:.1f} {top + h * 0.28:.1f} {cx + w * 0.45:.1f} {top + 2:.1f} L {cx + w * 0.3:.1f} {top - 10:.1f} L {cx - w * 0.3:.1f} {top - 10:.1f} Z" fill="#e9dcc0" stroke="{dk}" stroke-width="3"/>'
        out += f'<path d="M {cx + w * 0.05:.1f} {top + h * 0.12:.1f} q 18 40 -6 90 l 22 -6 q 16 -50 -2 -84 Z" fill="#f6f2ea" stroke="{INK}" stroke-width="3"/>'
        out += line([(cx - 8, top + h * 0.2), (cx - 4, top + h)], 4, dk)
        for j in range(4): out += f'<rect x="{cx - 16:.1f}" y="{top + h * (0.3 + 0.13 * j):.1f}" width="14" height="5" fill="{dk}"/>'
        out += pouch_belt(cx, top, w, h, top + h * 0.7, belt="#3a2418", pouch=mix(col, INK, 0.2), n=1)
        out += f'<rect x="{cx - w * 0.38:.1f}" y="{top + h * 0.3:.1f}" width="{w * 0.2:.1f}" height="{h * 0.13:.1f}" rx="4" fill="none" stroke="{dk}" stroke-width="3"/>'
        return out
    return ex

def coat_civ(col="#5b6f9a", scarf="#c8343a", fur=False):
    def ex(cx, top, w, h):
        dk = mix(col, INK, 0.4); out = ""
        for sd in (-1, 1): out += line([(cx + sd * w * 0.2, top), (cx + sd * w * 0.06, top + h * 0.45)], 4, dk)
        for j in range(3): out += f'<circle cx="{cx - 4:.1f}" cy="{top + h * (0.45 + 0.13 * j):.1f}" r="5" fill="{dk}"/>'
        out += line([(cx, top + h * 0.45), (cx, top + h)], 3.5, dk)
        if fur: out += f'<path d="M {cx - w * 0.42:.1f} {top + 4:.1f} Q {cx:.1f} {top + h * 0.26:.1f} {cx + w * 0.42:.1f} {top + 4:.1f} L {cx + w * 0.32:.1f} {top - 12:.1f} L {cx - w * 0.32:.1f} {top - 12:.1f} Z" fill="#e8d8c0" stroke="{dk}" stroke-width="3"/>'
        else: out += f'<path d="M {cx - w * 0.3:.1f} {top + 2:.1f} Q {cx:.1f} {top + h * 0.16:.1f} {cx + w * 0.3:.1f} {top + 2:.1f} L {cx + w * 0.16:.1f} {top + h * 0.5:.1f} L {cx + w * 0.04:.1f} {top + h * 0.48:.1f} L {cx + w * 0.08:.1f} {top + h * 0.14:.1f} Z" fill="{scarf}" stroke="{INK}" stroke-width="3"/>'
        out += pocket(cx - w * 0.3, top + h * 0.6, w * 0.18, h * 0.1, col) + pocket(cx + w * 0.3, top + h * 0.6, w * 0.18, h * 0.1, col)
        return out
    return ex

# ---------------------------------------------------------------- limbs + props
def arm(sh, el, ha, w=13.5):
    return line(quad(sh, el, ha), w, LIMB) + f'<circle cx="{ha[0]:.1f}" cy="{ha[1]:.1f}" r="15" fill="{INK}"/>'

def leg(hip, knee, foot, f, w=15, col=LIMB):
    pts = quad(hip, knee, foot)
    toe = (foot[0] + f * 22, foot[1] + 1)
    return line(pts, w, col) + line([foot, toe], w + 3, col) + f'<circle cx="{toe[0]:.1f}" cy="{toe[1] - 1:.1f}" r="{(w + 5) / 2:.1f}" fill="{col}"/>'

def prop_bulb(x, y, on=True):
    g = gid("bl")
    glow = f'<defs><radialGradient id="{g}"><stop offset="0" stop-color="#fff6c0" stop-opacity="0.9"/><stop offset="1" stop-color="#ffd860" stop-opacity="0"/></radialGradient></defs><circle cx="{x:.1f}" cy="{y - 40:.1f}" r="70" fill="url(#{g})"/>' if on else ""
    return (glow + f'<path d="M {x - 14:.1f} {y - 12:.1f} Q {x - 34:.1f} {y - 40:.1f} {x:.1f} {y - 68:.1f} Q {x + 34:.1f} {y - 40:.1f} {x + 14:.1f} {y - 12:.1f} Z" fill="{"#fff3b0" if on else "#e8eef2"}" stroke="{INK}" stroke-width="5"/>'
            f'<rect x="{x - 13:.1f}" y="{y - 14:.1f}" width="26" height="16" rx="3" fill="#b9b3a6" stroke="{INK}" stroke-width="4"/>'
            + line([(x - 6, y - 26), (x, y - 40), (x + 6, y - 26)], 3.5, "#c0702a"))

def prop_binoc(h):
    (lx, ly), (rx, ry) = eye_xy(h); r = h.R * 0.27; out = line([(lx, ly), (rx, ry)], 12, "#2a2626")
    for x, y in ((lx, ly), (rx, ry)):
        out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#5a5654" stroke="{INK}" stroke-width="6"/><circle cx="{x:.1f}" cy="{y:.1f}" r="{r * 0.6:.1f}" fill="#2a2a2e"/>'
        out += f'<circle cx="{x - r * 0.25:.1f}" cy="{y - r * 0.25:.1f}" r="{r * 0.16:.1f}" fill="#9fb2c2"/>'
    return out

def prop_hammer(x, y, f):
    hx, hy = x + f * 10, y - 70
    return (line([(x, y + 14), (hx, hy)], 9, "#a8743f") + f'<rect x="{hx - 26:.1f}" y="{hy - 14:.1f}" width="52" height="24" rx="4" fill="#5a5c62" stroke="{INK}" stroke-width="4.5" transform="rotate({f * 8} {hx:.1f} {hy:.1f})"/>')

def prop_plank(x, y, f):
    return f'<rect x="{x - 210:.1f}" y="{y - 26:.1f}" width="420" height="30" rx="4" fill="#c8995c" stroke="{INK}" stroke-width="5" transform="rotate({-f * 12} {x:.1f} {y:.1f})"/>'

def prop_rifle(x, y, f):
    return (f'<g transform="rotate({-f * 14} {x:.1f} {y:.1f})"><rect x="{x - 6:.1f}" y="{y - 250:.1f}" width="12" height="270" rx="4" fill="#7a5532" stroke="{INK}" stroke-width="4"/>'
            f'<rect x="{x - 4:.1f}" y="{y - 330:.1f}" width="8" height="90" fill="#8c9096" stroke="{INK}" stroke-width="3"/></g>')

# ---------------------------------------------------------------- characters
CHARS = {
    "poilu1": dict(body="#8197ba", coat=coat_poilu("#8197ba"), hat=lambda h: hat_adrian(h), build=(1.0, 1.0), f=1, mous=None),
    "poilu2": dict(body="#7a90b4", coat=coat_poilu("#7a90b4"), hat=lambda h: hat_adrian(h, "#73839b"), build=(1.12, 0.96), f=-1, mous="walrus"),
    "poilu3": dict(body="#879cbd", coat=coat_poilu("#879cbd"), hat=lambda h: hat_adrian(h, "#8492a8"), build=(0.92, 1.04), f=1, mous="brush"),
    "general": dict(body="#2b3758", coat=coat_general(), hat=hat_kepi, build=(1.15, 1.0), f=-1, mous="walrus", legcol="#a3262b"),
    "engineer": dict(body="#6b4c34", coat=coat_engineer(), hat=hat_bowler, build=(1.0, 1.0), f=1, mous="curl"),
    "pilot": dict(body="#7a4b2c", coat=coat_pilot(), hat=hat_aviator, build=(1.05, 1.0), f=1, mous=None),
    "gunner": dict(body="#7d8270", coat=coat_poilu("#7d8270"), hat=lambda h: hat_stahl(h), build=(1.0, 1.0), f=-1, mous=None),
    "civ1": dict(body="#6a5a48", coat=coat_civ("#6a5a48", "#c8343a"), hat=lambda h: hat_flatcap(h), build=(1.0, 1.0), f=1, mous=None),
    "civ2": dict(body="#4f6aa0", coat=coat_civ("#4f6aa0", fur=True), hat=lambda h: hat_cloche(h), back=hair_bob, build=(0.92, 1.0), f=-1, mous=None),
}

POSES = ["rest", "point", "shrug", "cheer", "binoc", "reach", "salute", "hammer", "carry", "bulb", "walk1", "walk2", "rifle"]

def figure(cname, pose, face):
    C = CHARS[cname]; f = C["f"]; bw, bh = C["build"]
    R = 134; cx = 300; hcy = 300
    bodyW, bodyH = 2 * R * 0.9 * bw, 2 * R * 1.06 * bh
    btop = hcy + R * 0.6; bbot = btop + bodyH
    if pose in ("walk1", "walk2"): hcy -= 4
    h = Head(cx + f * 4, hcy, R, f); h.mous = C["mous"]
    lean = 0.0
    out = ""
    # legs (behind body)
    hipY = bbot - 24; hx = R * 0.36
    legcol = C.get("legcol", LIMB)
    if pose == "walk1":
        out += leg((cx - hx, hipY), (cx - hx - f * 30, 830), (cx - hx - f * 70, FEET - 12), f, col=legcol) + leg((cx + hx, hipY), (cx + hx + f * 60, 820), (cx + hx + f * 80, FEET - 8), f, col=legcol)
    elif pose == "walk2":
        out += leg((cx - hx, hipY), (cx - hx + f * 50, 820), (cx - hx + f * 70, FEET - 8), f, col=legcol) + leg((cx + hx, hipY), (cx + hx - f * 20, 840), (cx + hx - f * 60, FEET - 14), f, col=legcol)
    else:
        out += leg((cx - hx, hipY), (cx - hx - 20 + f * 10, 815), (cx - hx - 10, FEET - 9), f, col=legcol) + leg((cx + hx, hipY), (cx + hx + 20 + f * 10, 815), (cx + hx + 10, FEET - 9), f, col=legcol)
    # shoulder anchor points on the body outline
    shY = btop + bodyH * 0.2
    shL, shR = (cx - bodyW * 0.44, shY), (cx + bodyW * 0.44, shY)
    def S(side): return shL if side < 0 else shR
    F = f  # the facing side (+1 = right of image)
    arms_back, arms_front, props_back, props_front = "", "", "", ""
    def a(side, el, ha, front=True):
        nonlocal arms_back, arms_front
        s = arm(S(side), el, ha)
        if front: arms_front += s
        else: arms_back += s
    eL, eR = eye_xy(h)
    for side in (-1, 1):
        sx, sy = S(side); fwd = side == F
        if pose == "rest" or (pose in ("point", "reach", "salute", "hammer", "bulb", "rifle", "carry") and not fwd):
            if pose == "rifle" and not fwd: a(side, (sx + side * 34, sy + 80), (sx + side * 18, sy + 165)); continue
            a(side, (sx + side * 42, sy + 85), (sx + side * 34, sy + 170))
        elif pose == "point":
            a(side, (sx + side * 75, sy - 10), (sx + side * 165, sy - 70))
            hx2, hy2 = sx + side * 165, sy - 70
            arms_front += line([(hx2 + side * 10, hy2 - 6), (hx2 + side * 34, hy2 - 16)], 9, INK)
        elif pose == "shrug":
            a(side, (sx + side * 70, sy + 70), (sx + side * 120, sy + 5))
        elif pose == "cheer":
            a(side, (sx + side * 70, sy - 60), (sx + side * 95, sy - 190))
        elif pose == "binoc":
            ex, ey = (eL if side < 0 else eR)
            a(side, (sx + side * 40, sy + 60), (ex + side * 18, ey + 34))
        elif pose == "reach":
            a(side, (sx + side * 70, sy + 50), (sx + side * 125, sy + 120))
        elif pose == "salute":
            a(side, (sx + side * 90, sy - 30), (h.cx + side * R * 0.62, hcy - R * 0.5))
        elif pose == "hammer":
            hx2, hy2 = sx + side * 110, sy - 120
            a(side, (sx + side * 80, sy - 10), (hx2, hy2)); props_front += prop_hammer(hx2, hy2, side)
        elif pose == "bulb":
            hx2, hy2 = sx + side * 90, sy - 150
            a(side, (sx + side * 75, sy - 20), (hx2, hy2)); props_front += prop_bulb(hx2, hy2 - 8)
        elif pose == "carry":
            hx2, hy2 = sx + side * 10, sy - 70
            a(side, (sx + side * 60, sy + 10), (hx2, hy2)); props_back += prop_plank(hx2, hy2 - 8, side)
        elif pose == "rifle":
            hx2, hy2 = sx + side * 40, sy + 40
            a(side, (sx + side * 50, sy + 70), (hx2, hy2)); props_back += prop_rifle(hx2, hy2 + 10, side)
        elif pose in ("walk1", "walk2"):
            sw = (1 if pose == "walk1" else -1) * side * F
            a(side, (sx + side * 36 + sw * 25, sy + 85), (sx + side * 26 + sw * 60, sy + 160))
    out += props_back + arms_back
    out += draw_body(cx, btop, bodyW, bodyH, C["body"], C["coat"], lean)
    if C.get("back"): out += C["back"](h)
    out += draw_head(h)
    if pose != "binoc": out += draw_face(h, face)
    else: out += mouth(h, {"shock": "o", "wow": "O", "grin": "grin", "smug": "smirk", "worry": "wavy", "grit": "teeth"}.get(face, "flat"))
    if C["mous"]: out += moustache(h, C["mous"])
    out += C["hat"](h)
    if pose == "binoc": out += prop_binoc(h)
    out += arms_front + props_front
    return out

def svg(cname, pose, face):
    _gid[0] = 0
    body = figure(cname, pose, face)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{body}</svg>'

PLAN = {
    "poilu1": (POSES, FACES), "poilu2": (POSES, FACES), "poilu3": (POSES, FACES),
    "general": (["rest", "point", "shrug", "cheer", "walk1", "walk2"], FACES),
    "engineer": (["rest", "point", "shrug", "cheer", "reach", "bulb", "walk1", "walk2"], FACES),
    "pilot": (["rest", "point", "shrug", "cheer", "binoc", "reach", "walk1"], FACES),
    "gunner": (["rest", "point", "shrug", "cheer", "reach", "binoc"], FACES),
    "civ1": (["rest", "point", "shrug", "reach", "walk1", "walk2"], FACES),
    "civ2": (["rest", "point", "shrug", "reach", "walk1", "walk2"], FACES),
}

def main(only):
    os.makedirs(OUT, exist_ok=True); n = 0
    for c, (poses, faces) in PLAN.items():
        for p in poses:
            for fc in faces:
                name = f"{c}_{p}_{fc}"
                if only and not any(name.startswith(o) for o in only): continue
                cairosvg.svg2png(bytestring=svg(c, p, fc).encode(), write_to=f"{OUT}/{name}.png", output_width=PX); n += 1
    print(n, "sprites ->", OUT)

if __name__ == "__main__":
    main(sys.argv[1:])
