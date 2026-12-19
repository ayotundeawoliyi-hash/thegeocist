"""Their cop's faces (Rick's Clips, "The Burglar Who Only Moved Furniture"), drawn with HIS features: the face states
our cop acts with (the cop_faces demo, and any shot that uses him). The neutral face is cop_study.cop_face redrawn with
the measured lid arch and gaze; every other state changes only what he changes on screen.

Measured on oar.jpg (his head 625 px wide) and his storyboard frames t16-t21, in head widths W (wf/expr/catalogue.json):
- eyes 0.272 W apart; dark ovals 0.094 W wide, 0.096 W visible under the lid, the oval 0.046 lid lengths toward his look;
  lid lines 0.19 W long, 0.027 W thick, the middle 0.008 W above the ends
- brows 0.18 W long, 0.042 W thick in the middle, tapering to 0.69 at the ends; inner ends up 7.4 / 7.7 deg; their middle
  0.167 W (near) and 0.216 W (far, facing side) over the lid top
- mouth: a flat dark pill 0.29 x 0.054 W, 0.187 W under the eye centre. Talking (t19) it opens to a solid dark lens
  0.22 x 0.085 W that grows downward; t21 it is back to 0.26 x 0.052. Never teeth.
- t20: eyes closed (one line where the eye was, brows level); t21: one brow raised, the other low; t16-t17: the whole
  figure leans 20-25 deg.
- "oh" is his startle face (P090), from the face crops: his touching oval ring eyes (crops 02/06), the brows jumped up,
  and crop 06's big open mouth measured against the rings.
Features are a soft plum (cop_study.FEATURE), not the outline ink. Under his cap the brows are fitted below the brim
(make_oranges.brow_room measures it), so a raised brow never disappears under the cap.

Use: FACES[name](x, y, W, H, s, f) like any face function (x, y = the face point). Names: the states below,
talk_<state>_<0|1|2> for the talk mouths with that state's eyes and brows (0 = the closed pill), blink_half, blink.
Run:  python3 cop_faces.py OUT.png   -> a sheet of every state on his head under his cap
"""
import sys, math
import make_characters as M, ricks_eyes as R, make_oranges as O, cop_study as CS

FEATURE = CS.FEATURE
ES = 0.272                               # eye spacing
OVAL = (0.047, 0.065)                    # oval rx, ry (0.094 x 0.130 W)
LID = dict(L=0.19, T=0.027, arc=0.008)
DEPTH = 0.096                            # visible oval under the lid at rest
GAZE = 0.046/R.GAZE_K                    # 0.046 lid lengths toward his look (R.GAZE_K lid lengths per unit)
BROW_L, BROW_T, BROW_ARC = 0.18, 0.042, 0.009
MOUTH_DY = 0.014                         # cop_study puts his mouth 0.014 W under the cast's mouth line
SHUT = dict(L=0.20, T=0.036, sag=0.005)  # t20: the closed line is about as long as the lid
# the startle's ring eyes, drawn like his shocked eyes (ricks_eyes.ring_pair / RINGS, ellipse fits on crops 02/04/06/16):
# two horizontal oval rings that overlap a little and merge their walls into one band, no fill inside (the skin shows
# through), height 0.92 of the width (02 0.98, 06 0.90); outer widths in eye spacings: his 3/4 crops are 1.12-1.15 near /
# 0.99-1.01 far (mean 1.05-1.08); his cop is nearly frontal, so near 1.09 / far 1.01; the wall 0.034 W at the sides,
# 0.032 W top and bottom; one solid pupil 0.27 of the ring width, a little toward his look
RING = dict(near=1.09, far=1.01, ratio=0.92, pk=0.27, px=0.20, py=0.05, side=0.0343, top=0.0318)
# the startle mouth = crop 06's open mouth against his rings: 0.866 x 0.433 ring spacings (0.236 x 0.118 W at ES 0.272),
# its middle 0.868 spacings under the rings; an egg-shaped lens, the ends 0.42 of its height under the top (flat top,
# round bottom); solid dark like every mouth
GAPE = dict(w=0.236, h=0.118, below=0.236, ends=0.42)
CHIN_UP = 0.065                          # the chef's chin-up: the face slides up 0.06-0.07 W

