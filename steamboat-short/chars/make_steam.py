"""Cast for "Why Perfect Boilers Don't Work" (the steamboat short), drawn with the same generator and rules as the
ice-oranges cast (oranges-short/chars/make_oranges.py, imported here unchanged): white bean heads, plum ink, barrel
torsos, arms from the shoulder, round ball hands, straight thick stick legs, Rick's eyes and brows on every face,
hair on everyone (no hats, no bald heads, no glasses), men only, no hand or held thing over the face.

Cast:
  eng     the youngest engineer (hero): blue work shirt under bib overalls, brown quiff, round rookie eyes. Holds the
          hand drill (hook) and the little lead plug he made.
  owner   his boat's owner: maroon suit, gold watch chain, dark slicked hair and a dark moustache. The only one who
          talks ("You put a hole in my boat?" mad; "Even your plug can't keep up." pleased).
  rival   the captain of the perfect boat: crisp white jacket, slicked black hair, smug.
  stoker1, stoker2  the perfect boat's stokers: sooty undershirt / work shirt with braces, shovels of coal.
  miner   the richest miner alive: purple frock coat, gold bow tie and chain, grey hair and goatee; holds the contract.
Run:  python3 make_steam.py [ids...]  ->  steamboat-short/chars/sprites/*.png + sprites.json (+ lineup.png)
"""
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, "/home/user/thegeocist/oranges-short/chars")
import make_oranges as MO
import make_characters as M
import coats as C
import ricks_eyes as R
import hats as HT
from make_characters import INK, mix, poly, catmull, ink_ring
sys.path.insert(0, HERE)
import sb_detail as SD

MO.OUT = f"{HERE}/sprites"
MO.MANIFEST = f"{HERE}/sprites.json"
S = MO.S
DOWN = MO.DOWN
# the owner talks while mad: a stern talk set too (his brows down, the same three talk mouths)
R.TEETH_STYLE = "full"     # the railroad grins: a full row of big teeth
R.SMIRK_STYLE = "rail"     # and its smirk: one short tapered stroke rising to the side
for _k in ("stern", "angry", "rage"):
    if _k not in R.TALK_KINDS: R.TALK_KINDS.append(_k)

SHOVEL_ARMS = [(((0.46, 0.50), (0.05, 0.55)), ((0.58, 0.62), (0.66, 0.88))), (((0.46, 0.45), (0.08, 0.45)), ((0.60, 0.55), (0.72, 0.66))),
               (((0.46, 0.44), (0.20, 0.46)), ((0.62, 0.46), (0.80, 0.50))), (((0.48, 0.42), (0.34, 0.46)), ((0.66, 0.44), (0.92, 0.50))),
               (((0.46, 0.44), (0.22, 0.46)), ((0.62, 0.48), (0.84, 0.52))), (((0.46, 0.48), (0.06, 0.52)), ((0.58, 0.60), (0.68, 0.82)))]


# ---------------- poses (left arm, right arm) in screen sides; right-facing figures reach with the right arm ----------------
MO.POSE.update({
    "drill":   (((0.46, 0.50), (0.18, 0.40)), ((0.60, 0.46), (0.74, 0.44))),     # brace drill held level, bit forward (faces right)
    **{f"shovel{k}": SHOVEL_ARMS[k] for k in range(6)},
    "paper": (((0.62, 0.42), (0.62, 0.26)), ((0.62, 0.42), (0.62, 0.26))),
    **{f"sign{k}": (((0.55, 0.45), (0.60, 0.30)), ((0.40, 0.52), (-0.50 + 0.07*(k % 3), 0.33 + 0.03*(k % 2)))) for k in range(6)},
    "contract_s": (((0.62, 0.40), (0.88, 0.30)), DOWN),
    **{f"drill{k}": (((0.46, 0.50), (0.18, 0.40)), ((0.60, 0.46), (0.74, 0.44))) for k in range(6)},
    "plug":    (DOWN, ((0.66, 0.12), (0.80, -0.20))),                              # the little plug held up beside the head (faces right)
    "shovel":  (((0.46, 0.52), (0.10, 0.44)), ((0.56, 0.58), (0.66, 0.78))),      # shovel of coal, blade low and forward (faces right)
    "contract": (((0.62, 0.40), (0.88, 0.30)), DOWN),                             # paper held out to the left (faces left)
    "point_l": (((0.74, 0.16), (1.12, 0.02)), DOWN),                              # point to the left (faces left)
    "fist_l":  (((0.66, 0.14), (0.78, -0.16)), DOWN),                             # a fist raised on the facing side (faces left)
})

# ---------------- garments: the detail pass lives in sb_detail.py (stitched straps and braces, flap pockets, seams,
# collars and lapels, neckerchief, belts and buckles, cuffs, smooth watch chains with fobs, pins, folds) ----------------
# ---------------- face extras ----------------
# A face accessory marked face_aware gets the face it sits on (its drawn eyes and mouth) so it can keep clear of them:
# make_characters.with_overlay is wrapped here at run time (the shared library file is not edited)
_with_overlay = M.with_overlay
def _with_overlay_fa(face_fn, overlay):
    if not getattr(overlay, "face_aware", False): return _with_overlay(face_fn, overlay)
    def face(x, y, W, H, s, f):
        return overlay(x, y, W, H, s, f, face_fn=face_fn)       # returns the face AND the accessory
    return face
M.with_overlay = _with_overlay_fa

def _feature_rows(svg, x, y, W, H, band=0.34, k=1.0):
    """rasterise a face drawing alone and return (top px, rows): rows[i] = True where any feature ink lies within
    `band` W of the face's centre line, at y = top + i/k"""
    import cairosvg, io
    from PIL import Image
    import numpy as np
    x0, y0, w, h = x - 0.6*W, y - 0.7*H, 1.2*W, 1.4*H
    doc = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*k:.0f}" height="{h*k:.0f}" viewBox="{x0:.1f} {y0:.1f} {w:.1f} {h:.1f}">'
           f'{svg}</svg>')
    a = np.asarray(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=doc.encode()))).convert("RGBA"))[..., 3]
    c0, c1 = int((0.6 - band)*W*k), int((0.6 + band)*W*k)
    return y0, (a[:, c0:c1] > 40).any(axis=1), k

