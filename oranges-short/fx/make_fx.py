#!/usr/bin/env python3
"""2D effects kit for the ice-oranges Short, drawn the Rick's Clips way (his techniques, not his stories).

Every effect is one SVG per frame (the vector source) rendered by cairosvg to a transparent PNG, at 30 fps.
(Halos: the PNG is the same falloff law evaluated per pixel in float, exact colour and a +-0.5 LSB alpha
dither, because 8-bit gradient stops ring at low alpha; their SVG is the vector equivalent.)
  python3 make_fx.py                         -> frames/<name>/<name>_NNN.png + .svg, fx.json
  python3 make_fx.py --only sweat_drop,ice_glint
  python3 make_fx.py --scale 2               -> PNGs at 2x (SVGs unchanged)
  python3 make_fx.py --sheet OUT/sheet.png --video OUT/anim_test.mp4 [--no-build]

What the research measured on his ten Shorts and what each effect takes from it
(registry: ricks-clips-check/research/results/stage_03_patterns/registry/patterns.csv):
  P096  two registers: soft translucent volumes WITHOUT outline (dust, smoke, steam, breath) and flat drawn accents
        with a hard edge or dark outline (sweat drops, glints, cracks, flames, speed marks), plus soft glow (halos).
  P099  lifetimes: flash ~0.3 s, glint 0.79 s, crack 0.92 s, sweat drop 1.12 s, dust 1.38 s, smoke 1.9 s, flame 2.5 s.
  R011  no fixed envelope: flashes and rings peak in 0-3 frames, many effects simply pop off at the end.
  P101  most effects are small (half under 2 % of the frame); sweat drop 0.05 %, glint 0.10 %.
  P109  colours: white and warm for force, fire and light; blue for the sweat drop and cold light.
  P154  sweat drop: ONE light-blue teardrop, white highlight, darker outline, at the temple, slides down a little.
  P090  startle bundle: ring eyes + sweat drop (within 3 frames) + arms/hat up, body otherwise in place.
  P093  shock/strain: whole-figure jitter of 2-4 px per frame, sometimes thin curved shake lines beside the head.
  P086  smears / ghost copies only on the very fastest moves (V01 running legs: ghost outlines for 6 frames).
  P104  four-point star glint: white, thin crossed rays, bright centre, small halo, NOT rotating, flickers in size.
  P105  crack web: thin lines branching from the contact point within 1-5 frames, then they stay.
  P103  impact bundle: light first (flash, starburst), matter a few frames later (shards, dust).
  P106  dust follows things moving over open ground and marks landings and impacts.
  P107  lights glow steadily; lights that matter switch in 1-2 frames or grow over 13-30 frames.
  P138/P182  every bright source has a soft halo; a small light's halo falls to 10 % of its peak excess about 55 px
        beyond its core (at 1080 px frame width), half of it lost at ~0.48 of that radius; the moon reaches ~16 % of
        the frame width.
User rules kept here: no clusters of small round shapes, no dotted/porous textures (water is strokes and a few
spaced teardrops, clouds are a few big merged lobes), single things, no text in the effects.

Two coordinate spaces (see fx.json "spaces"):
  body   drawn in the pixel space of the character PNGs (iceland-short/public/oranges/chars/*_body_*.png, base
         800x1000 at scale 1.5 = 1200x1500 px; head centre (600, 372), head ~400 px wide). Put the effect card at the
         same scale as the body card with its anchor on the point named in "attach". Drawn for face_dir +1 (facing
         the viewer's right); mirror horizontally for face_dir -1.
  frame  drawn at the size it should have in a 1080x1920 frame at a medium framing; scale with the shot.
"""
import argparse, json, math, os, random, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30

# ---- Rick's palette for effects -------------------------------------------------------------------------------
INK = "#241726"                 # the chars kit ink (his dark plum-brown contour)
SWEAT = "#a6dcf6"               # light blue drop (P154), his tears sample as pale blue with a slate outline
SWEAT_EDGE = "#2b4868"
WATER = "#e9f7ff"               # water: near-white body, mid-blue edge (blue = water / cold, P109)
WATER_MID = "#b4e2fa"
WATER_EDGE = "#3576ad"
ICE = "#d8f2ff"
ICE_EDGE = "#2b4868"
GLINT = "#ffffff"
GLINT_HALO = "#e4f5ff"
FLASH = "#fff6dc"
FIRE = ("#ff5a1f", "#ff9a1f", "#ffd43b", "#fff4c4")   # outer -> core: flat layers, hard edges, no ink (P096 b)
DUST = "#cbb59a"
DUST_DARK = "#b09a80"
SMOKE = "#7a7586"
SMOKE_LIGHT = "#aba6b8"
BREATH = "#eef3ff"
LAMP = "#ffc46b"
MOON = "#b9cbff"
FIREGLOW = "#ff9a3c"
WARM = "#ffb35c"
LEG = "#2e2230"                 # the pyjama farmer's leg line colour (sampled from farmpj_body_walk*.png)
GHOST = "#9a90a6"               # ghost legs: a mid tone that reads on night blue and on white

# ---- body space (character PNG pixels at scale 1.5) ------------------------------------------------------------
BODY_SCALE = 1.5
HEAD_C = (600.0, 372.0)         # head centre in a body PNG
HW = 400.0                      # head width (outer ink) in a body PNG
HIP_Y = 905.0                   # where the legs leave the torso
SOLE_Y = 1432.0                 # soles (base 955 * 1.5)


# =============================================================================================== geometry helpers
def f1(v):
    return f"{v:.1f}"


def poly(pts, close=True):
    s = "M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in pts)
    return s + (" Z" if close else "")


def lerp(a, b, t):
    return a + (b - a) * t


def clamp01(t):
    return 0.0 if t < 0 else 1.0 if t > 1 else t


def ease_out(t):
    t = clamp01(t); return 1 - (1 - t) ** 3


def ease_in(t):
    t = clamp01(t); return t * t


def smooth(t):
    t = clamp01(t); return t * t * (3 - 2 * t)