def B(h, tilt, T=BROW_T, arch=BROW_ARC): return (h, tilt, T, arch)
NEUTRAL_BROWS = (B(0.167, 7.4), B(0.216, 7.7))
# brows: (near, far); h = the middle of the brow over the RESTING lid's top, so brows stay put when the eyes change
STATES = {
    "neutral":    dict(eyes=("lid", DEPTH, GAZE), brows=NEUTRAL_BROWS),
    "look_away":  dict(eyes=("lid", DEPTH, -1.5), brows=NEUTRAL_BROWS),        # eyes slide 0.10 lid lengths away
    "look_side":  dict(eyes=("lid", DEPTH, 1.5), brows=NEUTRAL_BROWS),         # ... or further toward his look
    "skeptical":  dict(eyes=("lid", DEPTH, GAZE), brows=(B(0.105, 2.0, arch=0.003), B(0.26, 3.0, 0.040, 0.016))),  # t21
    "level":      dict(eyes=("lid", 0.078, GAZE), brows=(B(0.13, 1.0, 0.044, 0.006), B(0.165, 1.0, 0.044, 0.006))),
    "raised":     dict(eyes=("lid", 0.106, GAZE), brows=(B(0.205, 9.0, arch=0.012), B(0.25, 9.0, arch=0.012))),  # t19
    "shut":       dict(eyes=("shut",), brows=(B(0.167, 0.0, arch=0.011), B(0.205, 0.0, arch=0.011))),           # t20
    "smug":       dict(eyes=("shut",), brows=(B(0.167, 0.0, arch=0.011), B(0.205, 0.0, arch=0.011)), chin=CHIN_UP),
    "blink_half": dict(eyes=("half",), brows=NEUTRAL_BROWS),
    "blink":      dict(eyes=("shut",), brows=NEUTRAL_BROWS),
    # the startle (P090): ring eyes, the brows jump up (02: their middles 0.141 / 0.159 W over the ring tops; fitted
    # under the cap brim, which leaves them 0.06 W over the resting brows), the open mouth of crop 06
    "oh":         dict(eyes=("ring",), brows=(B(0.141, 6.1, 0.042, 0.015), B(0.159, 7.2, 0.042, 0.016)), mouth="gape", brow_ref="eye"),
}
# talk mouths (outer width, above, below the mouth line, in W): 0 = his resting pill (= cop_study's), 1 half, 2 open
MOUTHS = {0: (0.288, 0.028, 0.028), 1: (0.255, 0.026, 0.050), 2: (0.225, 0.030, 0.075)}
TALK_STATES = ["neutral", "skeptical", "raised", "level"]

_room = None
def room():
    """how far over the eye line his cap leaves room (head widths, screen left / right), measured on the cap layer"""
    global _room
    if _room is None: _room = O.brow_room(CS.COP)
    return _room

def _lens(x, my, W, w, a, b, st=0.026):
    """a solid dark lens with round ends: w wide (outer), a above and b below the mouth line. The closed pill (a = b) is
    two quadratic arcs (= cop_study's); an open mouth (b > a) gets a round U bottom (a cubic with the same depth) like
    his t19 talking mouth, not the quadratic's V"""
    hw, ct, cb = (w - st)/2*W, -(a - st/2)*2*W, (b - st/2)*2*W
    if b > a:
        c3 = (b - st/2)*W/0.75                                  # a cubic with both handles at c3 sags 0.75 c3 deep
        d = (f"M {x-hw:.1f} {my:.1f} Q {x:.1f} {my+ct:.1f} {x+hw:.1f} {my:.1f} "
             f"C {x+hw*0.62:.1f} {my+c3:.1f} {x-hw*0.62:.1f} {my+c3:.1f} {x-hw:.1f} {my:.1f} Z")
        return f'<path d="{d}" fill="{FEATURE}" stroke="{FEATURE}" stroke-width="{st*W:.1f}" stroke-linejoin="round"/>'
    d = f"M {x-hw:.1f} {my:.1f} Q {x:.1f} {my+ct:.1f} {x+hw:.1f} {my:.1f} Q {x:.1f} {my+cb:.1f} {x-hw:.1f} {my:.1f} Z"
    return f'<path d="{d}" fill="{FEATURE}" stroke="{FEATURE}" stroke-width="{st*W:.1f}" stroke-linejoin="round"/>'

def _gape(x, yc, W, w=GAPE["w"], h=GAPE["h"], ends=GAPE["ends"], st=0.012):
    """the startle's open mouth: an egg-shaped dark lens w x h (outer), its ends `ends` of h under the top: two cubics,
    the top one flat across the middle, the bottom one round (controls fitted to crop 06's mirrored profile: rms 0.012 of
    the height over 13 columns, wf2/m3/gape_fit.py)"""
    hw, top = (w - st)/2*W, yc - (h - st)/2*W
    ye = top + ends*(h - st)*W; bot = top + (h - st)*W
    ct, cb = ye - (ye - top)/0.75, ye + (bot - ye)/0.75
    d = (f"M {x-hw:.1f} {ye:.1f} C {x-hw*0.78:.1f} {ct:.1f} {x+hw*0.78:.1f} {ct:.1f} {x+hw:.1f} {ye:.1f} "
         f"C {x+hw*0.60:.1f} {cb:.1f} {x-hw*0.60:.1f} {cb:.1f} {x-hw:.1f} {ye:.1f} Z")
    return f'<path d="{d}" fill="{FEATURE}" stroke="{FEATURE}" stroke-width="{st*W:.1f}" stroke-linejoin="round"/>'