def _eye_bottom_mouth_top(svg, x, y, W, H):
    """(lowest eye ink, top of the mouth ink) in px from the face drawing: scanning down from the eye line, the eyes'
    ink cluster ends at the first empty row; the mouth is the next ink below it"""
    y0, rows, k = _feature_rows(svg, x, y, W, H)
    ye = y + H*R.EYE_Y
    n = len(rows); i0, i1 = int((ye - 0.07*W - y0)*k), int((ye + 0.07*W - y0)*k)
    hits = [j for j in range(max(0, i0), min(n, i1)) if rows[j]]
    yi = int((ye - y0)*k)
    i = min(hits, key=lambda j: abs(j - yi)) if hits else yi    # the eyes' ink nearest the eye line
    while i < n and rows[i]: i += 1
    eb = y0 + i/k
    while i < n and not rows[i]: i += 1
    mt = y0 + i/k if i < n else None
    j = i
    while j < n and rows[j]: j += 1
    mb = y0 + j/k if i < n else None
    return eb, mt, mb

def _moustache_pts(cx, my, W, side, ctrl, root=0.040, tip=0.007):
    cl = catmull([(cx + side*u*W, my + v*W) for u, v in ctrl], 6)
    n = len(cl); left, right = [], []
    for i, (px, py) in enumerate(cl):
        t = i/(n - 1)
        w = (root*(1 - t)**0.85 + tip)*W/2
        qx, qy = cl[min(n - 1, i + 1)]; ox, oy = cl[max(0, i - 1)]
        dx, dy = qx - ox, qy - oy; L = math.hypot(dx, dy) or 1
        nx, ny = -dy/L, dx/L
        left.append((px + nx*w, py + ny*w)); right.append((px - nx*w, py - ny*w))
    return cl, left + right[::-1]

def dark_moustache(x, y, W, H, s, f, face_fn=None):
    """the owner's moustache, drawn like Rick's train passenger: a small dark handlebar between the eyes and the mouth,
    two arms that dip a little and curl up into a small hook at the tips, 0.040 W thick at the root. It sits at least
    0.75 eye-gaps under the eye line AND always leaves a clear skin gap of 0.15 eye-gaps under the eyes as this face
    draws them (big ring eyes push it lower); the owner's mouths are lowered (mouth_drop 0.30) so the mouth shows
    under it, and a face whose mouth would still touch it is redrawn with that mouth lowered just enough (at most
    0.40 eye-gaps more) for a clear gap. Two short lighter hair strokes along each arm. Returns face + moustache."""
    E = R.ES*W
    ye = y + H*R.EYE_Y; cx = x - f*R.MOUTH_DX*E; out = ""
    ctrl = [(0.000, -0.003), (0.030, 0.005), (0.062, 0.010), (0.092, 0.007), (0.113, -0.004), (0.122, -0.017), (0.117, -0.028), (0.105, -0.030), (0.097, -0.022)]
    _, pts0 = _moustache_pts(0.0, 0.0, W, 1, ctrl)
    top = min(p[1] for p in pts0)                   # the drawing's top edge relative to its line (negative: above)
    bot = max(p[1] for p in pts0)
    my = ye + 0.75*E
    face_svg = face_fn(x, y, W, H, s, f) if face_fn else ""
    if face_fn:
        eb, mt, mb = _eye_bottom_mouth_top(face_svg, x, y, W, H)
        my = max(my, eb + 0.15*E - top)
        need = my + bot + 0.035*W
        if mt is not None:                                      # lower this face's mouth to clear the moustache,
            keep = R.MOUTH_DROP                                 # but never closer than 0.07 W to the chin's ink
            room = (_chin_y(512, x, y, W, H, f) - 0.07*W - mb)/E   # (a big open mouth that would be is raised)
            want = max(0.0, (need - mt)/E + 0.01) if mt < need else 0.0
            delta = max(-keep, min(0.40, want, room))
        if mt is not None and abs(delta) > 0.005:
            R.MOUTH_DROP = keep + delta
            try: face_svg = face_fn(x, y, W, H, s, f)
            finally: R.MOUTH_DROP = keep
    out = face_svg
    for side in (-1, 1):
        cl, pts = _moustache_pts(cx, my, W, side, ctrl)
        n = len(cl)
        out += f'<path d="{poly(pts + pts[:1])}" fill="#2b1d22" stroke="{INK}" stroke-width="{2.4*s:.1f}" stroke-linejoin="round"/>'
        for a, b in ((0.10, 0.34), (0.30, 0.55)):             # two short strand strokes along the arm, a shade lighter
            i0, i1 = int(a*(n - 1)), int(b*(n - 1))
            out += f'<path d="M {cl[i0][0]:.1f} {cl[i0][1] - 0.003*W:.1f} L {cl[i1][0]:.1f} {cl[i1][1] - 0.002*W:.1f}" stroke="#5a4450" stroke-width="{1.8*s:.1f}" stroke-linecap="round" opacity="0.85"/>'
    return out
dark_moustache.face_aware = True

_CHIN = {}
def _chin_y(seed, x, y, W, H, f):
    """the lowest point of the head's outline (its chin) under the face point (x, y), cached per seed"""
    key = (seed, round(W, 1))
    if key not in _CHIN:
        hx, hy = x - f*W*M.FACE_DX, y - 0.08*H
        hp = M.head_shape(hx, hy, W, f, seed)
        _CHIN[key] = max(p[1] for p in hp) - y
    return y + _CHIN[key]

def miner_goatee(x, y, W, H, s, f, face_fn=None):
    """the miner's grey goatee: a combed chin tuft that sits ON the chin: about 70 % of it inside the face, its top a
    clear gap under the lower lip, its rounded point ending just over the chin's ink line (never on the chest or the
    bow tie). It narrows from full cheeks of beard into the point with a little twist toward the facing side; lighter
    grey on the lit side, darker strand lines running down to the tip. Faces with a big open mouth shorten it from
    the top so it never touches the mouth."""
    chin = _chin_y(516, x, y, W, H, f)
    tipy = chin + 0.03*H
    gtop = chin - 0.165*W
    face_svg = face_fn(x, y, W, H, s, f) if face_fn else ""
    if face_fn:
        eb, mt, mb = _eye_bottom_mouth_top(face_svg, x, y, W, H)
        if mb is not None: gtop = max(gtop, mb + 0.035*W)
    hgt = max(0.06*W, tipy - gtop)
    gx = x + f*W*0.005
    sy = hgt/(40.0*s)                                   # the drawing below is 40 s tall
    ctrl = [(-21, -1), (-8, 2), (8, 2), (21, -1), (19, 12), (12, 24), (6, 33), (5, 40), (-2, 38), (-7, 28), (-16, 15)]
    pts = catmull([(gx + f*u*s*1.05, gtop + v*s*sy) for u, v in ctrl], 8)
    if f < 0: pts = pts[::-1]
    out = face_svg + f'<path d="{poly(pts)}" fill="#a29dae"/>'
    cid = f"gt{int(gx)}{int(gtop)}"
    Y = lambda v: gtop + v*s*sy
    det = f'<path d="M {gx - f*15*s:.1f} {Y(2):.1f} Q {gx - f*11*s:.1f} {Y(20):.1f} {gx + f*1*s:.1f} {Y(34):.1f}" stroke="#cdc9d6" stroke-width="{6*s:.1f}" fill="none" stroke-linecap="round" opacity="0.8"/>'
    for a, b, q in ((-9, 2, 0.5), (0, 8, 0.6), (9, 13, 0.55)):
        det += f'<path d="M {gx + f*a*s:.1f} {Y(5):.1f} Q {gx + f*(a*0.6 + 1)*s:.1f} {Y(20):.1f} {gx + f*(b*q + 3)*s*0.92:.1f} {Y(31):.1f}" stroke="#6f6a7b" stroke-width="{2.2*s:.1f}" fill="none" stroke-linecap="round"/>'
    out += f'<clipPath id="{cid}"><path d="{poly(pts)}"/></clipPath><g clip-path="url(#{cid})">{det}</g>'
    return out + ink_ring(pts, 4.2*s, 0.3)