def mix(c1, c2, t):
    a = [int(c1[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(c2[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{int(round(a[i] + (b[i] - a[i]) * t)):02x}" for i in range(3))


def bez2(p0, p1, p2, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        out.append(((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
                    (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]))
    return out


def catmull_open(ctrl, per=10):
    """open Catmull-Rom through ctrl (end points repeated)"""
    c = [ctrl[0]] + list(ctrl) + [ctrl[-1]]
    out = []
    for i in range(1, len(c) - 2):
        p0, p1, p2, p3 = c[i - 1], c[i], c[i + 1], c[i + 2]
        for k in range(per):
            t = k / per; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(ctrl[-1])
    return out


def arc_pts(cx, cy, r, a0, a1, n=24):
    """points on a circle, angles in degrees (screen: 0 = right, 90 = down)"""
    return [(cx + r * math.cos(math.radians(lerp(a0, a1, i / n))), cy + r * math.sin(math.radians(lerp(a0, a1, i / n))))
            for i in range(n + 1)]


def trim(pts, t0, t1):
    """the part of a polyline between arc-length fractions t0..t1"""
    if t1 <= t0 or len(pts) < 2:
        return []
    L = [0.0]
    for i in range(1, len(pts)):
        L.append(L[-1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    tot = L[-1] or 1.0
    a, b = t0 * tot, t1 * tot
    out = []

    def at(d):
        for i in range(1, len(pts)):
            if L[i] >= d:
                seg = (L[i] - L[i - 1]) or 1.0; u = (d - L[i - 1]) / seg
                return (lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u))
        return pts[-1]
    out.append(at(a))
    for i in range(len(pts)):
        if a < L[i] < b:
            out.append(pts[i])
    out.append(at(b))
    return out


def ribbon(pts, wfun, fill, opacity=1.0, caps=(False, False)):
    """a filled stroke of varying width along a polyline: wfun(t) = full width at arc-length fraction t"""
    n = len(pts)
    if n < 2:
        return ""
    L = [0.0]
    for i in range(1, n):
        L.append(L[-1] + math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    tot = L[-1] or 1.0
    left, right = [], []
    for i, (x, y) in enumerate(pts):
        a = pts[max(i - 1, 0)]; b = pts[min(i + 1, n - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / l, dx / l
        w = max(wfun(L[i] / tot), 0.0) / 2
        left.append((x + nx * w, y + ny * w)); right.append((x - nx * w, y - ny * w))
    s = f'<path d="{poly(left + right[::-1])}" fill="{fill}"/>'
    if caps[0]:
        s += f'<circle cx="{f1(pts[0][0])}" cy="{f1(pts[0][1])}" r="{max(wfun(0), 0) / 2:.2f}" fill="{fill}"/>'
    if caps[1]:
        s += f'<circle cx="{f1(pts[-1][0])}" cy="{f1(pts[-1][1])}" r="{max(wfun(1), 0) / 2:.2f}" fill="{fill}"/>'
    if opacity < 0.999:
        s = f'<g opacity="{opacity:.3f}">{s}</g>'
    return s


def teardrop(cx, cy, w, L, ang, m=1.0, n=72):
    """teardrop: (cx, cy) = centre of the round bulb (its widest point), w = max width, L = tip-to-back length,
    ang = direction the tip points (radians, screen)"""
    raw = []
    for i in range(n):
        t = 2 * math.pi * i / n
        raw.append((math.cos(t), math.sin(t) * abs(math.sin(t / 2)) ** m))
    k = max(range(n), key=lambda i: abs(raw[i][1]))
    vmax, uc = abs(raw[k][1]), raw[k][0]
    ca, sa = math.cos(ang), math.sin(ang)
    out = []
    for u, v in raw:
        lx = (u - uc) * L / 2; ly = v / vmax * w / 2
        out.append((cx + lx * ca - ly * sa, cy + lx * sa + ly * ca))
    return out


def soft_prof(o):
    """alpha profile of one soft-volume lobe (0 = centre, 1 = edge): a firm core with a long soft edge"""
    return (1 - o ** 2.2) ** 2.0 if o < 1 else 0.0


class Doc:
    """one SVG frame: collects gradient defs with unique ids"""

    def __init__(self, w, h):
        self.w, self.h = w, h; self.defs = []; self.body = []; self.n = 0

    def add(self, s):
        self.body.append(s)

    def blob(self, cx, cy, rx, ry, color, alpha, prof=soft_prof, rot=0.0):
        """a soft lobe without outline (P096 register a)"""
        if alpha <= 0.002 or rx < 0.5 or ry < 0.5:
            return
        self.n += 1; gid = f"g{self.n}"
        stops = "".join(f'<stop offset="{o:.3f}" stop-color="{color}" stop-opacity="{alpha * prof(o):.4f}"/>'
                        for o in [i / 12 for i in range(13)])
        self.defs.append(f'<radialGradient id="{gid}" cx="0.5" cy="0.5" r="0.5">{stops}</radialGradient>')
        tr = f' transform="rotate({rot:.1f} {f1(cx)} {f1(cy)})"' if rot else ""
        self.add(f'<ellipse cx="{f1(cx)}" cy="{f1(cy)}" rx="{f1(rx)}" ry="{f1(ry)}" fill="url(#{gid})"{tr}/>')

    def radial(self, cx, cy, R, stops):
        """a disc filled with an arbitrary radial gradient: stops = [(offset 0..1, color, alpha)]"""
        self.n += 1; gid = f"g{self.n}"
        st = "".join(f'<stop offset="{o:.4f}" stop-color="{c}" stop-opacity="{a:.4f}"/>' for o, c, a in stops)
        self.defs.append(f'<radialGradient id="{gid}" gradientUnits="userSpaceOnUse" cx="{f1(cx)}" cy="{f1(cy)}" '
                         f'r="{f1(R)}">{st}</radialGradient>')
        self.add(f'<circle cx="{f1(cx)}" cy="{f1(cy)}" r="{f1(R)}" fill="url(#{gid})"/>')

    def svg(self):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" '
                f'viewBox="0 0 {self.w} {self.h}"><defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>')


class FX:
    def __init__(self, name, w, h, anchor, space, attach, loop=False, hold_last=False, blend="over", patterns="",
                 use="", notes="", **extra):
        self.name, self.w, self.h, self.anchor, self.space, self.attach = name, w, h, anchor, space, attach
        self.loop, self.hold_last, self.blend, self.patterns, self.use, self.notes = loop, hold_last, blend, patterns, use, notes
        self.extra = extra; self.frames = []
        self.raster = None      # optional per-frame callables (w, h, scale) -> RGBA uint8 array, used for the PNG

    def doc(self):
        return Doc(self.w, self.h)

    def push(self, d):
        self.frames.append(d.svg())


# ================================================================================================ the effects
# ---------------------------------------------------------------- character-attached (body space)
def fx_sweat_drop():
    """P154: one light-blue teardrop, white highlight, darker outline, on the upper side of the head; appears in one
    frame (with a one-frame pop) and slides down a little; median window 1.12 s -> 34 frames; pops off at the end."""
    fx = FX("sweat_drop", 640, 640, [320, 320], "body", "head_center",
            patterns="P154 P090 P064", use="nervous / startled beat: neighbour at 'Wait... what?', farmer at the choking pump",
            notes="Fire within 3 frames of the eye change (ring / wide eyes). Sits on the facing-side temple, below "
                  "any brim; mirror for face_dir -1. Hold a frame or cut early if the beat is shorter.")
    n = 34
    ax, ay = fx.anchor
    for f in range(n):
        t = f / (n - 1)
        pop = {0: 1.14, 1: 1.05}.get(f, 1.0)
        slide = 30.0 * t * t                         # starts to run like a real drop
        cx = ax + 0.44 * HW + 0.30 * slide
        cy = ay - 0.12 * HW + 0.95 * slide
        w, L = 0.13 * HW * pop, 0.21 * HW * pop * (1 + 0.07 * t)
        ang = math.radians(-102)
        d = fx.doc()
        pts = teardrop(cx, cy, w, L, ang, m=1.0)
        d.add(f'<path d="{poly(pts)}" fill="{SWEAT}" stroke="{SWEAT_EDGE}" stroke-width="{0.021 * HW:.1f}" '
              f'stroke-linejoin="round"/>')
        # highlight: a slim white ellipse on the inner upper side of the bulb, along the drop's axis
        ca, sa = math.cos(ang), math.sin(ang)
        lx, ly = 0.10 * L, -0.20 * w
        hx, hy = cx + lx * ca - ly * sa, cy + lx * sa + ly * ca
        d.add(f'<ellipse cx="{f1(hx)}" cy="{f1(hy)}" rx="{0.075 * w:.1f}" ry="{0.17 * w:.1f}" fill="#ffffff" '
              f'transform="rotate({math.degrees(ang) + 90:.1f} {f1(hx)} {f1(hy)})"/>')
        fx.push(d)
    return fx


SHAKE_JITTER = [(2, 0), (-1, 1), (2, -1), (-2, 0), (1, 1), (-2, -1)]   # px at 1080 frame width, per frame


def fx_shake_lines():
    """P093: thin curved shake lines beside the head (V10), vibrating with the figure; loop of 6 frames."""
    fx = FX("shake_lines", 600, 480, [300, 240], "body", "head_center", loop=True,
            patterns="P093", use="strain / anger: the farmer cranking the choked pump, 'Don't you dare'",
            notes="Loop for as long as the strain lasts; also jitter the WHOLE figure (body+head+face+this) by "
                  "figure_jitter_px (px in a 1080-wide frame, per frame, looping) while the pose holds.",
            figure_jitter_px=SHAKE_JITTER)
    offs = [(4, -1), (-3, 2), (3, 1), (-4, -1), (2, -2), (-2, 1)]
    ax, ay = fx.anchor
    for f in range(6):
        d = fx.doc()
        for side in (1, -1):
            dx, dy = offs[f] if side > 0 else offs[(f + 3) % 6]
            for r, span, wmax in ((0.585 * HW, 21 + (f % 2) * 2, 0.024 * HW), (0.67 * HW, 13 + ((f + 1) % 2) * 2, 0.020 * HW)):
                a0 = 0 if side > 0 else 180
                pts = arc_pts(ax + dx, ay + dy - 0.02 * HW, r, a0 - span, a0 + span, 20)
                d.add(ribbon(pts, lambda t, wm=wmax: wm * (0.25 + 0.75 * math.sin(math.pi * t)), INK, caps=(True, True)))
        fx.push(d)
    return fx


def fx_startle_pop():
    """P090 startle marks: three short ink strokes on each side of the head pop out on one frame, push outward and
    thin away; a flash-length accent (12 frames = 0.4 s). Beside the head, under any brim."""
    fx = FX("startle_pop", 760, 520, [380, 300], "body", "head_center",
            patterns="P090 P077", use="the startle: neighbour sees the fine orange ('Wait... what?'), farmer hears the pump die",
            notes="Same frame as the switch to ring eyes; add sweat_drop within +-3 frames; arms or hat up from the "
                  "body kit. Not a loop.")
    # (r_in, length) in head widths per frame: pop, overshoot, settle, drift, thin away
    keys = [(0.60, 0.12), (0.63, 0.19), (0.66, 0.21), (0.67, 0.20), (0.68, 0.20), (0.69, 0.195), (0.70, 0.19),
            (0.71, 0.185), (0.72, 0.18), (0.75, 0.13), (0.78, 0.08), (0.81, 0.035)]
    ax, ay = fx.anchor
    for f, (ri, ln) in enumerate(keys):
        d = fx.doc()
        wmax = 0.028 * HW * (1.0 if f < 9 else 0.8 - 0.15 * (f - 9))
        for side in (1, -1):
            for k, a in enumerate((-12, 6, 24)):   # upper one stays under a cap brim
                ang = math.radians(a if side > 0 else 180 - a)
                rr = ri * HW + (0.02 * HW if k == 1 else 0.0)          # middle one a touch further out
                ll = ln * HW * (1.12 if k == 1 else 1.0)
                p0 = (ax + math.cos(ang) * rr, ay + 0.03 * HW + math.sin(ang) * rr)
                p1 = (ax + math.cos(ang) * (rr + ll), ay + 0.03 * HW + math.sin(ang) * (rr + ll))
                pts = [(lerp(p0[0], p1[0], i / 10), lerp(p0[1], p1[1], i / 10)) for i in range(11)]
                d.add(ribbon(pts, lambda t, wm=wmax: wm * (0.95 - 0.6 * t), INK, caps=(True, True)))
        fx.push(d)
    return fx


def fx_breath_puff():
    """cold-air breath: a soft white puff (P096 register a, no outline) leaves the mouth, swells, drifts forward and
    up and fades; 36 frames. Anchor = the mouth."""
    fx = FX("breath_puff", 560, 380, [40, 260], "body", "mouth (about head centre + (0, 0.2 head widths) in a body "
            "PNG: (600, 452))", patterns="P096 P099", use="night exteriors: the farmer at the sprinklers, the neighbour "
            "at his fires, the buddies; one puff every 2-3 s per talking figure, more on 'It's freezing!'",
            notes="Behind or in front of the head card, as you like (it is pale and soft). Mirror for face_dir -1. "
                  "Start a puff on a breath or a spoken line.")
    n = 36
    ax, ay = fx.anchor
    for f in range(n):
        t = f / (n - 1)
        e = ease_out(min(1.0, f / 26))
        cx, cy = ax + 14 + 290 * e, ay - 2 - 52 * e      # forward, rising only a little: stays below the eyes
        r = 24 + 84 * ease_out(min(1.0, f / 30))
        a = 0.74 * min(1.0, (f + 2) / 3) * (1 - smooth((f - 8) / (n - 9)))
        d = fx.doc()
        d.blob(cx, cy, r * 1.15, r * 0.95, BREATH, a)
        d.blob(cx + r * 0.55, cy - r * 0.22, r * 0.85, r * 0.75, BREATH, a * 0.9)
        d.blob(cx - r * 0.45, cy + r * 0.12, r * 0.75, r * 0.62, BREATH, a * 0.8)
        fx.push(d)
    return fx


def run_leg(phase, side, f=1):
    """a stick running leg in body-PNG px: (hip, quad control, foot, toe). side = -1 far leg, +1 near leg"""
    hx = HEAD_C[0] + side * f * 40.0
    p = phase % 1.0
    fx_ = 190.0 * math.sin(2 * math.pi * p)                       # foot ahead (+) / behind (-) of the hip
    lift = 115.0 * max(0.0, math.cos(2 * math.pi * p))            # swing phase: foot up, knee forward
    L = SOLE_Y - HIP_Y
    fy = HIP_Y + math.sqrt(max(L * L - fx_ * fx_, 0.0)) - lift
    foot = (hx + f * fx_, fy)
    hip = (hx, HIP_Y)
    mid = ((hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2)
    knee = (mid[0] + f * (14.0 + 0.45 * lift), mid[1] - 0.1 * lift)  # a soft bend, stick legs stay sticks (P083)
    ctrl = (2 * knee[0] - mid[0], 2 * knee[1] - mid[1])
    toe = (foot[0] + f * 34.0, foot[1] - 4.0)
    return hip, ctrl, foot, toe


def fx_leg_smear():
    """P086: ghost copies + a smear of the legs, only on the very fastest move (V01's running legs: 6 frames of ghost
    outlines). Drawn in the body canvas so it lines up with the body card; put it BEHIND the body card."""
    x0, y0 = 150, 840
    fx = FX("leg_smear", 800, 680, [HEAD_C[0] - x0, HIP_Y - y0], "body", "hips: body-PNG point (600, 905); the card's "
            "top-left sits on body-PNG (250, 840)", loop=True,
            patterns="P086 P082", use="the 3 a.m. sprint (farmpj): the first 6 frames of the burst, again on a hard "
            "change of direction; not for ordinary running",
            notes="Under the body card (the body's own legs stay on top), same scale/position as the body card, "
                  "cycle the walk frames every 1-2 frames meanwhile. 6 frames = one stride; loopable but P086 says "
                  "use it as a spice (one burst).", body_offset=[x0, y0])
    n = 6
    for k in range(n):
        d = fx.doc()
        ph = k / n
        sh = lambda p, dx: [(x - x0 + dx, y - y0) for x, y in p]
        # ghost copies: the last few poses, left BEHIND the runner (he runs to the right) and fading
        for j, al in ((3, 0.30), (2, 0.48), (1, 0.66)):
            for side in (-1, 1):
                hip, ctrl, foot, toe = run_leg(ph - j * 0.06, side)
                pts = bez2(hip, ctrl, foot, 20) + [toe]
                col = mix(GHOST, "#ffffff", 0.25) if side < 0 else GHOST
                d.add(ribbon(sh(pts, -62.0 * j), lambda t: 19.0, col, opacity=al, caps=(True, True)))
        # two speed arcs trailing the near foot
        path = [run_leg(ph - 0.04 - j * 0.03, 1)[2] for j in range(8)]
        for dy, al in ((0.0, 0.75), (-30.0, 0.5)):
            p = [(x - x0 - 70, y - y0 + dy) for x, y in path]
            d.add(ribbon(p, lambda t: 7.0 * (1 - t) + 1.5, GHOST, opacity=al, caps=(True, False)))
        fx.push(d)
    return fx


# ---------------------------------------------------------------- water (frame space)
def sprinkler_path(s, x0=40.0, y0=330.0, span=700.0, H=190.0, D=90.0):
    return (x0 + span * s, y0 - 4 * H * s * (1 - s) + D * s)


def fx_sprinkler_jet():
    """an over-tree impact sprinkler's throw, drawn: one tapered jet (near-white body, blue edge) chopped by the
    deflector arm, breaking into a few spaced teardrops at the far end; 12-frame loop (0.4 s)."""
    fx = FX("sprinkler_jet", 760, 470, [40, 330], "frame", "the nozzle of the sprinkler head", loop=True,
            patterns="P096 P109 P156", use="'the farmer just turns on his sprinklers'; the glazing at midnight; the "
            "neighbour's sprinklers in the last beat",
            notes="Throws to the right; mirror to throw left. Run several copies with different loop phases and sizes "
                  "for a row. No mist, no dots: a jet and at most five drops.")
    T = 12
    jet_end = 0.62
    for f in range(T):
        d = fx.doc()
        u = f / T
        # secondary, fainter stream (spread of the nozzle)
        p2 = [sprinkler_path(i / 60 * 0.5, H=150.0, D=120.0) for i in range(61)]
        p2 = trim(p2, 0.05, 1.0)
        d.add(ribbon(p2, lambda t: 6.0 - 3.5 * t, WATER_EDGE, opacity=0.45))
        d.add(ribbon(p2, lambda t: 3.2 - 2.0 * t, WATER, opacity=0.55))
        # main jet, with one gap travelling out (the deflector chops the stream)
        full = [sprinkler_path(i / 120 * jet_end) for i in range(121)]
        g = (u * 1.0) % 1.0
        gap = (g - 0.03, g + 0.03)
        segs = [(0.0, max(0.0, gap[0])), (min(1.0, gap[1]), 1.0)]
        for a, b in segs:
            if b - a < 0.01:
                continue
            seg = trim(full, a, b)
            wf = lambda t, a=a, b=b: (12.0 - 6.0 * lerp(a, b, t)) * (1 - smooth((lerp(a, b, t) - 0.9) / 0.1) * 0.85)
            d.add(ribbon(seg, lambda t, wf=wf: wf(t) + 5.0, WATER_EDGE, caps=(True, True)))
            d.add(ribbon(seg, wf, WATER, caps=(True, True)))
        # drops beyond the jet: five spaced teardrops moving along the throw, tail pointing back
        for j in range(5):
            s = jet_end + 0.02 + (j + u) * 0.085
            if s > 1.02:
                continue
            x, y = sprinkler_path(s); xa, ya = sprinkler_path(s + 0.01)
            ang = math.atan2(ya - y, xa - x)                       # direction of travel
            size = 1.0 - 0.25 * (s - jet_end) / (1 - jet_end)
            pts = teardrop(x, y, 13.0 * size, 30.0 * size, ang + math.pi, m=1.2)
            d.add(f'<path d="{poly(pts)}" fill="{WATER}" stroke="{WATER_EDGE}" stroke-width="2.6" stroke-linejoin="round"/>')
        fx.push(d)
    return fx


def fx_splash():
    """where the throw lands: a crown (a cup of water with four points) rises and sinks, the two outer points throw
    one teardrop each, one thin ripple ring spreads; 12 frames, repeatable (each cycle is a new splash)."""
    fx = FX("splash", 300, 210, [150, 170], "frame", "the point where water hits a surface", loop=True,
            patterns="P096", use="under the sprinkler throw on leaves / ground / the ice shell",
            notes="Repeat with random offsets of a few frames between copies; scale 0.5-1.2.")
    T = 12
    ax, ay = fx.anchor
    for f in range(T):
        d = fx.doc()
        t = f / (T - 1)
        rx = 16 + 92 * ease_out(t); ry = rx * 0.22
        d.add(f'<ellipse cx="{ax}" cy="{ay}" rx="{rx:.1f}" ry="{ry:.1f}" fill="none" stroke="{WATER_EDGE}" '
              f'stroke-width="{2.6 * (1 - 0.6 * t):.2f}" opacity="{0.75 * (1 - t):.3f}"/>')
        Hc = 64 * math.sin(math.pi * min(1.0, (f + 1) / 10.0))          # rises to frame 4, sinks to 9
        Wc = 16 + 34 * ease_out((f + 1) / 6)
        if Hc > 3:
            sp = 1.0 + 0.25 * smooth((f - 4) / 5)                        # the points open out as it sinks
            pts = [(-0.62 * Wc, 0), (-1.18 * Wc * sp, -0.78 * Hc), (-0.78 * Wc, -0.46 * Hc), (-0.42 * Wc * sp, -1.0 * Hc),
                   (0.02 * Wc, -0.58 * Hc), (0.46 * Wc * sp, -0.98 * Hc), (0.80 * Wc, -0.44 * Hc), (1.2 * Wc * sp, -0.8 * Hc),
                   (0.64 * Wc, 0)]
            bottom = [(0.64 * Wc * math.cos(math.pi * k / 8), 0.18 * Wc * math.sin(math.pi * k / 8)) for k in range(1, 8)]
            P = [(ax + x, ay + y) for x, y in pts + bottom]
            d.add(f'<path d="{poly(P)}" fill="{WATER}" stroke="{WATER_EDGE}" stroke-width="2.6" stroke-linejoin="round"/>')
            # the cup's inner shade: one pale-blue band just under the rim
            inner = [(ax + x * 0.72, ay + y * 0.55 - 0.18 * Hc) for x, y in pts[2:7]]
            d.add(ribbon(inner, lambda t: 5.0 * math.sin(math.pi * t) + 0.5, WATER_MID))
        if 4 <= f <= 11:
            tt = f - 4
            for side in (-1, 1):
                x0, y0 = ax + side * 1.2 * 38, ay - 0.8 * 62
                vx, vy = side * 5.5, -7.5
                x = x0 + vx * tt; y = y0 + vy * tt + 0.95 * tt * tt
                ang = math.atan2(vy + 1.9 * tt, vx)
                pts = teardrop(x, y, 11.0, 24.0, ang + math.pi, m=1.2)
                d.add(f'<path d="{poly(pts)}" fill="{WATER}" stroke="{WATER_EDGE}" stroke-width="2.4" stroke-linejoin="round" '
                      f'opacity="{1.0 if f < 10 else 0.6:.2f}"/>')
        fx.push(d)
    return fx


def fx_drip():
    """one drop forms under an orange (or a branch, an icicle), lets go and falls; 24-frame loop (a drip every 0.8 s)"""
    fx = FX("drip", 90, 260, [45, 14], "frame", "the lowest point of the wet object", loop=True,
            patterns="P096 P109", use="the wet oranges before the glaze sets; the neighbour's sprinklers at the end",
            notes="One drop at a time per object; offset copies on different oranges.")
    T = 24
    ax, ay = fx.anchor
    for f in range(T):
        d = fx.doc()
        if f <= 10:                                   # swelling and stretching, tip up at the anchor
            g = ease_in(f / 10)
            w = 8 + 9 * g; L = 14 + 18 * g
            cy = ay + L * 0.62
            pts = teardrop(ax, cy, w, L, -math.pi / 2, m=1.3)
        elif f <= 19:                                 # falling
            tt = f - 10
            y = ay + 34 + 1.6 * tt * tt + 6 * tt
            w, L = 16.0, 34.0 + 1.5 * tt
            pts = teardrop(ax, y, w, L, -math.pi / 2, m=1.3)
        else:
            fx.push(d); continue
        d.add(f'<path d="{poly(pts)}" fill="{WATER}" stroke="{WATER_EDGE}" stroke-width="2.6" stroke-linejoin="round"/>')
        fx.push(d)
    return fx


# ---------------------------------------------------------------- ice (frame space)
GLINT_SCALE = [0.35, 0.75, 1.0, 0.82, 0.96, 0.78, 1.0, 0.86, 0.94, 0.74, 0.98, 0.84, 1.0, 0.8, 0.92, 0.76, 0.96,
               0.85, 0.9, 0.7, 0.62, 0.45, 0.25, 0.1]


def fx_ice_glint():
    """P104: a white four-point star (thin crossed rays, bright centre, small halo), flat, NOT rotating, flickering in
    size; window 0.79 s -> 24 frames; peak area ~0.1 % of the frame."""
    fx = FX("ice_glint", 180, 180, [90, 90], "frame", "a bright point on the ice shell / glass / chrome", blend="over (or add)",
            patterns="P104 P109", use="every glazed orange at midnight (ONE glint per orange, never a cluster); "
            "the ice shell before the crack; truck chrome",
            notes="One at a time per object, on the upper-lit side. Scale 0.6-1.3 for distance; do not rotate.")
    c = fx.anchor[0]
    for s in GLINT_SCALE:
        d = fx.doc()
        d.radial(c, c, 44 * s + 1, [(0, GLINT_HALO, 0.55), (0.35, GLINT_HALO, 0.28), (0.7, GLINT_HALO, 0.08), (1, GLINT_HALO, 0)])
        for ang, Lr in ((-90, 74), (90, 74), (0, 56), (180, 56)):
            a = math.radians(ang)
            pts = [(c + math.cos(a) * Lr * s * i / 16, c + math.sin(a) * Lr * s * i / 16) for i in range(17)]
            d.add(ribbon(pts, lambda t, s=s: 8.0 * max(s, 0.4) * (1 - t) ** 1.7, GLINT))
        d.add(f'<circle cx="{c}" cy="{c}" r="{6.5 * max(s, 0.3):.1f}" fill="{GLINT}"/>')
        fx.push(d)
    return fx


def crack_geometry(seed=7, R=165.0):
    rnd = random.Random(seed)
    rays = []
    nr = 7
    base = rnd.uniform(0, 360)
    for i in range(nr):
        a = math.radians(base + i * 360 / nr + rnd.uniform(-16, 16))
        L = R * rnd.uniform(0.55, 1.0)
        pts = [(0.0, 0.0)]
        segs = 5
        aa = a
        for k in range(1, segs + 1):
            aa += math.radians(rnd.uniform(-13, 13))
            step = L / segs * rnd.uniform(0.8, 1.2)
            pts.append((pts[-1][0] + math.cos(aa) * step, pts[-1][1] + math.sin(aa) * step))
        rays.append({"pts": pts, "ang": a})
    branches = []
    for i in rnd.sample(range(nr), 4):
        r = rays[i]; k = rnd.choice([2, 3])
        root = r["pts"][k]; rootf = k / 5
        a = r["ang"] + math.radians(rnd.choice([-1, 1]) * rnd.uniform(25, 42))
        L = rnd.uniform(28, 58)
        pts = [root]
        for j in range(1, 4):
            a += math.radians(rnd.uniform(-12, 12))
            pts.append((pts[-1][0] + math.cos(a) * L / 3, pts[-1][1] + math.sin(a) * L / 3))
        branches.append({"pts": pts, "parent": i, "rootf": rootf})
    rings = []
    order = sorted(range(nr), key=lambda i: rays[i]["ang"] % (2 * math.pi))
    for j in range(3):                                            # a partial ring of connectors, like a windshield
        i1, i2 = order[j], order[(j + 1) % nr]
        k = 2
        p, q = rays[i1]["pts"][k], rays[i2]["pts"][k]
        m = ((p[0] + q[0]) / 2 * 1.08 + rnd.uniform(-4, 4), (p[1] + q[1]) / 2 * 1.08 + rnd.uniform(-4, 4))
        rings.append({"pts": [p, m, q], "need": (i1, i2), "rootf": k / 5})
    return rays, branches, rings


CRACK_GROW = [0.30, 0.55, 0.76, 0.90, 0.97, 1.0]


def crack_frames(fx, color, under, wscale=1.0):
    rays, branches, rings = crack_geometry()
    ax, ay = fx.anchor
    sh = lambda p: [(ax + x, ay + y) for x, y in p]
    for g in CRACK_GROW:
        d = fx.doc()
        layers = []
        for r in rays:
            p = trim(sh(r["pts"]), 0, g)
            layers.append((p, lambda t, g=g: (4.4 - 3.0 * t * g) * wscale))
        for b in branches:
            if g > b["rootf"] + 0.05:
                gb = clamp01((g - b["rootf"]) / (1 - b["rootf"]) * 1.4)
                p = trim(sh(b["pts"]), 0, gb)
                layers.append((p, lambda t: (2.6 - 1.5 * t) * wscale))
        for r in rings:
            if g > r["rootf"] + 0.2:
                gr = clamp01((g - r["rootf"] - 0.2) / 0.35)
                p = trim(sh(catmull_open(r["pts"], 6)), 0.5 - gr / 2, 0.5 + gr / 2)
                layers.append((p, lambda t: 2.1 * wscale))
        if under:
            for p, wf in layers:
                if len(p) > 1:
                    d.add(ribbon(p, lambda t, wf=wf: wf(t) + 2.6, under, opacity=0.8, caps=(True, True)))
        for p, wf in layers:
            if len(p) > 1:
                d.add(ribbon(p, wf, color, caps=(True, True)))
        d.add(f'<circle cx="{ax}" cy="{ay}" r="{5.5 * wscale:.1f}" fill="{color}"/>')
        fx.push(d)


def fx_crack_ice():
    """P105 on ice: thin white lines (pale-blue underline so they read on light and dark) branch out from the contact
    point within 6 frames, with a partial ring of connectors, then stay."""
    fx = FX("crack_ice", 380, 380, [190, 190], "frame", "the contact point on the ice shell", hold_last=True,
            patterns="P105 P103 P082", use="sunrise: 'he cracks the ice open' (with impact_star on frame 0 and "
            "ice_shards from frame 2)",
            notes="Frames 0-5 grow, then HOLD frame 5 for as long as the shell is shown; scale 0.5-1.2; rotate freely "
                  "(it is a web, rotation hides the repeat).")
    crack_frames(fx, "#ffffff", "#6f9cc0")
    return fx


def fx_crack_ink():
    """P105 variant in dark ink (V09's dark crack star), for light surfaces"""
    fx = FX("crack_ink", 380, 380, [190, 190], "frame", "the contact point", hold_last=True,
            patterns="P105", use="frozen-solid neighbour orange split, a frozen puddle, the pump's cracked glass gauge",
            notes="Frames 0-5 grow, then hold frame 5.")
    crack_frames(fx, INK, None, wscale=0.85)
    return fx


def fx_ice_shards():
    """matter after the light (P103): four angular ice shards fly out and fall, spinning; 20 frames"""
    fx = FX("ice_shards", 380, 330, [190, 150], "frame", "the contact point (same as crack_ice)",
            patterns="P103 P095 (debris)", use="'he cracks the ice open' - starts 2 frames after crack_ice/impact_star",
            notes="Four shards only; mirror or rotate for variety. Pops off at frame 19.")
    rnd = random.Random(11)
    shards = []
    for vx, vy, sz, sp in ((-7.0, -10.5, 30, -14), (6.0, -12.0, 26, 18), (9.5, -5.0, 22, 11), (-5.0, -6.0, 20, -20)):
        k = rnd.choice([3, 4])
        pts = []
        for i in range(k):
            a = 2 * math.pi * i / k + rnd.uniform(-0.35, 0.35)
            r = sz * rnd.uniform(0.6, 1.0)
            pts.append((math.cos(a) * r, math.sin(a) * r * 0.8))
        shards.append((vx, vy, sp, pts))
    ax, ay = fx.anchor
    for f in range(20):
        d = fx.doc()
        for vx, vy, sp, pts in shards:
            x = ax + vx * f; y = ay + vy * f + 0.75 * f * f
            a = math.radians(sp * f)
            P = [(x + px * math.cos(a) - py * math.sin(a), y + px * math.sin(a) + py * math.cos(a)) for px, py in pts]
            d.add(f'<path d="{poly(P)}" fill="{ICE}" stroke="{ICE_EDGE}" stroke-width="2.4" stroke-linejoin="round"/>')
            # one white edge highlight
            d.add(ribbon([P[0], P[1]], lambda t: 3.0 * math.sin(math.pi * t) + 0.5, "#ffffff"))
        fx.push(d)
    return fx


def fx_impact_star():
    """the light half of an impact (P103/P104 alternative): a 10-ray starburst, white-warm, full size on frame 0,
    shrinking away in 10 frames (a flash lasts ~0.3 s, peaks in 0-1 frames, R011)."""
    fx = FX("impact_star", 260, 260, [130, 130], "frame", "the contact point", blend="over (or add)",
            patterns="P103 P104 R011 P159", use="the knife/tool hits the ice shell at sunrise; the pump's last cough",
            notes="Frame 0 = the contact frame. Matter (shards, dust) 1-3 frames later.")
    sc = [1.0, 1.12, 1.05, 0.9, 0.75, 0.6, 0.45, 0.32, 0.2, 0.1]
    gl = [1.0, 0.95, 0.85, 0.7, 0.55, 0.42, 0.3, 0.2, 0.12, 0.05]
    c = fx.anchor[0]
    for s, g in zip(sc, gl):
        d = fx.doc()
        d.radial(c, c, 110, [(0, FLASH, 0.6 * g), (0.3, FLASH, 0.35 * g), (0.65, FLASH, 0.1 * g), (1, FLASH, 0)])
        for i in range(10):
            a = math.radians(-90 + i * 36 + (6 if i % 2 else 0))
            L = (100 if i % 2 == 0 else 62) * s
            pts = [(c + math.cos(a) * L * j / 12, c + math.sin(a) * L * j / 12) for j in range(13)]
            d.add(ribbon(pts, lambda t, s=s: 11.0 * (0.5 + 0.5 * s) * (1 - t) ** 1.4, FLASH))
        d.add(f'<circle cx="{c}" cy="{c}" r="{17 * s:.1f}" fill="#ffffff"/>')
        fx.push(d)
    return fx


# ---------------------------------------------------------------- pump, dust (soft volumes, frame space)
def puff_lobes(d, cx, cy, r, a, dark, light, spread=1.0):
    """a cloud of four big merged lobes (no outline, no small round bits): darker low, lighter top"""
    d.blob(cx, cy + r * 0.15, r * 1.10, r * 0.92, dark, a)
    d.blob(cx - r * 0.55 * spread, cy + r * 0.10, r * 0.78, r * 0.70, dark, a * 0.85)
    d.blob(cx + r * 0.58 * spread, cy - r * 0.05, r * 0.82, r * 0.72, mix(dark, light, 0.5), a * 0.85)
    d.blob(cx + r * 0.05, cy - r * 0.45, r * 0.85, r * 0.72, light, a * 0.8)


def pump_puff_at(d, ax, ay, f, size):
    """one exhaust puff started at frame 0: cough out of the pipe in 0 frames, swell, rise, fade by frame 23"""
    if f < 0 or f > 23:
        return
    e = ease_out(f / 18)
    cx, cy = ax + 55 * e * (0.5 + 0.5 * size), ay - 20 - 210 * e * (0.55 + 0.45 * size)
    r = (16 + 70 * ease_out(f / 14)) * size
    a = 0.92 * (1 - smooth((f - 4) / 19))
    puff_lobes(d, cx, cy, r, a, SMOKE, SMOKE_LIGHT)


def fx_pump_puff():
    fx = FX("pump_puff", 320, 400, [90, 360], "frame", "the open end of the pump's exhaust pipe",
            patterns="P096 P095 (engine exhaust, V07)", use="one cough of the choking pump",
            notes="Soft grey volume, no outline. See pump_sputter for the choking rhythm.")
    for f in range(24):
        d = fx.doc(); pump_puff_at(d, *fx.anchor, f, 1.0); fx.push(d)
    return fx


SPUTTER = [(0, 1.0), (7, 0.55), (22, 0.85), (34, 0.4)]


def fx_pump_sputter():
    """'the pump chokes': four coughs in an uneven rhythm, getting weaker; 58 frames (~1.9 s)"""
    fx = FX("pump_sputter", 320, 400, [90, 360], "frame", "the open end of the pump's exhaust pipe",
            patterns="P096 P099 (smoke 1.9 s)", use="'At three in the morning, the pump chokes'",
            notes="Pair with props.pump(choke, t) shaking; each cough start = a quiet engine-cough SFX candidate.",
            coughs=[{"frame": a, "size": b} for a, b in SPUTTER])
    for f in range(58):
        d = fx.doc()
        for st, sz in SPUTTER:
            pump_puff_at(d, *fx.anchor, f - st, sz)
        fx.push(d)
    return fx


def dust_at(d, ax, ay, f, n=41, size=1.0):
    """one dust mass: a wide low base that ties everything together, two flattened side lobes rolling outward and
    one taller crown lobe rising; lobes always overlap by more than half (no row of separate balls)"""
    e = ease_out(f / 18)
    a = [0.5, 0.8][f] if f < 2 else 0.85 * (1 - smooth((f - 6) / (n - 7)))
    g = ease_out(f / 22)
    R = lambda r0, r1: (r0 + (r1 - r0) * g) * size
    d.blob(ax, ay - 14 * e * size, R(30, 215), R(12, 52), DUST_DARK, a * 0.85)                     # base
    d.blob(ax - 92 * e * size, ay - 26 * e * size, R(20, 118), R(14, 64), DUST_DARK, a * 0.9)      # left roll
    d.blob(ax + 98 * e * size, ay - 22 * e * size, R(20, 112), R(14, 60), DUST, a * 0.9)           # right roll
    d.blob(ax - 18 * e * size, ay - 58 * e * size, R(24, 104), R(20, 80), mix(DUST, "#ffffff", 0.18), a)   # crown


def fx_dust_puff():
    """P106: a soft tan cloud bursting out both ways from a landing / impact, rising a little; 41 frames (1.38 s)"""
    fx = FX("dust_puff", 560, 300, [280, 260], "frame", "the ground contact point",
            patterns="P106 P096 P103", use="the farmer's skid stop at the pump; a dropped crate; a stumble",
            notes="Tan reads warm at night - tint toward the ground colour of the shot if it pops too much.")
    for f in range(41):
        d = fx.doc(); dust_at(d, *fx.anchor, f); fx.push(d)
    return fx


def fx_dust_kick():
    """small one-sided kick of dust behind a running foot; 16 frames. Drawn for a runner going RIGHT (kick goes
    left); mirror for a runner going left."""
    fx = FX("dust_kick", 280, 170, [220, 150], "frame", "the foot at push-off",
            patterns="P106", use="footfalls of the 3 a.m. sprint (every other step is plenty)",
            notes="Mirror for a left-going runner.")
    ax, ay = fx.anchor
    for f in range(16):
        d = fx.doc()
        e = ease_out(f / 10)
        a = 0.75 * (1 - smooth((f - 3) / 12))
        # one long lobe streaming back and up, a rounder head where it slows; overlapping, not beads
        d.blob(ax - 55 * e, ay - 14 * e, 16 + 66 * e, 9 + 22 * e, DUST_DARK, a, rot=-12)
        d.blob(ax - 105 * e, ay - 34 * e, 12 + 48 * e, 10 + 34 * e, mix(DUST, "#ffffff", 0.15), a * 0.85)
        fx.push(d)
    return fx


# ---------------------------------------------------------------- fire (flat flame, frame space)
def flame_poly(cx, base, B, tongues, sway, hb, expo=1.1):
    """flame silhouette: the max of pointed peaks (V valleys between them) over a rounded bulb; points higher up
    are pushed sideways by the sway, so the tongues curve"""
    N = 150
    top = []
    Hmax = max(t[2] for t in tongues) or 1.0
    for i in range(N):
        x = -B + 2 * B * i / (N - 1)
        u = x / B
        h = hb * math.sqrt(max(0.0, 1 - u * u))
        for c, w, hh in tongues:
            v = (x - c) / w
            if abs(v) < 1:
                h = max(h, hh * (1 - abs(v)) ** expo)
        top.append((cx + x + sway * (h / Hmax) ** 1.6, base - h))
    bot = [(cx + B * math.cos(math.pi * k / 20), base + 0.09 * B * math.sin(math.pi * k / 20)) for k in range(21)]
    return top + bot


FLAME_LAYERS = [   # (base width, [(centre, half width, height) in units of the layer's base width / px], phase seed)
    (1.00, [(-0.60, 0.44, 118), (-0.28, 0.52, 180), (0.02, 0.62, 250), (0.33, 0.52, 186), (0.62, 0.44, 122)]),
    (0.74, [(-0.42, 0.62, 120), (0.02, 0.78, 172), (0.40, 0.62, 126)]),
    (0.50, [(-0.26, 0.80, 92), (0.24, 0.80, 98)]),
    (0.30, [(0.0, 1.10, 52)]),
]


def fx_fire_flicker():
    """flat drawn flame (P096 register b: hard edges, no outline): four nested colour layers whose tongues rise and
    fall at full frame rate; 24-frame seamless loop. Licks leave the tips and shrink away."""
    fx = FX("fire_flicker", 280, 400, [140, 350], "frame", "the centre of the barrel mouth", loop=True,
            patterns="P096 P099 (flame 2.5 s) P138", use="the neighbour's barrel fires (2D layer over / instead of the "
            "3D flame in close shots); the last beat, warming his hands",
            notes="Width at the base ~200 px = a barrel mouth seen at medium distance; scale with the barrel. Put "
                  "halo_fire behind it. Offset the loop phase per barrel so they do not pulse together. The rounded "
                  "bottom (20 px under the anchor) is meant to sit inside the barrel.")
    T = 24
    B = 100.0
    cx, base = fx.anchor
    rnd = random.Random(5)
    layers = []
    for bs, tg in FLAME_LAYERS:
        ks = [1, 2, 3]
        layers.append((bs, [(c * B * bs, w * B * bs, h, rnd.choice(ks), rnd.uniform(0, 6.28), rnd.uniform(0, 6.28))
                            for c, w, h in tg]))
    for f in range(T):
        d = fx.doc()
        ph = 2 * math.pi * f / T
        sway = 12 * math.sin(ph + 0.4) + 5 * math.sin(2 * ph + 1.3)
        for li, (bs, tg) in enumerate(layers):
            tongues = [(c + 5 * math.sin(ph * k + p1), w, h * (0.85 + 0.15 * math.sin(ph * k + p1) + 0.05 * math.sin(3 * ph + p2)))
                       for c, w, h, k, p1, p2 in tg]
            pts = flame_poly(cx, base - li * 5, B * bs, tongues, sway * (1 - 0.2 * li), 62 * (1 - 0.15 * li))
            d.add(f'<path d="{poly(pts)}" fill="{FIRE[li]}"/>')
        # licks: small flames that leave a tip and shrink while rising (two per loop, different tongues)
        for start, tip_i in ((3, 2), (15, 1)):
            k = (f - start) % T
            if k < 11:
                c, w, h, kk, p1, p2 = layers[0][1][tip_i]
                hh = h * (0.85 + 0.15 * math.sin(2 * math.pi * start / T * kk + p1))
                s = 1 - k / 11
                y = base - hh - 14 - 7.5 * k
                x = cx + c + sway * 0.9 + 3 * math.sin(k)
                pts = teardrop(x, y, 20 * s + 2, 40 * s + 4, -math.pi / 2, m=1.6)
                d.add(f'<path d="{poly(pts)}" fill="{FIRE[0]}"/>')
                if s > 0.35:
                    pts2 = teardrop(x, y + 3, 10 * s, 20 * s, -math.pi / 2, m=1.6)
                    d.add(f'<path d="{poly(pts2)}" fill="{FIRE[1]}"/>')
        fx.push(d)
    return fx


# ---------------------------------------------------------------- halos and light events (frame space, P138/P182/P107)
def halo_stops(R, rc, color, peak, d50, d10, core=None, core_alpha=1.0, n=40, mult=1.0):
    # (a smoothstep taper over the outer 18 % of R takes the last few per cent of alpha to zero: no edge ring)
    """radial stops for a halo whose excess falls to 50 % at d50 and to 10 % at d10 beyond the core edge
    (stretched exponential exp(-(d/s)^p) fitted through both points)"""
    p = math.log(math.log(10) / math.log(2)) / math.log(d10 / d50)
    s = d50 / math.log(2) ** (1 / p)
    st = []
    if rc > 0:
        cc = core or color
        st += [(0.0, cc, core_alpha * mult), (max(rc - 1.5, 0) / R, cc, core_alpha * mult)]
    for i in range(n + 1):
        dd = (R - rc) * (i / n) ** 1.7
        o = (rc + dd) / R
        a = peak * math.exp(-(dd / s) ** p) * mult * (1 - smooth((o - 0.82) / 0.18)) if i < n else 0.0
        st.append((o, color, a))
    return st, p, s


def hex_rgb(c):
    return [int(c[i:i + 2], 16) for i in (1, 3, 5)]


def halo_raster(R, rc, color, core, core_alpha, peak, s_, p_, mult, seed):
    """the halo law evaluated per pixel in float (straight alpha, exact colour, no gradient-stop kinks, no
    premultiplied-colour error at low alpha), with a +-0.5 LSB dither on alpha so 8-bit steps do not ring"""
    def draw(w, h, scale):
        import numpy as np
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float64)
        cx = cy = R * scale
        r = np.hypot(xx + 0.5 - cx, yy + 0.5 - cy) / scale          # in unscaled px
        d = np.maximum(r - rc, 0.0)
        o = np.clip((r / R - 0.82) / 0.18, 0.0, 1.0)
        taper = 1.0 - o * o * (3 - 2 * o)
        a = peak * mult * np.exp(-(d / s_) ** p_) * taper
        a[r >= R] = 0.0
        col = np.array(hex_rgb(color), np.float64)
        rgb = np.broadcast_to(col, (h, w, 3)).copy()
        if rc > 0:
            cov = np.clip((rc - r) / (1.5 / scale) + 0.5, 0.0, 1.0)
            ca = core_alpha * mult
            acore = cov * ca
            atot = acore + (1 - cov) * a
            wc = np.where(atot > 1e-6, acore / np.maximum(atot, 1e-6), 0.0)[..., None]
            rgb = wc * np.array(hex_rgb(core or color), np.float64) + (1 - wc) * rgb
            a = atot
        rng = np.random.default_rng(seed)
        a8 = np.clip(np.floor(a * 255 + 0.5 + (rng.random(a.shape) - 0.5)), 0, 255)
        a8[a <= 0] = 0
        out = np.dstack([np.clip(np.round(rgb), 0, 255), a8]).astype(np.uint8)
        return out
    return draw


def halo_raster_offset(R, rr, rc, color, core, core_alpha, peak, s_, p_, mult, seed):
    """a smaller halo (radius rr) centred in a 2R canvas"""
    inner = halo_raster(rr, rc, color, core, core_alpha, peak, s_, p_, mult, seed)

    def draw(w, h, scale):
        import numpy as np
        out = np.zeros((h, w, 4), np.uint8)
        n = int(math.ceil(2 * rr * scale))
        n += (w - n) % 2                    # keep it centred on whole pixels
        sub = inner(n, n, n / (2 * rr))
        o = (w - n) // 2
        out[o:o + n, o:o + n] = sub
        return out
    return draw


def halo_fx(name, R, rc, color, peak, d50, d10, core=None, attach="", use="", notes="", mults=(1.0,), rgrow=None,
            hold_last=False, patterns="P138 P182", core_alpha=1.0, blend=None):
    if blend is None:
        blend = ("over: keeps a warm hue on night blue (add or screen turn warm light pink there)"
                 if color in (LAMP, FIREGLOW, WARM) else "add (or screen); over also works")
    fx = FX(name, int(2 * R), int(2 * R), [R, R], "frame", attach, blend=blend,
            patterns=patterns, use=use, notes=notes, hold_last=hold_last)
    for i, m in enumerate(mults):
        d = fx.doc()
        rr = R * (rgrow[i] if rgrow else 1.0)
        k = rr / R
        stops, p, s = halo_stops(rr, rc * k, color, peak, d50 * k, d10 * k, core=core, core_alpha=core_alpha, mult=m)
        d.radial(R, R, rr, stops)
        fx.push(d)
        fx.raster = fx.raster or []
        fx.raster.append(halo_raster(rr, rc * k, color, core, core_alpha, peak, s, p, m, seed=1000 + i)
                         if rr == R else halo_raster_offset(R, rr, rc * k, color, core, core_alpha, peak, s, p, m, 1000 + i))
    fx.extra["profile"] = {"core_r": rc, "r50_beyond_core": d50, "r10_beyond_core": d10, "peak_alpha": peak,
                           "law": "alpha = peak * exp(-(d / %.1f) ** %.3f), d = px beyond the core" % (s, p)}
    return fx


def fx_halo_lamp():
    # P182: small light: r10 = 55 px beyond the core, r50 = 0.48 * r10 (from the centre); core clipped white
    rc = 12.0; r10 = rc + 55; r50 = 0.48 * r10
    return halo_fx("halo_lamp", 128, rc, LAMP, 0.85, r50 - rc, r10 - rc, core="#ffffff",
                   attach="centre of a small practical light (porch lamp, pump-shed bulb, truck lamp)",
                   use="porch lamps, the pump-shed bulb, truck headlamps (P107: steady)",
                   notes="Size rule of P182: keep the reach (55 px beyond the core at 1080 px width) whatever the "
                         "lamp's size; do not scale it with the lamp. Tint the colour per light.")


def fx_lamp_on():
    rc = 12.0; r10 = rc + 55; r50 = 0.48 * r10
    return halo_fx("lamp_on", 128, rc, LAMP, 0.85, r50 - rc, r10 - rc, core="#ffffff", mults=(0.5, 1.0), hold_last=True,
                   attach="centre of the light", patterns="P107 P138",
                   use="a light that matters switching on: the farmer flicks the pump-shed light at 3 a.m.",
                   notes="P107: a story light switches in one or two frames. 2 frames, then hold frame 1 (= halo_lamp).")


def fx_halo_moon():
    # P138: the moon's halo reaches ~16 % of the frame width (r10 ~ 170 px from the centre); disc ~60 px radius
    rc = 60.0; r10 = 170.0; r50 = 0.48 * r10
    return halo_fx("halo_moon", 400, rc, MOON, 0.7, r50 - rc, r10 - rc, core_alpha=0.7,
                   attach="the moon's centre (behind the moon disc)",
                   use="every night shot with the moon in frame (cold light = blue, P109)",
                   notes="The core is filled with the halo colour at peak alpha: put the moon disc on top.")


def fx_halo_fire():
    # a larger emitter with no hard core (the flame is the core): r10 = 190 px, r50 = 0.48 r10 from the centre
    # (P182: fireballs reach 195-450 px beyond their core; a barrel fire is smaller)
    return halo_fx("halo_fire", 360, 0.0, FIREGLOW, 0.62, 0.48 * 190, 190.0,
                   attach="the middle of the flame body (about 110 px above the barrel mouth at fire_flicker scale)",
                   use="behind every barrel fire; pulse its alpha 0.85-1.0 with the flame",
                   notes="Shots with fire are softer and hazier (P170): this glow does part of that.")


def fx_halo_soft():
    # a neutral, normalised small-light profile (r50 = 0.48 r10) to tint and scale for anything else
    return halo_fx("halo_soft", 256, 0.0, "#ffffff", 1.0, 0.48 * 160, 160.0,
                   attach="centre of any emitter", use="generic: windows, the hand warmer, a phone, a flashlight",
                   notes="White, normalised (alpha 1 at the centre): tint and scale it; keep the falloff shape.")


def fx_warmer_glow():
    # P107: a glow that grows as an event over 13-30 frames (V04 hole glow); here 20 frames, then hold
    n = 20
    mults = [0.15 + 0.85 * smooth(i / (n - 1)) for i in range(n)]
    grow = [0.35 + 0.65 * ease_out(i / (n - 1)) for i in range(n)]
    return halo_fx("warmer_glow", 150, 0.0, WARM, 0.8, 0.48 * 120, 120.0, mults=mults, rgrow=grow, hold_last=True,
                   attach="the centre of the hand warmer pouch", patterns="P107 P155 P138",
                   use="'Ever clicked a reusable hand warmer? ... it gets hot' (state change shown as light)",
                   notes="20 frames from the click, then hold the last frame.")


EFFECTS = [fx_sweat_drop, fx_shake_lines, fx_startle_pop, fx_breath_puff, fx_leg_smear,
           fx_sprinkler_jet, fx_splash, fx_drip,
           fx_ice_glint, fx_crack_ice, fx_crack_ink, fx_ice_shards, fx_impact_star,
           fx_pump_puff, fx_pump_sputter, fx_dust_puff, fx_dust_kick,
           fx_fire_flicker, fx_halo_fire, fx_halo_lamp, fx_lamp_on, fx_halo_moon, fx_halo_soft, fx_warmer_glow]


# ================================================================================================ output
def render(fx, root, scale=1.0, write_svg=True):
    import cairosvg
    out = os.path.join(root, "frames", fx.name)
    if os.path.isdir(out):
        shutil.rmtree(out)
    os.makedirs(out)
    for i, svg in enumerate(fx.frames):
        base = os.path.join(out, f"{fx.name}_{i:03d}")
        if write_svg:
            open(base + ".svg", "w").write(svg)
        w, h = int(round(fx.w * scale)), int(round(fx.h * scale))
        if fx.raster:
            from PIL import Image
            Image.fromarray(fx.raster[i](w, h, scale), "RGBA").save(base + ".png", optimize=True)
        else:
            cairosvg.svg2png(bytestring=svg.encode(), write_to=base + ".png", output_width=w, output_height=h)


def manifest_entry(fx, scale):
    n = len(fx.frames)
    e = {"name": fx.name, "frames": n, "fps": FPS, "duration_s": round(n / FPS, 3),
         "png": f"frames/{fx.name}/{fx.name}_%03d.png", "svg": f"frames/{fx.name}/{fx.name}_%03d.svg",
         "size": [int(round(fx.w * scale)), int(round(fx.h * scale))],
         "anchor": [round(fx.anchor[0] * scale, 1), round(fx.anchor[1] * scale, 1)],
         "space": fx.space, "attach": fx.attach, "loop": fx.loop, "hold_last": fx.hold_last, "blend": fx.blend,
         "patterns": fx.patterns, "use": fx.use, "notes": fx.notes}
    e.update(fx.extra)
    return e


def build(only=None, scale=1.0, write_svg=True, root=HERE):
    entries = {}
    mpath = os.path.join(root, "fx.json")
    if only and os.path.exists(mpath):
        try:
            entries = {e["name"]: e for e in json.load(open(mpath))["effects"]}
        except Exception:
            entries = {}
    for fn in EFFECTS:
        fx = fn()
        if only and fx.name not in only:
            continue
        render(fx, root, scale, write_svg)
        entries[fx.name] = manifest_entry(fx, scale)
        print(f"  {fx.name:15s} {len(fx.frames):3d} frames  {fx.w}x{fx.h}", flush=True)
    order = [fn().name for fn in EFFECTS]
    man = {
        "kit": "oranges-short 2D effects (Rick's Clips techniques)", "fps": FPS, "png_scale": scale, "ink": INK,
        "spaces": {
            "body": {"what": "pixels of the character PNGs (iceland-short/public/oranges/chars/*_body_*.png: base "
                             "800x1000 at scale 1.5 = 1200x1500)", "head_center": list(HEAD_C), "head_width": HW,
                     "hip_y": HIP_Y, "sole_y": SOLE_Y, "how": "scale the effect card exactly like the body card and put its "
                     "anchor on the named body point; drawn for face_dir +1, mirror for -1"},
            "frame": {"what": "pixels of a 1080x1920 frame at a medium framing", "how": "scale with the shot"}},
        "registers": "P096: soft volumes (breath, dust, smoke) have no outline; accents (drop, glint, crack, flame, "
                     "marks) are flat with hard edges; halos are additive glows",
        "density": "P094: effects in ~3 of 4 shots, 7-14 effect moments per minute, mostly small (P101); first and "
                   "last shot carry effects, the last the most (P097)",
        "effects": [entries[n] for n in order if n in entries]}
    json.dump(man, open(mpath, "w"), indent=1)
    return man


# ================================================================================================ sheet and test video
def load_frames(root, e):
    from PIL import Image
    return [Image.open(os.path.join(root, e["png"] % i)).convert("RGBA") for i in range(e["frames"])]


def night_bg(w, h):
    from PIL import Image
    import numpy as np
    top, bot = np.array([0x2d, 0x44, 0x8c], float), np.array([0x18, 0x32, 0x7f], float)
    t = np.linspace(0, 1, h)[:, None]
    row = (top * (1 - t) + bot * t).astype(np.uint8)
    arr = np.repeat(row[:, None, :], w, axis=1)
    return Image.fromarray(arr, "RGB").convert("RGBA")


def make_sheet(root, out, per_row=14, cell=150):
    from PIL import Image, ImageDraw, ImageFont
    man = json.load(open(os.path.join(root, "fx.json")))
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 17)
    fontb = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 20)
    lab = 230
    blocks = []
    for e in man["effects"]:
        frs = load_frames(root, e)
        bb = None
        for im in frs:
            b = im.getbbox()
            if b:
                bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
        if bb is None:
            bb = (0, 0, frs[0].width, frs[0].height)
        m = 6
        bb = (max(bb[0] - m, 0), max(bb[1] - m, 0), min(bb[2] + m, frs[0].width), min(bb[3] + m, frs[0].height))
        bw, bh = bb[2] - bb[0], bb[3] - bb[1]
        k = min((cell - 8) / bw, (cell - 8) / bh)
        thumbs = [im.crop(bb).resize((max(1, int(bw * k)), max(1, int(bh * k))), Image.LANCZOS) for im in frs]
        rows = math.ceil(len(thumbs) / per_row)
        blocks.append((e, thumbs, rows, k))
    W = lab + per_row * cell + 10
    H = 60 + sum(2 * rows * cell + 34 for _, _, rows, _ in blocks)
    sheet = Image.new("RGBA", (W, H), (236, 236, 240, 255))
    dr = ImageDraw.Draw(sheet)
    dr.text((12, 16), "oranges-short fx kit: every frame of every effect, on night blue (#2d448c) and on white. "
                      "Frame numbers top-left of each cell; thumbnails cropped to the effect's union box.", font=font,
            fill=(30, 30, 40))
    y = 60
    nb = night_bg(per_row * cell, 4000)
    for e, thumbs, rows, k in blocks:
        dr.text((12, y + 4), e["name"], font=fontb, fill=(20, 20, 30))
        info = f'{e["frames"]} fr, {e["duration_s"]} s' + (", loop" if e["loop"] else "") + (", hold last" if e["hold_last"] else "")
        dr.text((12, y + 30), info, font=font, fill=(60, 60, 70))
        dr.text((12, y + 52), f'{e["space"]} space, x{k:.2f}', font=font, fill=(60, 60, 70))
        dr.text((12, y + 74), e["patterns"][:24], font=font, fill=(90, 90, 100))
        for bgi in range(2):
            y0 = y + bgi * rows * cell
            if bgi == 0:
                sheet.alpha_composite(nb.crop((0, 0, per_row * cell, rows * cell)), (lab, y0))
            else:
                dr.rectangle((lab, y0, lab + per_row * cell - 1, y0 + rows * cell - 1), fill=(255, 255, 255, 255))
            for i, t in enumerate(thumbs):
                cx = lab + (i % per_row) * cell; cy = y0 + (i // per_row) * cell
                sheet.alpha_composite(t, (cx + (cell - t.width) // 2, cy + (cell - t.height) // 2))
                dr.rectangle((cx, cy, cx + cell - 1, cy + cell - 1), outline=(120, 130, 160, 255) if bgi == 0 else (215, 215, 222, 255))
                dr.text((cx + 4, cy + 2), str(i), font=font, fill=(200, 210, 240) if bgi == 0 else (150, 150, 160))
        y += 2 * rows * cell + 34
    sheet.convert("RGB").save(out)
    return out


def test_character(chars_dir, who="farmer", face="stunned", body="rest"):
    """the body + face + hat of a cast member composited in the body-PNG space (1200x1500), or None"""
    from PIL import Image
    try:
        b = Image.open(os.path.join(chars_dir, f"{who}_body_{body}.png")).convert("RGBA")
        c = Image.new("RGBA", b.size, (0, 0, 0, 0)); c.alpha_composite(b)
        for layer in (f"face_{face}", "hat"):
            p = os.path.join(chars_dir, f"{who}_{layer}.png")
            if os.path.exists(p):
                l = Image.open(p).convert("RGBA")
                c.alpha_composite(l, (int(HEAD_C[0] - l.width / 2), int(HEAD_C[1] - 363)))
        return c
    except Exception:
        return None


def make_video(root, out, chars_dir):
    """every effect playing at 30 fps on night blue (top half) and white (bottom half), 1080x1920 h264 yuv420p"""
    from PIL import Image, ImageDraw, ImageFont
    man = json.load(open(os.path.join(root, "fx.json")))
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 26)
    Wv, Hv, Hh = 1080, 1920, 960
    blue = night_bg(Wv, Hh)
    white = Image.new("RGBA", (Wv, Hh), (255, 255, 255, 255))
    cast = {}

    def char(who, face, body="rest"):
        key = (who, face, body)
        if key not in cast:
            cast[key] = test_character(chars_dir, who, face, body)
        return cast[key]

    proc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{Wv}x{Hv}",
                             "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                             "-pix_fmt", "yuv420p", "-threads", "2", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    total = 0
    for e in man["effects"]:
        frs = load_frames(root, e)
        n = e["frames"]
        if n == 1:
            seq = [0] * 45
        elif e["loop"]:
            seq = [i % n for i in range(max(60, 2 * n))]
        elif e["hold_last"]:
            seq = list(range(n)) + [n - 1] * 36
        else:
            seq = list(range(n)) + [-1] * 12 + list(range(n)) + [-1] * 8
        # where and how big in each half
        if e["space"] == "body":
            k = 0.5 if e["name"] == "leg_smear" else 0.62
            hc = (540, 260 if e["name"] == "leg_smear" else 400)
        else:
            k = 1.0
            hc = None
        for si, fi in enumerate(seq):
            frame = Image.new("RGBA", (Wv, Hv))
            for half, bg in ((0, blue), (1, white)):
                lay = bg.copy()
                dr = ImageDraw.Draw(lay)
                ox, oy = 0, 0
                if e["space"] == "body":
                    who, face, body = "farmer", "stunned", "rest"
                    if e["name"] == "shake_lines":
                        face = "angry"
                    if e["name"] == "breath_puff":
                        face = "neutral"
                    if e["name"] == "leg_smear":
                        who, face, body = "farmpj", "alarmed", f"walk{1 + (si // 2) % 4}"
                    c = char(who, face, body)
                    bx, by = hc[0] - HEAD_C[0] * k, hc[1] - HEAD_C[1] * k
                    jit = (0, 0)
                    if e["name"] == "shake_lines":
                        jit = SHAKE_JITTER[si % len(SHAKE_JITTER)]
                    ex, ey = bx, by
                    if e["name"] == "leg_smear":
                        ex, ey = bx + e["body_offset"][0] * k, by + e["body_offset"][1] * k
                    elif e["name"] == "breath_puff":
                        ex, ey = bx + HEAD_C[0] * k - e["anchor"][0] * k, by + (HEAD_C[1] + 0.2 * HW) * k - e["anchor"][1] * k
                    else:
                        ex, ey = hc[0] - e["anchor"][0] * k, hc[1] - e["anchor"][1] * k
                    eff = frs[fi].resize((int(frs[fi].width * k), int(frs[fi].height * k)), Image.LANCZOS) if fi >= 0 else None
                    if eff is not None and e["name"] == "leg_smear":
                        lay.alpha_composite(eff, (int(ex), int(ey)))
                    if c is not None:
                        cs = c.resize((int(c.width * k), int(c.height * k)), Image.LANCZOS)
                        lay.alpha_composite(cs, (int(bx + jit[0]), int(by + jit[1])))
                    if eff is not None and e["name"] != "leg_smear":
                        lay.alpha_composite(eff, (int(ex + jit[0]), int(ey + jit[1])))
                else:
                    ax, ay = 540, 520
                    nm = e["name"]
                    if nm.startswith("sprinkler"):
                        ax, ay = 160, 600
                        dr.rectangle((ax - 6, ay + 4, ax + 6, Hh), fill=(90, 90, 100, 255))
                    elif nm in ("crack_ice", "ice_glint", "ice_shards", "impact_star", "crack_ink", "drip"):
                        oc = (540, 480)
                        dr.ellipse((oc[0] - 125, oc[1] - 125, oc[0] + 125, oc[1] + 125), fill=(240, 138, 36, 255))
                        ice = Image.new("RGBA", (Wv, Hh), (0, 0, 0, 0))
                        ImageDraw.Draw(ice).ellipse((oc[0] - 140, oc[1] - 140, oc[0] + 140, oc[1] + 140), fill=(215, 240, 255, 95),
                                                    outline=(160, 200, 230, 200), width=3)
                        lay.alpha_composite(ice)
                        ax, ay = {"ice_glint": (470, 400), "drip": (540, 620)}.get(nm, oc)
                    elif nm.startswith("pump"):
                        ax, ay = 420, 760
                        dr.rectangle((ax - 14, ay, ax + 14, Hh), fill=(70, 66, 74, 255))
                    elif nm == "fire_flicker":
                        ax, ay = 540, 700
                        dr.rectangle((ax - 110, ay - 6, ax + 110, Hh), fill=(92, 84, 80, 255))
                    elif nm.startswith("dust") or nm == "splash":
                        ax, ay = 540, 700
                        dr.rectangle((0, ay, Wv, Hh), fill=(118, 93, 75, 255))
                    elif nm == "halo_fire":
                        ax, ay = 540, 520
                    if fi >= 0:
                        im = frs[fi]
                        # halos are meant for additive use: preview them added on the blue, over on white
                        px, py = int(ax - e["anchor"][0]), int(ay - e["anchor"][1])
                        if e["blend"].startswith("add") and half == 0:
                            import numpy as np
                            a = np.array(lay).astype(np.float32)
                            h_ = np.array(im).astype(np.float32)
                            y0, x0 = max(py, 0), max(px, 0)
                            y1, x1 = min(py + im.height, Hh), min(px + im.width, Wv)
                            sub = h_[y0 - py:y1 - py, x0 - px:x1 - px]
                            a[y0:y1, x0:x1, :3] += sub[..., :3] * sub[..., 3:4] / 255.0
                            lay = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
                        else:
                            lay.alpha_composite(im, (px, py))
                    if nm == "halo_moon":
                        dr2 = ImageDraw.Draw(lay)
                        dr2.ellipse((ax - 58, ay - 58, ax + 58, ay + 58), fill=(0xdf, 0xe6, 0xf6, 255))
                    if nm == "halo_fire":
                        pass
                d2 = ImageDraw.Draw(lay)
                tag = f'{e["name"]}   frame {fi if fi >= 0 else "-"}/{n - 1}' + ("   loop" if e["loop"] else "") + \
                      ("   hold" if e["hold_last"] else "")
                d2.text((24, 18), tag, font=font, fill=(235, 240, 255) if half == 0 else (60, 60, 70))
                frame.alpha_composite(lay, (0, half * Hh))
            proc.stdin.write(frame.convert("RGB").tobytes())
            total += 1
    proc.stdin.close(); proc.wait()
    return out, total


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", default="", help="comma list of effect names")
    ap.add_argument("--scale", type=float, default=1.0, help="PNG output scale (SVG unchanged)")
    ap.add_argument("--no-svg", action="store_true")
    ap.add_argument("--no-build", action="store_true", help="reuse frames/ and fx.json")
    ap.add_argument("--sheet", default="", help="write a contact sheet PNG here")
    ap.add_argument("--video", default="", help="write a 1080x1920 test MP4 here")
    ap.add_argument("--chars", default=os.path.join(HERE, "..", "..", "iceland-short", "public", "oranges", "chars"),
                    help="character PNGs for the test video")
    a = ap.parse_args()
    only = set(x for x in a.only.split(",") if x) or None
    if not a.no_build:
        build(only, a.scale, not a.no_svg)
    if a.sheet:
        print("sheet:", make_sheet(HERE, a.sheet))
    if a.video:
        print("video:", *make_video(HERE, a.video, os.path.abspath(a.chars)))


if __name__ == "__main__":
    main()