def face(state, talk=None):
    S = STATES[state]
    def fn(x, y, W, H, s, f):
        ye0 = y + H*R.EYE_Y; my = y + H*R.MOUTH_Y + MOUTH_DY*W
        ye = ye0 - S.get("chin", 0.0)*W; my -= S.get("chin", 0.0)*W
        rm = room(); out = ""
        top_ref = ye + (OVAL[1] - DEPTH - LID["T"])*W               # the resting lid's top
        tops = None
        if S["eyes"][0] == "ring":
            rs, tops = R.ring_pair(x, ye, W, f, es=ES, **RING)
            out += rs
        for side in (-1, 1):
            cx = x + side*ES/2*W
            e = S["eyes"]
            if e[0] == "lid":
                out += R._lid_eye(cx, ye, W, f, e[1], e[2], LID["L"], LID["T"], LID["arc"], *OVAL)[0]
            elif e[0] == "half":
                out += R._lid_eye(cx, ye, W, f, R.HALF_DEPTH, GAZE, LID["L"], LID["T"], LID["arc"], *OVAL)[0]
            elif e[0] == "shut":
                out += R._shut_eye(cx, ye, W, f, **SHUT)[0]
            ceil_y = None if rm is None else ye0 - (rm[0] if side < 0 else rm[1])*W
            b = S["brows"][1] if side == f else S["brows"][0]
            ref = tops[side] if (tops and S.get("brow_ref") == "eye") else top_ref
            out += R._brow_fit(cx, side, W, ref, b, ceil_y, L=BROW_L)
        if S.get("mouth") == "gape" and talk is None:
            out += _gape(x, ye + R.RING_DY*W + GAPE["below"]*W, W)
        elif S.get("mouth") == "oh" and talk is None:
            out += f'<ellipse cx="{x:.1f}" cy="{my + 0.02*W:.1f}" rx="{0.052*W:.1f}" ry="{0.05*W:.1f}" fill="{FEATURE}"/>'
        else:
            out += _lens(x, my, W, *MOUTHS[talk or 0])
        return out.replace(M.INK, FEATURE)
    return fn

FACES = {k: face(k) for k in STATES}
for _k in TALK_STATES:
    for _st in (0, 1, 2): FACES[f"talk_{_k}_{_st}"] = face(_k, _st)

if __name__ == "__main__":
    import io, numpy as np, cairosvg
    from PIL import Image, ImageDraw, ImageFont
    out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/cop_faces_sheet.png"
    names = list(STATES) + [f"talk_{k}_{st}" for k in ("neutral", "skeptical") for st in (1, 2)]
    hat = np.asarray(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=O.hat_svg(CS.COP).encode()))).getchannel("A")) > 100
    F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
    cells, covered = [], {}
    g = O.geom(CS.COP); W = g["W"]
    for k in names:
        fa = np.asarray(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=O.face_svg(CS.COP, FACES[k]).encode()))).getchannel("A")) > 100
        covered[k] = int((fa & hat).sum())
        frag, gb = O.body_inner(CS.COP, "hips", 400, 1030, FACES[k], True)
        svg = M.svg_doc(frag, 800, 1150, bg="#f3f0ea")
        im = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(), output_width=1600))).convert("RGB")
        k2 = 2.0; hcy = gb["hcy"]                                  # the head centre of this render (leg length included)
        cell = im.crop((int((400 - 0.62*W)*k2), int((hcy - 0.95*W)*k2), int((400 + 0.62*W)*k2), int((hcy + 0.62*W)*k2)))
        cell = cell.resize((360, int(360*cell.height/cell.width)), Image.LANCZOS)
        ImageDraw.Draw(cell).text((8, 6), k, fill=(170, 0, 0), font=F); cells.append(cell)
    cols = 6; cw, chh = cells[0].size
    S = Image.new("RGB", (cols*cw, math.ceil(len(cells)/cols)*chh), "white")
    for i, c in enumerate(cells): S.paste(c, ((i % cols)*cw, (i//cols)*chh))
    S.save(out); print(out, S.size)
    print("cap room over the eye line (W):", room(), "| face pixels under the cap:", {k: v for k, v in covered.items() if v} or 0)