miner_goatee.face_aware = True

def lineup(path, chars):
    """the check sheet (make_oranges.lineup's layout) showing the REAL faces: each figure's face with its accessory
    (moustache, goatee) and its own mouth_drop, as the face sprites draw them"""
    parts = []
    for i, c in enumerate(chars):
        x = 300 + i*420
        R.MOUTH_DROP = c.get("mouth_drop", 0.0)
        fc = R.face(c["faces"][0], *c.get("rest", (0.0, 0.0)), c.get("mouth", "flat"))
        if c.get("acc"): fc = M.with_overlay(fc, c["acc"])
        pose = c.get("show", c["poses"][0] if not c["poses"][0].startswith("seat") else "rest")
        parts.append(MO.body_inner(c, pose, x, 1030, fc, True)[0])
        R.MOUTH_DROP = 0.0
        parts.append(f'<text x="{x}" y="1100" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="34" fill="{INK}">{c["id"]}</text>')
    svg = M.svg_doc("".join(parts), 300*2 + 420*(len(chars)-1), 1150, bg="#f3f0ea")
    import cairosvg; cairosvg.svg2png(bytestring=svg.encode(), write_to=path, output_width=1800)

# ---------------- props in the hands ----------------
DRILL_PH = None   # crank phase 0..5 for the spinning drill frames (drill0..drill5); None = the still drill

def drill_svg(hl, hr, s, f):
    """a hand brace: a round wooden knob at the back hand, a steel crank bent round the front hand, the chuck and a
    long bit pointing forward. Spinning (DRILL_PH set): the crank swings round (its bend rises and falls), the bit's
    twist marks run forward, white motion arcs sweep round the crank and curly shavings fly off the bit's tip."""
    (x0, y0), (x1, y1) = hl, hr
    steel, dk, wood = "#b4bac2", "#6c7279", "#9c6634"
    ph = None if DRILL_PH is None else DRILL_PH * math.pi / 3
    off = 34 * (math.cos(ph) if ph is not None else 1.0)
    back = ph is not None and math.sin(ph) < 0
    tip = (x1 + f*120*s, y1 - 4*s); chuck = (x1 + f*52*s, y1 - 2*s)
    bend = [(x0, y0), (x0 + f*30*s, y0 - 2*s), (x0 + f*40*s, y0 + off*s), (x1 - f*8*s, y1 + off*s), (x1, y1), chuck]
    d = "M " + " L ".join(f"{px:.1f} {py:.1f}" for px, py in bend)
    grip = f'<ellipse cx="{x1 - f*2*s:.1f}" cy="{y1 + off*s:.1f}" rx="{9*s:.1f}" ry="{max(5, 12*abs(math.cos(ph)) if ph is not None else 12)*s:.1f}" fill="{mix(wood, INK, 0.25) if back else wood}" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    out = ""
    if ph is not None:      # motion arcs round the crank, a third of a turn each, sweeping with the phase
        cx, cy, rx, ry = (x0 + x1) / 2 + f*16*s, (y0 + y1) / 2 + 4*s, 46*s, 40*s
        for k in range(2):
            a0 = ph + k * math.pi
            pts = [(cx + rx*math.sin(a0 + u*0.18), cy + ry*math.cos(a0 + u*0.18)) for u in range(9)]
            dd = "M " + " L ".join(f"{a:.1f} {b:.1f}" for a, b in pts)
            out += f'<path d="{dd}" stroke="{INK}" stroke-width="{8*s:.1f}" fill="none" stroke-linecap="round" opacity="0.55"/>'
            out += f'<path d="{dd}" stroke="#ffffff" stroke-width="{4.5*s:.1f}" fill="none" stroke-linecap="round"/>'
    if back: out += grip
    out += f'<path d="{d}" stroke="{INK}" stroke-width="{13*s:.1f}" fill="none" stroke-linejoin="round"/>'
    out += f'<path d="{d}" stroke="{steel}" stroke-width="{7*s:.1f}" fill="none" stroke-linejoin="round"/>'
    out += f'<path d="M {chuck[0]:.1f} {chuck[1]:.1f} L {tip[0]:.1f} {tip[1]:.1f}" stroke="{INK}" stroke-width="{8*s:.1f}" fill="none" stroke-linecap="round"/>'
    out += f'<path d="M {chuck[0]:.1f} {chuck[1]:.1f} L {tip[0]:.1f} {tip[1]:.1f}" stroke="{dk}" stroke-width="{4*s:.1f}" fill="none" stroke-linecap="round"/>'
    if ph is not None:      # the bit's twist marks running toward the tip
        for k in range(5):
            u = (k + (DRILL_PH % 3) / 3) / 5; bx = chuck[0] + (tip[0] - chuck[0]) * (0.12 + 0.8*u); by = chuck[1] + (tip[1] - chuck[1]) * (0.12 + 0.8*u)
            out += f'<path d="M {bx - f*3*s:.1f} {by - 3.5*s:.1f} L {bx + f*3*s:.1f} {by + 3.5*s:.1f}" stroke="#e6eaef" stroke-width="{1.8*s:.1f}"/>'
        for k in range(3):  # curly shavings thrown up and back off the tip
            u = ((DRILL_PH + 2*k) % 6) / 6; sx = tip[0] - f*(8 + 60*u)*s; sy = tip[1] - (10 + 70*u - 50*u*u)*s; r = (5 + 2*k)*s
            out += f'<path d="M {sx - r:.1f} {sy:.1f} A {r:.1f} {r:.1f} 0 1 1 {sx:.1f} {sy + r:.1f} A {r*0.6:.1f} {r*0.6:.1f} 0 1 0 {sx + r*0.2:.1f} {sy - r*0.3:.1f}" stroke="{INK}" stroke-width="{4*s:.1f}" fill="none" stroke-linecap="round"/>'
            out += f'<path d="M {sx - r:.1f} {sy:.1f} A {r:.1f} {r:.1f} 0 1 1 {sx:.1f} {sy + r:.1f} A {r*0.6:.1f} {r*0.6:.1f} 0 1 0 {sx + r*0.2:.1f} {sy - r*0.3:.1f}" stroke="#d9dde2" stroke-width="{2*s:.1f}" fill="none" stroke-linecap="round"/>'
        for k in range(6):  # hot sparks spraying off where the bit bites the iron (each phase a new spray)
            a = math.radians(-150 + 50*k + 23*DRILL_PH) if f > 0 else math.radians(-30 - 50*k - 23*DRILL_PH)
            L0, L1 = (10 + 6*((k + DRILL_PH) % 3))*s, (34 + 14*((k*2 + DRILL_PH) % 3))*s
            p0 = (tip[0] + math.cos(a)*L0, tip[1] + math.sin(a)*L0); p1 = (tip[0] + math.cos(a)*L1, tip[1] + math.sin(a)*L1)
            out += f'<path d="M {p0[0]:.1f} {p0[1]:.1f} L {p1[0]:.1f} {p1[1]:.1f}" stroke="#ff9a1f" stroke-width="{4.5*s:.1f}" stroke-linecap="round"/>'
            out += f'<path d="M {p0[0]:.1f} {p0[1]:.1f} L {p1[0]:.1f} {p1[1]:.1f}" stroke="#fff1a8" stroke-width="{1.8*s:.1f}" stroke-linecap="round"/>'
        g = (11 + 4*(DRILL_PH % 2))*s   # a four-point glint on the bit's tip
        out += f'<path d="M {tip[0]:.1f} {tip[1]-g:.1f} Q {tip[0]:.1f} {tip[1]:.1f} {tip[0]+g:.1f} {tip[1]:.1f} Q {tip[0]:.1f} {tip[1]:.1f} {tip[0]:.1f} {tip[1]+g:.1f} Q {tip[0]:.1f} {tip[1]:.1f} {tip[0]-g:.1f} {tip[1]:.1f} Q {tip[0]:.1f} {tip[1]:.1f} {tip[0]:.1f} {tip[1]-g:.1f} Z" fill="#fffbe0" stroke="#ffb02e" stroke-width="{1.5*s:.1f}"/>'
    out += f'<rect x="{min(chuck[0], chuck[0] - f*26*s) :.1f}" y="{chuck[1]-9*s:.1f}" width="{26*s:.1f}" height="{18*s:.1f}" rx="{4*s:.1f}" fill="{steel}" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    out += f'<ellipse cx="{x0 - f*10*s:.1f}" cy="{y0:.1f}" rx="{13*s:.1f}" ry="{20*s:.1f}" fill="{wood}" stroke="{INK}" stroke-width="{3.5*s:.1f}"/>'
    if not back: out += grip
    return out

def plug_svg(x, y, s, f):
    """the little fusible plug: a brass hex head, a threaded body and the dull grey lead core showing at the end"""
    out = f'<g transform="rotate({-12*f} {x:.1f} {y:.1f})">'
    out += f'<rect x="{x-15*s:.1f}" y="{y-34*s:.1f}" width="{30*s:.1f}" height="{30*s:.1f}" rx="{3*s:.1f}" fill="#d0a24a" stroke="{INK}" stroke-width="{3.2*s:.1f}"/>'
    out += f'<path d="M {x-15*s:.1f} {y-24*s:.1f} L {x+15*s:.1f} {y-24*s:.1f}" stroke="#a87a2c" stroke-width="{2*s:.1f}"/>'
    out += f'<rect x="{x-10*s:.1f}" y="{y-58*s:.1f}" width="{20*s:.1f}" height="{25*s:.1f}" fill="#c69a46" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    for k in range(4): out += f'<path d="M {x-10*s:.1f} {y-(54-k*6)*s:.1f} L {x+10*s:.1f} {y-(52-k*6)*s:.1f}" stroke="#8a6524" stroke-width="{1.6*s:.1f}"/>'
    out += f'<ellipse cx="{x:.1f}" cy="{y-58*s:.1f}" rx="{8*s:.1f}" ry="{3.5*s:.1f}" fill="#8d929c" stroke="{INK}" stroke-width="{2*s:.1f}"/>'
    return out + "</g>"

SHOVEL_PH = None  # 0..5: scoop, lift, swing, throw, return, down (shovel0..shovel5); None = the still loaded shovel
def shovel_svg(hl, hr, s, f):
    """a coal shovel: the ash handle from the back hand down through the front hand to a steel blade heaped with three
    lumps of coal"""
    (x0, y0), (x1, y1) = hl, hr
    dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy); ux, uy = dx / L, dy / L
    grip = (x0 - ux*30*s, y0 - uy*30*s); neck = (x1 + ux*40*s, y1 + uy*40*s)
    out = f'<path d="M {grip[0]:.1f} {grip[1]:.1f} L {neck[0]:.1f} {neck[1]:.1f}" stroke="{INK}" stroke-width="{12*s:.1f}" stroke-linecap="round"/>'
    out += f'<path d="M {grip[0]:.1f} {grip[1]:.1f} L {neck[0]:.1f} {neck[1]:.1f}" stroke="#b07a46" stroke-width="{6.5*s:.1f}" stroke-linecap="round"/>'
    px, py = -uy, ux
    bw, bl = 40*s, 62*s
    a = (neck[0] + px*bw*0.6, neck[1] + py*bw*0.6); b = (neck[0] - px*bw*0.6, neck[1] - py*bw*0.6)
    c_ = (b[0] + ux*bl - px*bw*0.25, b[1] + uy*bl - py*bw*0.25); d_ = (a[0] + ux*bl + px*bw*0.25, a[1] + uy*bl + py*bw*0.25)
    out += f'<path d="{poly([a, b, c_, d_, a])}" fill="#8d939c" stroke="{INK}" stroke-width="{4*s:.1f}" stroke-linejoin="round"/>'
    mx, my = (a[0] + b[0] + c_[0] + d_[0]) / 4, (a[1] + b[1] + c_[1] + d_[1]) / 4
    lumps = [(-14, -10, 15), (8, -16, 13), (2, 2, 12)]
    if SHOVEL_PH in (3, 4):   # thrown: the lumps fly on off the blade's end, a little dust behind them
        go = 1.0 if SHOVEL_PH == 3 else 2.2
        tx, ty = (c_[0] + d_[0]) / 2, (c_[1] + d_[1]) / 2
        mx, my = tx + ux*34*s*go, ty + uy*34*s*go + 4*s*go      # the coal goes on INTO the fire door, not up in the air
        lumps = [(-22*go, -6*go, 12), (14*go, -20*go, 11), (4*go, 14*go, 10), (30*go, 4*go, 8)]
        for k in range(3):
            dx_, dy_ = mx - (ux*(30 + 22*k))*s, my - (uy*(30 + 22*k))*s + 18*s
            out += f'<ellipse cx="{dx_:.1f}" cy="{dy_:.1f}" rx="{(10 - 2*k)*s:.1f}" ry="{(7 - k)*s:.1f}" fill="#5a5262" opacity="{0.45 - 0.12*k:.2f}"/>'
        if SHOVEL_PH == 4:   # the fire flares up as the coal lands in it
            for k, (fx, fy, fr) in enumerate([(0, -6, 30), (-16, 8, 20), (16, 10, 18)]):
                cx, cy = mx + fx*s, my + fy*s
                out += f'<path d="M {cx-fr*s:.1f} {cy+fr*0.5*s:.1f} Q {cx-fr*0.7*s:.1f} {cy-fr*0.6*s:.1f} {cx:.1f} {cy-fr*1.5*s:.1f} Q {cx+fr*0.7*s:.1f} {cy-fr*0.6*s:.1f} {cx+fr*s:.1f} {cy+fr*0.5*s:.1f} Z" fill="#ff8a1c" stroke="{INK}" stroke-width="{2.5*s:.1f}" opacity="0.95"/>'
                out += f'<path d="M {cx-fr*0.5*s:.1f} {cy+fr*0.4*s:.1f} Q {cx:.1f} {cy-fr*0.7*s:.1f} {cx+fr*0.5*s:.1f} {cy+fr*0.4*s:.1f} Z" fill="#ffe27a"/>'
            lumps = []
    elif SHOVEL_PH == 5: lumps = []
    for k, (ox, oy, r) in enumerate(lumps):
        pts = [(mx + ox*s + r*s*math.cos(t)*(1 + 0.18*math.sin(3*t + k)), my + oy*s + r*s*0.8*math.sin(t)) for t in [i/7*6.283 for i in range(7)]]
        out += f'<path d="{poly(pts + pts[:1])}" fill="#26222a" stroke="{INK}" stroke-width="{2.5*s:.1f}"/>'
        out += f'<path d="M {mx+(ox-r*0.4)*s:.1f} {my+(oy-r*0.3)*s:.1f} L {mx+(ox+r*0.1)*s:.1f} {my+(oy-r*0.5)*s:.1f}" stroke="#6a6474" stroke-width="{2*s:.1f}"/>'
    return out

SIGN_PH = None    # 0..5: the signature being written with a quill (sign0..sign5); 6: signed and held out (contract_s)

def contract_svg(x, y, s, f):
    """the contract: a cream sheet with handwriting lines, a big title line and one red wax seal with a ribbon"""
    out = f'<g transform="rotate({8*f} {x:.1f} {y:.1f})">'
    out += f'<rect x="{x-44*s:.1f}" y="{y-70*s:.1f}" width="{88*s:.1f}" height="{116*s:.1f}" rx="{3*s:.1f}" fill="#f3e8cc" stroke="{INK}" stroke-width="{4*s:.1f}"/>'
    out += f'<path d="M {x-30*s:.1f} {y-54*s:.1f} L {x+30*s:.1f} {y-54*s:.1f}" stroke="#5a4232" stroke-width="{5*s:.1f}" stroke-linecap="round"/>'
    for k in range(5):
        yy = y + (-36 + k*13)*s; x1 = x + (30 if k % 2 else 18)*s
        out += f'<path d="M {x-32*s:.1f} {yy:.1f} Q {x-6*s:.1f} {yy-3*s:.1f} {x1:.1f} {yy:.1f}" stroke="#8a7560" stroke-width="{2.2*s:.1f}" fill="none" stroke-linecap="round"/>'
    out += f'<path d="M {x+14*s:.1f} {y+30*s:.1f} L {x+8*s:.1f} {y+56*s:.1f} M {x+22*s:.1f} {y+30*s:.1f} L {x+28*s:.1f} {y+56*s:.1f}" stroke="#b8322a" stroke-width="{5*s:.1f}"/>'
    out += f'<circle cx="{x+18*s:.1f}" cy="{y+26*s:.1f}" r="{12*s:.1f}" fill="#c0392b" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    if SIGN_PH is not None:   # the signature: a looping scrawl across the foot of the sheet, written left to right
        n = 40; u_end = min(1.0, (SIGN_PH + 1) / 6)
        pts = [(x - 36*s + 46*s*(i/n) + 5*s*math.sin(i*1.1), y + 16*s - 7*s*math.sin(i*0.9) - 4*s*math.cos(i*2.3)) for i in range(int(n*u_end) + 1)]
        if len(pts) > 1:
            out += f'<path d="M ' + " L ".join(f"{a:.1f} {b:.1f}" for a, b in pts) + f'" stroke="#1d3d8f" stroke-width="{3*s:.1f}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        if SIGN_PH >= 5: out += f'<path d="M {x-36*s:.1f} {y+26*s:.1f} L {x+8*s:.1f} {y+24*s:.1f}" stroke="#1d3d8f" stroke-width="{2.6*s:.1f}" stroke-linecap="round"/>'
    return out + "</g>"

def paper_svg(hl, hr, s, f):
    """the River Gazette held open in both hands below the chin, a full front page: a double-ruled masthead with stars,
    the date line, the TEAKETTLE headline and a subhead, a drawing of a little paddle steamer swallowed by her own steam
    with a caption, three columns of type, a second story and a price box"""
    cx = (hl[0] + hr[0]) / 2; top = min(hl[1], hr[1]) - 44*s; W, H = 200*s, 250*s; x0 = cx - W/2; x1 = x0 + W
    ink, grey, lt = "#2a1e22", "#8c7d6c", "#a8998a"
    T = lambda x, y, txt, sz, w="normal", st="normal", a="middle", c=ink: f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{a}" font-family="DejaVu Serif" font-weight="{w}" font-style="{st}" font-size="{sz*s:.1f}" fill="{c}">{txt}</text>'
    L = lambda xa, ya, xb, yb, w=1.2, c=ink: f'<path d="M {xa:.1f} {ya:.1f} L {xb:.1f} {yb:.1f}" stroke="{c}" stroke-width="{w*s:.1f}"/>'
    o = f'<g transform="rotate({-4*f} {cx:.1f} {top + H/2:.1f})">'
    o += f'<rect x="{x0:.1f}" y="{top:.1f}" width="{W:.1f}" height="{H:.1f}" rx="{3*s:.1f}" fill="#efe6cf" stroke="{INK}" stroke-width="{4*s:.1f}"/>'
    o += f'<path d="M {cx:.1f} {top + 4*s:.1f} V {top + H - 4*s:.1f}" stroke="#d9ccb0" stroke-width="{2*s:.1f}"/>'          # the fold
    o += T(cx, top + 24*s, "The River Gazette", 15.5, "bold")
    o += L(x0 + 8*s, top + 31*s, x1 - 8*s, top + 31*s, 2.2) + L(x0 + 8*s, top + 34*s, x1 - 8*s, top + 34*s, 0.9)
    o += T(x0 + 10*s, top + 42*s, "VOL. XII", 6.5, a="start") + T(cx, top + 42*s, "TUESDAY MORNING", 6.5) + T(x1 - 10*s, top + 42*s, "FIVE CENTS", 6.5, a="end")
    o += L(x0 + 8*s, top + 46*s, x1 - 8*s, top + 46*s, 0.9)
    o += T(cx, top + 68*s, "THE TEAKETTLE!", 17, "bold")
    o += T(cx, top + 82*s, "Little boat stops dead in the big race", 7.5, st="italic")
    bx, by, bw, bh = x0 + 12*s, top + 88*s, 118*s, 74*s
    o += f'<rect x="{bx:.1f}" y="{by:.1f}" width="{bw:.1f}" height="{bh:.1f}" fill="#f6efdc" stroke="{ink}" stroke-width="{1.6*s:.1f}"/>'
    hy = by + bh - 18*s; P = lambda pts: "M " + " L ".join(f"{bx + a*s:.1f} {hy + b*s:.1f}" for a, b in pts)
    o += f'<path d="{P([(10, 0), (96, 0), (88, 9), (18, 9)])} Z" fill="#e9dfc6" stroke="{ink}" stroke-width="{1.5*s:.1f}"/>'           # hull
    o += f'<path d="{P([(24, 0), (24, -12), (70, -12), (70, 0)])}" fill="#f6efdc" stroke="{ink}" stroke-width="{1.4*s:.1f}"/>'          # cabin
    for k in range(4): o += f'<rect x="{bx + (28 + k*10)*s:.1f}" y="{hy - 9*s:.1f}" width="{5*s:.1f}" height="{5*s:.1f}" fill="none" stroke="{ink}" stroke-width="{1*s:.1f}"/>'
    o += f'<path d="{P([(30, -12), (30, -20), (64, -20), (64, -12)])}" fill="#f6efdc" stroke="{ink}" stroke-width="{1.3*s:.1f}"/>'       # pilot house
    o += f'<circle cx="{bx + 82*s:.1f}" cy="{hy - 2*s:.1f}" r="{11*s:.1f}" fill="#f6efdc" stroke="{ink}" stroke-width="{1.4*s:.1f}"/>'  # paddle wheel
    for k in range(4):
        a = k * math.pi / 4; o += f'<path d="M {bx + 82*s - 11*s*math.cos(a):.1f} {hy - 2*s - 11*s*math.sin(a):.1f} L {bx + 82*s + 11*s*math.cos(a):.1f} {hy - 2*s + 11*s*math.sin(a):.1f}" stroke="{ink}" stroke-width="{0.9*s:.1f}"/>'
    o += L(bx + 40*s, hy - 20*s, bx + 40*s, hy - 36*s, 2.4) + L(bx + 52*s, hy - 20*s, bx + 52*s, hy - 36*s, 2.4)                     # stacks
    cl = [(14, -30), (22, -44), (38, -46), (48, -58), (66, -54), (78, -60), (94, -48), (106, -40), (100, -26), (86, -22), (60, -30), (34, -24)]
    o += f'<path d="M ' + " Q ".join(f"{bx + a*s:.1f} {hy + b*s:.1f} {bx + (a + c)/2*s:.1f} {hy + (b + d)/2*s - 6*s:.1f}" for (a, b), (c, d) in zip(cl, cl[1:] + cl[:1])) + f' Z" fill="#fbf7ee" stroke="{ink}" stroke-width="{1.4*s:.1f}"/>'
    o += f'<path d="M {bx + 4*s:.1f} {hy + 12*s:.1f} q {6*s:.1f} {-3*s:.1f} {12*s:.1f} 0 t {12*s:.1f} 0 t {12*s:.1f} 0 t {12*s:.1f} 0 t {12*s:.1f} 0 t {12*s:.1f} 0 t {12*s:.1f} 0 t {12*s:.1f} 0 t {12*s:.1f} 0" fill="none" stroke="{ink}" stroke-width="{1.1*s:.1f}"/>'
    o += T(bx + bw/2, by + bh + 8*s, "The Wren, mid-race, in her own steam", 5.6, st="italic")
    cx2 = bx + bw + 8*s                                                                                                              # side column
    o += T(cx2, by + 7*s, "RACE DAY", 7, "bold", a="start") + L(cx2, by + 10*s, x1 - 10*s, by + 10*s, 0.8)
    for r in range(12): o += L(cx2, by + (16 + r*5.6)*s, x1 - 10*s - (8*s if r % 4 == 3 else 0), by + (16 + r*5.6)*s, 2.2, grey)
    ty = by + bh + 16*s
    for c in range(3):
        xa = x0 + 12*s + c*(W - 24*s)/3; xb = xa + (W - 24*s)/3 - 6*s
        for r in range(7):
            o += L(xa, ty + r*5.4*s, xb - (10*s if (r + c) % 5 == 4 else 0), ty + r*5.4*s, 2.0, grey if r else lt)
    o += f'<rect x="{x1 - 30*s:.1f}" y="{top + H - 16*s:.1f}" width="{20*s:.1f}" height="{10*s:.1f}" fill="none" stroke="{ink}" stroke-width="{1*s:.1f}"/>' + T(x1 - 20*s, top + H - 8.5*s, "5&#162;", 6.5, "bold")
    return o + "</g>"

def quill_svg(x, y, s, f, tip):
    """a quill in the writing hand: the nib on the paper at tip, the white feather sweeping up and out"""
    (tx, ty) = tip; ex, ey = x + 46*s, y - 22*s
    d = f"M {tx:.1f} {ty:.1f} L {ex:.1f} {ey:.1f}"
    out = f'<path d="{d}" stroke="{INK}" stroke-width="{6*s:.1f}" stroke-linecap="round"/><path d="{d}" stroke="#e9e2d2" stroke-width="{2.5*s:.1f}" stroke-linecap="round"/>'
    mx, my = (tx + ex) / 2 + 6*s, (ty + ey) / 2 - 8*s
    out += f'<path d="M {mx:.1f} {my:.1f} Q {ex + 22*s:.1f} {ey + 6*s:.1f} {ex + 6*s:.1f} {ey - 18*s:.1f} Q {ex - 12*s:.1f} {ey + 12*s:.1f} {mx:.1f} {my:.1f} Z" fill="#f7f3ea" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    return out

_ORIG = MO.body_inner
# props rendered in Blender (sb_items.py) and pasted into the hand by sb_cards.composite instead of drawn here; the
# hand positions (base px) go into the manifest so the compositor knows where the fist is
REAL = set(os.environ.get("REAL_PROPS", "plug").split(","))
HANDS = {}
def body_inner(c, pose, cx=MO.CX, oy=MO.FOOT, face=None, hat=False):
    body, g = _ORIG(c, pose, cx, oy, face, hat)
    body = SD.dress(c, pose, cx, oy, body)          # cuffs / rolled sleeves, trouser stripes, the rag
    seat = pose.startswith("seat_"); arm = pose[5:] if seat else pose
    if arm == "paper":
        cc = dict(c); cc["leg_len"] = MO.same_height(c, seat); hs = MO.hands(cc, arm, cx, oy); s_ = cc["scale"]
        hl, hr = hs[0][2], hs[1][2]; ball = lambda p: f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="{M.HAND_R*s_:.1f}" fill="{INK}"/>'
        return body + paper_svg(hl, hr, s_, cc.get("face_dir", 1)) + ball(hl) + ball(hr), g
    if arm not in ("drill", "plug", "shovel", "contract", "contract_s") and not arm.startswith(("drill", "shovel", "sign")): return body, g
    global DRILL_PH, SHOVEL_PH, SIGN_PH
    SIGN_PH = int(arm[4:]) if arm.startswith("sign") else 6 if arm == "contract_s" else None
    SHOVEL_PH = int(arm[6:]) if arm.startswith("shovel") and arm != "shovel" else None
    DRILL_PH = int(arm[5:]) if arm.startswith("drill") and arm != "drill" else None
    cc = dict(c); cc["leg_len"] = MO.same_height(c, seat)
    hs = MO.hands(cc, arm, cx, oy); s = cc["scale"]; f = cc.get("face_dir", 1)
    hl, hr = hs[0][2], hs[1][2]
    HANDS.setdefault(c["id"], {})[pose] = dict(hand_l=[round(hl[0], 1), round(hl[1], 1)], hand_r=[round(hr[0], 1), round(hr[1], 1)])
    ball = lambda p: f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="{M.HAND_R*s:.1f}" fill="{INK}"/>'
    if arm.startswith("drill"): extra = drill_svg(hl, hr, s, f) + ball(hl) + ball(hr)
    elif arm == "plug": extra = ("" if "plug" in REAL else plug_svg(hr[0], hr[1] - 6*s, s, f)) + ball(hr)
    elif arm.startswith("shovel"): extra = shovel_svg(hl, hr, s, f) + ball(hl) + ball(hr)
    else:
        extra = contract_svg(hl[0] - 30*s, hl[1] - 6*s, s, f) + ball(hl)
        if arm.startswith("sign"):
            tip = (hl[0] - 30*s - 36*s + 46*s*min(1.0, (SIGN_PH + 1) / 6), hl[1] - 6*s + 14*s)
            extra += quill_svg(hr[0], hr[1], s, f, tip) + ball(hr)
    return body + extra, g
MO.body_inner = body_inner

# ---------------- the cast ----------------
FACES = MO.ALL_FACES
BASIC = ["rest", "point", "cross", "hips", "both_up", "shrug", "present", "wave"]
CAST = [
    dict(id="eng", rest=(0.0, 0.0), mouth="flat", look="determined", seed=511, face_dir=1, torso="#5b8fd0", pants="#2f3d5c", build="slim", scale=S,
         hat=SD.eng_hair("#7a4a2c"), torso_extra=SD.overalls("#5b8fd0", "#34507e", 1), eyes=MO.eyes_round, sleeves=("wrist", "#5b8fd0", None),
         show="plug", poses=BASIC + ["drill", "plug", "pointup"] + [f"drill{k}" for k in range(6)] + MO.WALK, faces=FACES, talk=False),
    dict(id="owner", rest=(0.25, 0.0), mouth="flat", look="stern", acc=dark_moustache, mouth_drop=0.30, seed=512, face_dir=-1, torso="#7a2f45", pants="#3a2732", build="chubby", scale=S,
         hat=SD.owner_hair("#3a2730"), torso_extra=SD.owner_suit("#7a2f45", -1), eyes=MO.eyes_stern, sleeves=("wrist", "#7a2f45", "#f4efe4"),
         show="point_l", poses=BASIC + ["point_l", "fist_l"] + MO.WALK, faces=FACES + ["rage"], talk=True),
    # the owner gone purple with rage (Rick's boss on "You're wrecking my railroad": the whole head violet, brows down,
    # the mouth flapping, white steam puffs popping off his head (the puffs are added by sb_plan.py))
    dict(id="ownerp", rest=(0.25, 0.0), mouth="flat", look="rage", acc=dark_moustache, mouth_drop=0.30, seed=512, face_dir=-1, torso="#7a2f45", pants="#3a2732", build="chubby", scale=S,
         skin="#8f47c6", hat=SD.owner_hair("#3a2730", skin="#8f47c6"), torso_extra=SD.owner_suit("#7a2f45", -1), eyes=MO.eyes_stern, sleeves=("wrist", "#7a2f45", "#f4efe4"),
         show="fist_l", poses=["rest", "point_l", "fist_l", "hips"], faces=["rage", "angry", "stern", "neutral"], talk=True),
    dict(id="rival", rest=(0.2, 0.0), mouth="smirk", look="smug", seed=513, face_dir=-1, torso="#eceae4", pants="#1d2a5c", build="regular", scale=S,
         hat=SD.rival_hair("#2a2430"), torso_extra=SD.captain_jacket("#eceae4", -1), eyes=MO.eyes_plain,
         sleeves=("wrist", "#f1efe9", "#ffffff", SD.GOLD, 2), boards=True,
         show="cross", poses=BASIC + ["point_l"] + MO.WALK, faces=FACES, talk=False),
    dict(id="stoker1", rest=(0.0, 0.0), mouth="flat", look="content", seed=514, face_dir=1, torso="#d8cfbd", pants="#3b3038", build="stocky", scale=S,
         hat=SD.stoker_spiky("#c4622d"), torso_extra=SD.stoker_shirt("#d8cfbd", 1, "#5a3a26", "#3b3038", seed=0, style="henley"), eyes=MO.eyes_plain,
         sleeves=("rolled", "#d8cfbd"),
         show="shovel", poses=BASIC + ["shovel"] + [f"shovel{k}" for k in range(6)], faces=FACES, talk=False),
    dict(id="stoker2", rest=(0.0, 0.0), mouth="flat", look="blissful", seed=515, face_dir=1, torso="#8c6f58", pants="#2e2a33", build="regular", scale=S,
         hat=SD.stoker_bowl("#3e2c24"), torso_extra=SD.stoker_shirt("#8c6f58", 1, "#2a3b5c", "#2e2a33", belt="#2c211c", seed=1, style="collar", rag=True), eyes=MO.eyes_plain,
         sleeves=("rolled", "#8c6f58"),
         show="shovel", poses=BASIC + ["shovel"] + [f"shovel{k}" for k in range(6)], faces=FACES, talk=False),
    dict(id="miner", rest=(0.0, 0.0), mouth="flat", look="smile", acc=miner_goatee, seed=516, face_dir=-1, torso="#6a3fa0", pants="#2f2540", build="chubby", scale=S,
         hat=SD.miner_hair(), torso_extra=SD.miner_coat("#6a3fa0", -1), eyes=MO.eyes_plain, sleeves=("wrist", "#4a2b7a", "#f4efe4"),
         show="contract", poses=BASIC + ["contract", "point_l", "contract_s"] + [f"sign{k}" for k in range(6)], faces=FACES, talk=False),
]
# ---------------- extras: passengers, deckhands and townsmen (more people about, like Rick's busy scenes) ----------------
XF = ["neutral", "smile", "oh", "content", "big_laugh", "wow"]
XP = ["rest", "wave", "cross", "hips", "point", "paper"] + MO.WALK
CAST += [
    dict(id="x1", rest=(0.0, 0.0), mouth="flat", look="content", seed=521, face_dir=1, torso="#2f4f7a", pants="#2a2f3f", build="regular", scale=S,
         hat=SD.rival_hair("#7a4a2c"), torso_extra=SD.owner_suit("#2f4f7a", 1, waist="#22344f", pants="#2a2f3f", tie="#c8392b"), eyes=MO.eyes_plain,
         sleeves=("wrist", "#2f4f7a", "#f4efe4"), show="wave", poses=XP, faces=XF, talk=False),
    dict(id="x2", rest=(0.0, 0.0), mouth="flat", look="smile", seed=522, face_dir=1, torso="#3f8f6a", pants="#33303a", build="slim", scale=S,
         hat=SD.stoker_spiky("#2a2430"), torso_extra=SD.stoker_shirt("#3f8f6a", 1, "#5a3a26", "#33303a", seed=2, style="henley"), eyes=MO.eyes_round,
         sleeves=("rolled", "#3f8f6a"), show="wave", poses=XP, faces=XF, talk=False),
    dict(id="x3", rest=(0.0, 0.0), mouth="flat", look="content", seed=523, face_dir=-1, torso="#4f6b3a", pants="#2f3328", build="chubby", scale=S,
         hat=SD.eng_hair("#c4622d"), torso_extra=SD.owner_suit("#4f6b3a", -1, waist="#3a4f2a", pants="#2f3328", tie="#e2b13c"), eyes=MO.eyes_plain,
         sleeves=("wrist", "#4f6b3a", "#f4efe4"), show="hips", poses=XP, faces=XF, talk=False),
    dict(id="x4", rest=(0.0, 0.0), mouth="flat", look="smile", seed=524, face_dir=-1, torso="#d9b44a", pants="#3e5f8a", build="stocky", scale=S,
         hat=SD.stoker_bowl("#d9b860"), torso_extra=SD.overalls("#d9b44a", "#3e5f8a", -1), eyes=MO.eyes_round,
         sleeves=("wrist", "#d9b44a", None), show="cross", poses=XP, faces=XF, talk=False),
    dict(id="x5", rest=(0.0, 0.0), mouth="flat", look="content", seed=525, face_dir=1, torso="#b0503a", pants="#2e2a33", build="regular", scale=S,
         hat=SD.owner_hair("#6a6a72"), torso_extra=SD.stoker_shirt("#b0503a", 1, "#2a3b5c", "#2e2a33", belt="#2c211c", seed=3, style="collar"), eyes=MO.eyes_plain,
         sleeves=("rolled", "#b0503a"), show="point", poses=XP, faces=XF, talk=False),
]
# Rick's railroad legs: thin sticks close at the hip, a soft forward knee, and a short flat foot on the ground
# (the user: flat and short, about an eighth of a head width, a small round heel)
for _c in CAST: _c.update(MO.LEGS); _c.update(rick_feet=True, foot_len=0.13, toe_down=0, heel_r=0.45, hip=0.11, ankle=0.17, knee_bow=7, leg_w=11.0)

if __name__ == "__main__":
    os.makedirs(MO.OUT, exist_ok=True)
    only = sys.argv[1:]
    man = json.load(open(MO.MANIFEST)) if os.path.exists(MO.MANIFEST) and only else {}
    if "lineup" in only:
        lineup(f"{HERE}/lineup.png", CAST); print("lineup"); sys.exit()
    for c in CAST:
        if only and not any(c["id"].startswith(p) for p in only): continue
        R.MOUTH_DROP = c.get("mouth_drop", 0.0)
        MO.build(c, 1.5, man); print("built", c["id"], flush=True)
        for pose, hd in HANDS.get(c["id"], {}).items():
            if pose in man[c["id"]]["bodies"]: man[c["id"]]["bodies"][pose].update(hd)
        R.MOUTH_DROP = 0.0
    json.dump(dict(sorted(man.items())), open(MO.MANIFEST, "w"), indent=1)
    lineup(f"{HERE}/lineup.png", CAST)
    print("done")
