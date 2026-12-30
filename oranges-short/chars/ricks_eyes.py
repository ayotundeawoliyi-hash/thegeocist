"""Rick's Clips faces.

Measured on their close-ups (the office boss, the worker, the smirking white head):
Eyes are plain UPRIGHT dark ovals (never slanted), about 0.10 x 0.14 of the head width, 0.15 head widths either side of
the face centre. At rest a straight lid line cuts the top off (their adults look calm, a little unimpressed).
EVERY face has brows: short THICK dark bars, gently arched, level at rest, about 0.15 W wide, one eye-height above the
eye, just under the hairline. Feelings move the brows: angry drops the inner ends, worried lifts them, skeptical raises one.
Happy closes the eyes into thick arcs (0.16 W wide) under higher brows; shock opens them into white rings with a dot.
Mouths are bold and solid black: a thin wide tapered crescent smile, a short dash, a smirk, an "o", a wide open D (no
tongue, no teeth), and for
nervous a tall white bar of gritted teeth in two rows (no toothy grins otherwise).
Features sit like an adult's (eyes mid-head, mouth well below): bunched low they read as a baby face, "cute".

Every function has the generator's face signature (x, y, W, H, s, f): face point, head width/height, scale, facing.
"""
import itertools, math
import make_characters as M
from make_characters import INK, stroke, mix, poly, ink_ring

DARK, TONGUE = M.DARK, M.TONGUE
_ids = itertools.count()
# measured on their close-ups against our head width W: their eyes, brows and mouths are ~1.4x the first pass
FEAT, MOUTH = 1.4, 1.7
# eye size on top of the part sizes below: the user asked for bigger eyes and mouths ("a bit small")
EYE = 1.3
# eye centres either side of the face centre (head widths); glasses and sunglasses use the same spacing
EX = 0.15
# the lid every resting face has (fraction of the eye cut off by a straight lid line)
REST_LID = 0.22
# where the features sit, as fractions of the head height from the face point the cast script passes (head centre
# + 0.08 H). Theirs are spread over the head like an adult's: eyes on the head's middle line, mouth ~0.2 H below.
# Features bunched low on a big round head read as a baby face ("cute"), which is not their look.
EYE_Y, MOUTH_Y = -0.08, 0.13
# brow half-length and the brow's rise above the eye centre (fractions of the eye scale We); a style study can set them
BROW_HW, BROW_UP = 0.068, 0.10
# the lid line's half length in eye radii, and how far its ends droop (fraction of We)
LID_K, LID_ARCH = 2.1, 0.0

# ---------------- parts ----------------
def _oval_eye(cx, cy, W, lid=0.0):
    """a plain upright solid oval (no slant, no lid at rest). lid > 0 = a STRAIGHT horizontal lid line across the
    eye, the oval cut off above it (0.45 unimpressed, 0.55 bored)"""
    rx, ry = 0.038*W, 0.055*W
    if lid <= 0:
        return f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{INK}"/>', cy - ry
    ly = cy - ry + lid*2*ry
    cid = f"rce{next(_ids)}"
    out = (f'<clipPath id="{cid}"><rect x="{cx-rx*2:.1f}" y="{ly:.1f}" width="{rx*4:.1f}" height="{ry*3:.1f}"/></clipPath>'
           f'<ellipse clip-path="url(#{cid})" cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{INK}"/>')
    if LID_ARCH:   # a lid that droops a little at its ends (a style study sets it; the cast keeps the straight lid)
        out += stroke(f"M {cx-rx*LID_K:.1f} {ly + LID_ARCH*W:.1f} Q {cx:.1f} {ly - LID_ARCH*W:.1f} {cx+rx*LID_K:.1f} {ly + LID_ARCH*W:.1f}", 1, 0.022*W)
    else:
        out += stroke(f"M {cx-rx*LID_K:.1f} {ly:.1f} L {cx+rx*LID_K:.1f} {ly:.1f}", 1, 0.022*W)   # their lid: about twice the eye's width
    return out, ly

def _brow(cx, top, W, side, tilt=0.0, lift=0.0, arch=0.008):
    """a short THICK bar over the eye, gently arched, level at rest. tilt < 0 drops the inner end onto the eye
    (angry, determined), tilt > 0 raises it (worried); lift raises the whole bar (happy, surprised, skeptical)"""
    hw = BROW_HW*W
    y = top - 0.052*W - lift*W                     # a clear gap above the lid, like their kid's and chef's brows
    yi, yo = y - tilt*0.03*W, y + tilt*0.03*W
    xi, xo = cx - side*hw, cx + side*hw
    return (f'<path d="M {xi:.1f} {yi:.1f} Q {cx:.1f} {(yi+yo)/2 - arch*W*2:.1f} {xo:.1f} {yo:.1f}" stroke="{INK}" '
            f'stroke-width="{0.033*W:.1f}" stroke-linecap="round" fill="none"/>')

def _happy(cx, cy, W):
    hw = 0.062*W
    return (f'<path d="M {cx-hw:.1f} {cy+0.02*W:.1f} Q {cx:.1f} {cy-0.07*W:.1f} {cx+hw:.1f} {cy+0.02*W:.1f}" '
            f'stroke="{INK}" stroke-width="{0.032*W:.1f}" stroke-linecap="round" fill="none"/>')

def _wide(cx, cy, W, f):
    r = 0.068*W
    return (f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="{0.018*W:.1f}"/>'
            f'<circle cx="{cx+f*0.018*W:.1f}" cy="{cy+0.006*W:.1f}" r="{0.024*W:.1f}" fill="{INK}"/>')

def _chevron(cx, cy, W, side):
    a, b = 0.045*W, 0.034*W
    # "> <": each chevron points in toward the nose (the user: "> <", not "< >")
    return stroke(f"M {cx+side*a:.1f} {cy-b:.1f} L {cx-side*a*0.6:.1f} {cy:.1f} L {cx+side*a:.1f} {cy+b:.1f}", 1, 0.026*W)

def _cheek_eye(cx, cy, W, lift=0.35):
    """a grinning eye: the upright oval pushed up from below by the cheek (a soft upward arc cuts its bottom)"""
    rx, ry = 0.038*W, 0.055*W
    cut = cy + ry - lift*2*ry
    cid = f"rcg{next(_ids)}"
    d = (f"M {cx-rx*2:.1f} {cy-ry*2:.1f} L {cx+rx*2:.1f} {cy-ry*2:.1f} L {cx+rx*2:.1f} {cut+0.3*ry:.1f} "
         f"Q {cx:.1f} {cut-0.55*ry:.1f} {cx-rx*2:.1f} {cut+0.3*ry:.1f} Z")
    out = (f'<clipPath id="{cid}"><path d="{d}"/></clipPath>'
           f'<ellipse clip-path="url(#{cid})" cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{INK}"/>')
    return out, cy - ry

def _closed(cx, cy, W):
    hw = 0.045*W
    return stroke(f"M {cx-hw:.1f} {cy:.1f} L {cx+hw:.1f} {cy:.1f}", 1, 0.022*W)

# ---------------- eyes + brows ----------------
def eyes(x, y, W, f, state="open", lid=0.0, brows=None, odd_brow=None):
    """both eyes. state: open | happy | wide | lol | closed. Brows always: brows = (tilt, lift) for both (level by
    default), odd_brow = (tilt, lift) for the facing-side brow alone (a raised skeptical brow)."""
    ex, out, We = EX*W, "", W*EYE
    if brows is None: brows = (0.0, 0.012 if state == "happy" else 0.0)
    for side in (-1, 1):
        cx = x + side*ex
        if state == "open":
            e, top = _oval_eye(cx, y, We, lid)
        elif state == "happy":
            e, top = _happy(cx, y, We), y - 0.03*We
        elif state == "wide":
            e, top = _wide(cx, y, We, f), y - 0.066*We
        elif state == "cheek":
            e, top = _cheek_eye(cx, y, We, lid if lid > 0 else 0.35)
        elif state == "lol":
            e, top = _chevron(cx, y, We, side), y - 0.034*We
        else:
            e, top = _closed(cx, y, We), y - 0.03*We
        out += e
        b = odd_brow if (odd_brow and side == f) else brows
        # their brows sit HIGH and at one height whatever the eyes do (measured on their chef and coaster kid:
        # brow ~0.18 head widths above the eye centre, with forehead showing between lid and brow; their cop in the
        # burglar short: brow-to-lid gap ~1.7-2 eye widths)
        if b: out += _brow(cx, y - BROW_UP*We, We, side, *b)
    return out

# ---------------- the first library's mouth parts (no longer used by face(); kept for old callers) ----------------
def _wedge(x, y, W, hw, thick, lift_l, lift_r, frown=False):
    """their mouth: a FILLED dark crescent, thick in the middle, tapering to round ends. lift_* raise each end
    (a smirk lifts one); frown flips it"""
    k = -1 if frown else 1
    yl, yr = y - k*lift_l*W, y - k*lift_r*W
    top = y + k*thick*W*0.35; bot = y + k*thick*W*1.75
    return (f'<path d="M {x-hw*W:.1f} {yl:.1f} Q {x:.1f} {top:.1f} {x+hw*W:.1f} {yr:.1f} Q {x:.1f} {bot:.1f} {x-hw*W:.1f} {yl:.1f} Z" '
            f'fill="{DARK}" stroke="{DARK}" stroke-width="{0.014*W:.1f}" stroke-linejoin="round"/>')

def _smile(x, y, W, f, w=0.085, depth=0.018):
    """their smile: a thin WIDE dark crescent, thickest in the middle, ends tapered and lifted"""
    return _wedge(x, y, W, w, max(depth, 0.016), 0.018, 0.018)

def _line(x, y, W, w=0.05, tilt=0.0):
    """a short flat mouth: a thick dash, slightly frowning"""
    return _wedge(x, y + 0.004*W, W, w, 0.012, -0.002 + tilt, -0.002 - tilt, frown=True)

def _smirk(x, y, W, f):
    """lopsided: the facing-side end curls up thick, the other end stays low and thin"""
    return (_wedge(x + f*0.012*W, y, W, 0.065, 0.024, 0.03 if f < 0 else -0.004, 0.03 if f > 0 else -0.004))

def _frown(x, y, W, w=0.05):
    return _wedge(x, y + 0.012*W, W, w, 0.02, -0.006, -0.006, frown=True)

def _grit(x, y, W, w=0.085, h=0.075):
    """gritted teeth for strain: a white bar, inked, with one bite line and a few tooth lines"""
    out = (f'<rect x="{x-w*W:.1f}" y="{y-h*W*0.5:.1f}" width="{2*w*W:.1f}" height="{h*W:.1f}" rx="{h*W*0.32:.1f}" '
           f'fill="#ffffff" stroke="{INK}" stroke-width="{0.016*W:.1f}"/>')
    out += stroke(f"M {x-w*W*0.92:.1f} {y:.1f} L {x+w*W*0.92:.1f} {y:.1f}", 1, 0.009*W)
    for k in (-0.6, -0.2, 0.2, 0.6):
        out += stroke(f"M {x+k*w*W:.1f} {y-h*W*0.45:.1f} L {x+k*w*W:.1f} {y+h*W*0.45:.1f}", 1, 0.009*W)
    return out

def _o(x, y, W, rx=0.022, ry=0.026):
    return f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx*W:.1f}" ry="{ry*W:.1f}" fill="{DARK}"/>'

def _open(x, y, W, w=0.075, h=0.07, tongue=False):
    """an open D-shaped mouth (flat top, round bottom), solid black like theirs: no tongue, no teeth"""
    hw, hh = w*W, h*W
    out = (f'<path d="M {x-hw:.1f} {y:.1f} Q {x:.1f} {y-0.012*W:.1f} {x+hw:.1f} {y:.1f} '
           f'Q {x+hw*0.9:.1f} {y+hh*1.1:.1f} {x:.1f} {y+hh:.1f} Q {x-hw*0.9:.1f} {y+hh*1.1:.1f} {x-hw:.1f} {y:.1f} Z" fill="{DARK}"/>')
    if tongue:
        out += f'<ellipse cx="{x:.1f}" cy="{y+hh*0.78:.1f}" rx="{hw*0.55:.1f}" ry="{hh*0.26:.1f}" fill="{TONGUE}"/>'
    return out

def _tall(x, y, W, w=0.04, h=0.075):
    return f'<ellipse cx="{x:.1f}" cy="{y+h*W*0.45:.1f}" rx="{w*W:.1f}" ry="{h*W*0.6:.1f}" fill="{DARK}"/>'

def _wavy(x, y, W):
    hw = 0.06*W; d = f"M {x-hw:.1f} {y:.1f}"
    for k in range(4):
        x1 = x - hw + (k+0.5)*hw/2; x2 = x - hw + (k+1)*hw/2
        d += f" Q {x1:.1f} {y+(0.014 if k % 2 else -0.014)*W:.1f} {x2:.1f} {y:.1f}"
    return stroke(d, 1, 0.016*W, DARK)

# ---------------- his expressions, measured (2026-12, second pass) ----------------
# Measured on their cop (the furniture short, head 625 px wide) and the 16 face crops the user sent as THE target
# expressions (scratchpad yt/faces ref_01..16; wf/expr/catalogue.json + wf2/tools/ringmeas.py), against our faces at the
# same eye spacing. Every number below is in HEAD widths W at an eye spacing of 0.27 W (the crops are scaled so their
# eye spacing is 0.272 W), not the eye scale We the parts above use.
# - the eyes are 0.27 W apart (centre to centre)
ES = 0.27
# - his eyes and brows are a soft plum, a little lighter than the outline ink (his cop #3d313d; crops 01-06 #5f585e-
#   #3d3139 against a darker outline). The mouths keep their own dark (the user: keep the mouths).
FEAT_COL = "#3b2f3c"
# - 3/4 view: the near eye (away from the facing side) is drawn 1.14x the far one, in every crop (lids 0.249/0.221,
#   rings 1.11-1.14, closed lines 0.262/0.223, brows 0.232/0.205): near x1.065, far x0.935 of the sizes below
NEAR_K, FAR_K = 1.065, 0.935
# - lid line: 0.232 W long with its round caps (crops 0.216-0.253, mean of near and far), 0.036 W thick (0.033-0.039),
#   its middle 0.010 W higher than its ends; the dark oval 0.114 x 0.160 W hangs under it and is cut by the lid's curve
LID_LEN, LID_T, LID_ARC = 0.232, 0.036, 0.010
OVAL_RX, OVAL_RY = 0.057, 0.080
# - the oval slides under the fixed lid toward where he looks: 0.07 lid lengths per unit of gaze (g); stern 0.10 (g 1.4),
#   one brow 0.06, unimpressed / determined / worried 0.02 (g 0.25-0.3), the slit 0
GAZE_K = 0.07
# - brows taper: thickness T(u) = Tmid*(0.60 + 0.40 sin(pi u)) with round ends (measures 0.70 end/middle like his),
#   0.22 W long (near 0.234, far 0.206 with the 3/4 scale; his 0.23 / 0.20), 0.050 W thick in the middle (his 0.048-0.055,
#   0.06 on the closed-eye and worried faces), middle 0.011 W above the chord; at rest the inner ends lift 7 degrees and
#   the far-side brow sits 0.035 W higher
BROW_L, BROW_T, BROW_TAPER, BROW_ARC = 0.22, 0.050, 0.60, 0.011
FAR_UP = 0.035
# - ring ("shocked") eyes, measured at 8x on crops 02, 04, 06, 16 by ellipse fits to the outer and inner edges of each
#   ring away from the junction (wf2/m3/ellmeas.py; fits drawn on the crops in wf2/m3/fit_overlay.png; stable over
#   thresholds 0.35-0.65). Per crop (outer widths in eye spacings, near / far ring):
#     02 stunned  1.118 / 0.985, height/width 0.98, pupil 0.28 of the ring, at (+0.26, +0.11) inner radii
#     04 look-up  1.147 / 0.996, h/w 0.81, pupil 0.267 at (+0.35, -0.22)
#     06 alarmed  1.150 / 1.007, h/w 0.90, pupil 0.162 at (+0.245, +0.305)
#     16 nervous  1.049 / 0.960, h/w 0.80, pupil 0.265 centred
#   so the two rings overlap by 0.05-0.08 spacings (16: they just touch) and their walls merge into one band ~1.6 walls
#   wide (both holes stay whole ellipses: no ring covers the other, the walls are one ink). The wall is the same pen on
#   both rings, thicker at the sides (0.125-0.13 spacings) than top and bottom (0.115-0.12). The inside of the ring is
#   NOT white: it is the face's own skin (inside = outside to 1/255 on 02, 04, 06), the rings are lines on the face.
#   Same plum as the brows. The ring centres sit 0.02 W over the lid eyes' line (his ring-to-mouth distance with our
#   mouths).
RING_W, RING_SIDE, RING_TOP, RING_PUPIL, RING_DY = 0.2875, 0.034, 0.031, 0.27, -0.02
# - closed eyes: one thick line 0.23 W x 0.044 W (12: 0.262/0.223 x 0.048; 15: 0.217/0.198 x 0.039), a very shallow U
#   (middle 0.006 W lower than the ends), sitting where the lid comes down to (0.016 W under the eye centre); the half
#   blink leaves a 0.03 W slit of oval under the lid
SHUT_L, SHUT_T, SHUT_SAG, SHUT_Y, HALF_DEPTH = 0.23, 0.044, 0.006, 0.016, 0.03
# - the two closed looks apart: eyes squeezed shut (12) are long thick lines 0.262 / 0.223 x 0.048 W with a little sag;
#   the blink (15) is shorter and thinner, 0.217 / 0.198 x 0.039 W, flat. Given here before the 3/4 size factor.
SHUT12 = dict(L=0.242, T=0.0455, sag=0.006)
SHUT15 = dict(L=0.208, T=0.0375, sag=0.0015)
# - under a hat the brows are lowered (then flattened) to stay under the brim, keeping this much forehead over the eye
BROW_GAP = 0.03

def depth_of(lid):
    """the oval's visible depth under the lid (head widths) for the old lid fraction: 0.22 -> 0.107 (crops 01/10: 0.11)"""
    return 2*OVAL_RY*(1 - lid) - LID_T/2

def _lid_eye(cx, cy, W, f, d, g=1.0, L=LID_LEN, T=LID_T, arc=LID_ARC, rx=OVAL_RX, ry=OVAL_RY):
    """his half-lid eye: the dark oval cut by an arched lid line, the oval shifted g*0.07 lid lengths toward the look.
    d = visible depth of the oval under the lid. Returns (svg, top of the lid line)."""
    ox = cx + f*g*GAZE_K*L*W
    yc = cy + ry*W - d*W - T*W/2                     # the lid's centre line at its middle
    hp, a = (L - T)/2*W, arc*W
    y0, ctl = yc + a, yc - a                         # ends; control point (the curve's middle lands on yc)
    cid = f"rcl{next(_ids)}"; e = 3*T*W
    out = (f'<clipPath id="{cid}"><path d="M {cx-hp-e:.1f} {y0:.1f} L {cx-hp:.1f} {y0:.1f} Q {cx:.1f} {ctl:.1f} {cx+hp:.1f} {y0:.1f} '
           f'L {cx+hp+e:.1f} {y0:.1f} L {cx+hp+e:.1f} {cy+3*ry*W:.1f} L {cx-hp-e:.1f} {cy+3*ry*W:.1f} Z"/></clipPath>'
           f'<ellipse clip-path="url(#{cid})" cx="{ox:.1f}" cy="{cy:.1f}" rx="{rx*W:.1f}" ry="{ry*W:.1f}" fill="{INK}"/>'
           f'<path d="M {cx-hp:.1f} {y0:.1f} Q {cx:.1f} {ctl:.1f} {cx+hp:.1f} {y0:.1f}" stroke="{INK}" stroke-width="{T*W:.1f}" '
           f'stroke-linecap="round" fill="none"/>')
    return out, yc - T*W/2

def _ell(cx, cy, rx, ry):
    """an ellipse as a closed path (two arcs), for even-odd rings"""
    return (f"M {cx-rx:.2f} {cy:.2f} A {rx:.2f} {ry:.2f} 0 1 0 {cx+rx:.2f} {cy:.2f} "
            f"A {rx:.2f} {ry:.2f} 0 1 0 {cx-rx:.2f} {cy:.2f} Z")

def _ring_parts(cx, cy, W, f, k=1.0, ratio=0.95, pk=RING_PUPIL, px=0.25, py=0.10, side=RING_SIDE, top=RING_TOP, w=RING_W):
    """one of his shock eyes as (wall, pupil, top y): a horizontal oval ring w*k W wide, height ratio*width, its wall
    `side` W thick at the sides and `top` W thick at top and bottom (the same pen on both eyes, so not scaled by k); one
    solid pupil pk of the outer width, px / py inner radii off centre (x toward the facing side, y down). No fill inside:
    the face shows through, like his."""
    rx, ry = w*k/2*W, w*k/2*ratio*W
    ix, iy = rx - side*W, ry - top*W
    wall = f'<path d="{_ell(cx, cy, rx, ry)} {_ell(cx, cy, ix, iy)}" fill="{INK}" fill-rule="evenodd"/>'
    pupil = f'<ellipse cx="{cx + f*px*ix:.1f}" cy="{cy + py*iy:.1f}" rx="{pk*rx:.1f}" ry="{pk*rx:.1f}" fill="{INK}"/>'
    return wall, pupil, cy - ry

def ring_pair(x, y, W, f, es=ES, k=None, dy=RING_DY, near=None, far=None, **o):
    """both shock eyes the way he draws them: two oval rings that overlap a little, their walls drawn as one ink (where
    they overlap they merge into one band), then the pupils. Sizes: near / far = outer widths in eye spacings (his crops),
    or k = (near, far) multipliers of RING_W (old callers). Returns (svg, {side: top y})."""
    walls, pupils, tops = "", "", {}
    for side in (-1, 1):
        is_far = side == f
        if near is not None:
            ww, kk = (far if is_far else near)*es, 1.0
        else:
            kk = (k or (NEAR_K, FAR_K))[1 if is_far else 0]; ww = RING_W
        wa, pu, tops[side] = _ring_parts(x + side*es/2*W, y + dy*W, W, f, kk, w=ww, **o)
        walls += wa; pupils += pu
    return walls + pupils, tops

def _ring_eye(cx, cy, W, f, **o):
    """a single ring (kept for old callers): (svg, top y)"""
    wall, p, top = _ring_parts(cx, cy, W, f, **o)
    return wall + p, top

def _full_eye(cx, cy, W, f, rx=0.06, ry=0.085, oy=-0.005, bar=False, barL=0.25, barT=0.041):
    """a full upright oval (oh, worried: 0.12 x 0.17 W, his 0.114-0.131 x 0.153-0.187); worried adds his floating lid bar,
    0.25 x 0.041 W (14: 0.27 / 0.231 x 0.040-0.042), 0.006 W above the oval"""
    ocy = cy + oy*W; ox = cx + f*0.004*W
    out = f'<ellipse cx="{ox:.1f}" cy="{ocy:.1f}" rx="{rx*W:.1f}" ry="{ry*W:.1f}" fill="{INK}"/>'
    top = ocy - ry*W
    if bar:
        T, hp, a = barT*W, (barL - barT)/2*W, LID_ARC*W
        yc = top - 0.006*W - T/2
        out += (f'<path d="M {cx-hp:.1f} {yc+a:.1f} Q {cx:.1f} {yc-a:.1f} {cx+hp:.1f} {yc+a:.1f}" stroke="{INK}" '
                f'stroke-width="{T:.1f}" stroke-linecap="round" fill="none"/>')
        top = yc - T/2
    return out, top

def _slit_eye(cx, cy, W, f):
    """his narrowest look (ref 05): a long lid bar 0.238 x 0.033 W and, after a 0.008 W gap, a flat slit 0.116 x 0.055 W"""
    T, hp, a = 0.033*W, (0.238 - 0.033)/2*W, 0.008*W
    sy = cy + (OVAL_RY - 0.005 - 0.0275)*W                      # the slit's bottom where the ovals' bottoms are
    yc = sy - 0.0275*W - 0.008*W - T/2
    return (f'<ellipse cx="{cx:.1f}" cy="{sy:.1f}" rx="{0.058*W:.1f}" ry="{0.0275*W:.1f}" fill="{INK}"/>'
            f'<path d="M {cx-hp:.1f} {yc+a:.1f} Q {cx:.1f} {yc-a:.1f} {cx+hp:.1f} {yc+a:.1f}" stroke="{INK}" '
            f'stroke-width="{T:.1f}" stroke-linecap="round" fill="none"/>'), yc - T/2

def _shut_eye(cx, cy, W, f, L=SHUT_L, T=SHUT_T, sag=SHUT_SAG):
    """closed: one thick dark line, a very shallow U"""
    hp, ys = (L - T)/2*W, cy + SHUT_Y*W
    return (f'<path d="M {cx-hp:.1f} {ys:.1f} Q {cx:.1f} {ys+2*sag*W:.1f} {cx+hp:.1f} {ys:.1f}" stroke="{INK}" '
            f'stroke-width="{T*W:.1f}" stroke-linecap="round" fill="none"/>'), ys - T*W/2

# - his brow ENDS are cut, not round: a marker stroke chopped square across the stroke (crops 01, 02, 03, 06, 08, 12 and
#   the cop at 8x: blunt ends 0.6-0.7 of the middle's thickness, square to the stroke, the corners only softened by the
#   blur). The lids and closed-eye lines keep their round caps (his do). The corners get a 0.008 W round-joined rim.
BROW_SOFT = 0.008

def _tbrow(cx, side, W, ymid, tilt, T=BROW_T, L=BROW_L, arch=BROW_ARC, taper=BROW_TAPER):
    """his brow: a tapered dark bar, its ends cut square across the stroke. ymid = the middle of its centre line;
    tilt = degrees the INNER end rises (+ worried / at rest, - angry); arch = how much the middle stands above the chord.
    Returns (svg, top y, bottom y)."""
    sw = BROW_SOFT*W                                               # the softening rim, inside the outline
    Lp = L*W - sw; tn = math.tan(math.radians(tilt))
    pts = []
    for i in range(25):
        u = i/24
        x = cx - side*Lp/2 + side*Lp*u                             # u = 0 at the inner end (toward the nose)
        y = ymid + arch*W - tn*Lp*(0.5 - u) - arch*W*4*u*(1 - u)
        pts.append((x, y, max(0.5, T*W*(taper + (1 - taper)*math.sin(math.pi*u))/2 - sw/2)))
    top, bot = [], []
    for i, (x, y, h) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; n = math.hypot(dx, dy) or 1.0
        nx, ny = dy/n, -dx/n                                       # a unit normal
        if ny > 0: nx, ny = -nx, -ny                               # pointing up the screen
        top.append((x + nx*h, y + ny*h)); bot.append((x - nx*h, y - ny*h))
    out = (f'<path d="{poly(top + bot[::-1])}" fill="{INK}" stroke="{INK}" stroke-width="{sw:.2f}" '
           f'stroke-linejoin="round"/>')
    ys = [p[1] for p in top + bot]
    return out, min(ys) - sw/2, max(ys) + sw/2

def _brow_fit(cx, side, W, eye_top, b, ceil_y=None, L=BROW_L, taper=BROW_TAPER):
    """place a brow b = (h, tilt, T, arch[, dx, L]): its centre line's middle h head widths over the eye's top, dx head
    widths toward the nose. Under a hat (ceil_y = the lowest y the brim leaves free) it moves down, and if the forehead
    runs out it flattens, never under it."""
    h, tilt, T, arch = b[:4]
    if len(b) > 4: cx -= side*b[4]*W
    if len(b) > 5 and b[5]: L = b[5]
    svg, y0, y1 = _tbrow(cx, side, W, eye_top - h*W, tilt, T, L, arch, taper)
    if ceil_y is None or y0 >= ceil_y: return svg
    for _ in range(10):
        svg, y0, y1 = _tbrow(cx, side, W, eye_top - h*W, tilt, T, L, arch, taper)
        dy = ceil_y - y0
        if y1 + dy <= eye_top - BROW_GAP*W: break
        tilt *= 0.8; arch *= 0.8
    return _tbrow(cx, side, W, eye_top - h*W + max(0.0, ceil_y - y0), tilt, T, L, arch, taper)[0]

# - his brows sit a little closer to the nose than the eyes: 0.02 W in the median of the crops (0.00-0.04; one brow
#   0.04-0.09, the closed-eye face 0.075 near). The faces copied from one crop take that crop's own offsets and lengths
#   (wf/expr/catalogue.json: dx = toward the nose, L = his length along the stroke x cos(tilt) / the 3/4 size
#   factor: _tbrow's L is the brow's horizontal extent, so a steep worried brow is not drawn longer than his)
BROW_IN = 0.02
def _B(h, tilt, T=BROW_T, arch=BROW_ARC, dx=BROW_IN, L=None): return (h, tilt, T, arch, dx, L)

# the ring faces, his crops (ellipse fits, see RING_W): outer widths in eye spacings (near, far), height/width, pupil
# size of the outer width, pupil x / y in inner radii, wall at the sides / top and bottom (W)
RINGS = {"stunned": dict(near=1.118, far=0.985, ratio=0.98, pk=0.28, px=0.26, py=0.11, side=0.0338, top=0.0325),     # 02
         "look_up": dict(near=1.147, far=0.996, ratio=0.81, pk=0.267, px=0.35, py=-0.22, side=0.0346, top=0.0311),   # 04
         "alarmed": dict(near=1.150, far=1.007, ratio=0.90, pk=0.162, px=0.245, py=0.305, side=0.0352, top=0.0317),  # 06
         "nervous": dict(near=1.049, far=0.960, ratio=0.80, pk=0.265, px=0.0, py=0.0, side=0.0312, top=0.0302)}      # 16
RINGS["wow"] = RINGS["scream"] = RINGS["stunned"]

ONE_BROW_D, ONE_BROW_G, SMIRK_G = 0.125, -0.6, -0.25
# 13's glint: a white dot 0.032 W across, 0.013 W off the oval's centre AWAY from the facing side and 0.024 W over the
# mark's middle (his: 0.12 ES across at (-0.05, -0.09) ES)
GLINT = (-0.013, -0.024, 0.016)
# his laughing eyes (07, 09, 09m): a shallow arch, the centreline 0.155 W wide and 0.039 W high, 0.031 W thick, round
# ends (09: 0.85 x 0.33 ES with the stroke, 0.144 ES thick, at 0.215 W apart); ours were 0.20 x 0.10 W, 0.042 thick
ARC_W, ARC_H, ARC_T = 0.155, 0.039, 0.031
def _arc_eye(cx, cy, W, f, w=ARC_W, h=ARC_H, T=ARC_T):
    """a closed laughing eye: one arched stroke, its box centred on (cx, cy). Returns (svg, top y)"""
    hw, y0 = w/2*W, cy + h/2*W
    d = (f"M {cx-hw:.2f} {y0:.2f} C {cx-hw*0.80:.2f} {y0-h*W*4/3:.2f} {cx+hw*0.80:.2f} {y0-h*W*4/3:.2f} {cx+hw:.2f} {y0:.2f}")
    return (f'<path d="{d}" stroke="{INK}" stroke-width="{T*W:.2f}" stroke-linecap="round" fill="none"/>',
            cy - h/2*W - T/2*W)
def ring_opts(kind):
    return dict(RINGS[kind])

def spec(kind, rest_lid=0.0):
    """the eyes and brows of a reaction: (eye kind, eye options, near brow, far brow). The far brow is on the facing
    side (side == f: the 3/4 view turns the face that way). Brow h = height of the brow's middle over the eye's top
    (his measure); tilt = inner end up, degrees. Sources: cop = their cop, NN = face crop NN."""
    L = rest_lid if rest_lid > 0 else REST_LID
    d0 = depth_of(L)
    N, F = _B(0.167, 7.0), _B(0.167 + FAR_UP, 7.0)                 # cop: 0.167 / 0.216, inner ends up 7.4 / 7.7
    STERN = dict(T=0.055, arch=0.012)
    if kind == "neutral":     return "lid", dict(d=d0), N, F
    if kind == "unimpressed":                                        # 11: short brows (near 0.203, far 0.173 W)
        return "lid", dict(d=depth_of(max(L, 0.43)), g=0.0), _B(0.137, 3.5, dx=0.021, L=0.1906), _B(0.145, 7.0, dx=0.0145, L=0.185)
    if kind == "bored":       return "lid", dict(d=depth_of(max(L, 0.55)), g=0.3), _B(0.14, 3.0), _B(0.15, 3.0)
    if kind == "one_brow":   # 08: the NEAR brow up, the far one down flat; the eyes a little wider, looking off the facing side
        return "lid", dict(d=ONE_BROW_D, g=ONE_BROW_G), _B(0.162, -2.0, 0.057, 0.016, 0.029, 0.227), _B(0.055, -3.0, BROW_T, 0.0)
    if kind == "smirk" and SMIRK_STYLE == "rail":   # the railroad smirk: the near brow only a little up, both close
        return "lid", dict(d=d0, g=SMIRK_G), _B(0.132, -3.0, 0.057, 0.012, 0.012, 0.215), _B(0.088, -2.0, BROW_T, 0.004)
    if kind == "smirk":      # 10: the raised near brow sits higher and shorter than 08's
        return "lid", dict(d=d0, g=SMIRK_G), _B(0.193, -2.0, 0.057, 0.014, 0.0095, 0.211), _B(0.055, -3.0, BROW_T, 0.0)
    if kind == "suspicious":  return "lid", dict(d=depth_of(max(L, 0.35))), _B(0.167, 0.0), _B(0.17, -10.0)
    if kind == "oh":          return "full", dict(), _B(0.15, 6.0), _B(0.17, 6.0)
    if kind in ("stunned", "wow"):                                   # 02: both brows slid toward the facing side (3/4)
        return "ring", ring_opts(kind), _B(0.141, 6.1, 0.050, 0.015, 0.017, 0.2113), _B(0.159, 7.2, 0.052, 0.016, 0.017, 0.2096)
    if kind == "scream":      return "ring", ring_opts(kind), _B(0.14, 22.0, 0.052, 0.012), _B(0.155, 22.0, 0.052, 0.012)
    if kind == "look_up":     return "ring", ring_opts(kind), _B(0.153, -4.2, 0.049, dx=0.013, L=0.2141), _B(0.17, -2.0, 0.049)  # 04
    if kind == "alarmed":                                            # 06: pinpoint pupils, low V brows
        return "ring", ring_opts(kind), _B(0.061, -12.1, 0.048, 0.010, 0.017, 0.2121), _B(0.112, -13.7, 0.048, 0.010, 0.016, 0.2078)
    if kind == "nervous":     return "ring", ring_opts(kind), _B(0.14, 19.5), _B(0.155, 19.5)                         # 16
    if kind == "rage":       # Rick's purple boss ("You're wrecking my railroad"): both brows low and steep, a hard V to the nose
        return "lid", dict(d=0.118, g=1.0), _B(0.104, -25.0, dx=0.020, L=0.2129, **STERN), _B(0.118, -25.0, dx=0.018, L=0.2147, **STERN)
    if kind in ("angry", "stern"):                                   # 01, 03: half-lid, brows down 12 deg to the nose
        return "lid", dict(d=0.112, g=1.4), _B(0.128, -12.2, dx=0.018, L=0.2129, **STERN), _B(0.186, -12.4, dx=0.015, L=0.2147, **STERN)
    if kind == "yell":        return "lid", dict(d=depth_of(0.45)), _B(0.11, -20.0, **STERN), _B(0.16, -20.0, **STERN)  # the squint
    if kind == "determined":                                         # 13: a white glint in each oval
        return "lid", dict(d=0.125, g=0.25, glint=GLINT), _B(0.15, -8.0, 0.05), _B(0.18, -8.0, 0.05)
    if kind == "worried":                                            # 14: the near brow higher, 34 / 29 deg
        return "worried", dict(), _B(0.196, 33.8, 0.059, 0.015, 0.001, 0.215), _B(0.155, 28.7, 0.059, 0.015, 0.017, 0.230)
    if kind == "slit":        return "slit", dict(), _B(0.17, -5.2, 0.052, dx=0.021, L=0.2197), _B(0.225, -6.1, 0.052, dx=0.016, L=0.2171)  # 05
    if kind in ("eyes_shut", "smug"):                                # 12, 15
        return "shut", dict(), _B(0.184, -0.6, 0.060, 0.013, 0.018, 0.2375), _B(0.194, 1.1, 0.060, 0.013, 0.027, 0.2375)
    if kind == "lol":         return "lol", dict(), _B(0.153, 0.0), _B(0.17, 0.0)          # "> <" (the user's)
    if kind in ("content", "giggle", "laugh", "big_laugh", "blissful"):   # 07, 09: short arched brows
        return "happy", dict(), _B(0.172, 2.0, 0.041, 0.022, 0.011, 0.18), _B(0.18, 2.0, 0.041, 0.022, 0.011, 0.18)
    if kind == "smile":       return "lid", dict(d=depth_of(L*0.6)), _B(0.175, 7.0), _B(0.205, 7.0)
    if kind == "happy":       return "plain", dict(), _B(0.155, 5.0), _B(0.175, 5.0)
    if kind == "grin":        return "cheek", dict(), _B(0.16, 3.0), _B(0.18, 3.0)
    return "lid", dict(d=d0), N, F                                   # neutral, blink and anything else

def _eye(et, cx, cy, W, f, side, o):
    We = W*EYE
    if et == "lid":
        if "glint" in o:
            o = dict(o); gx, gy, gr = o.pop("glint")
            e, top = _lid_eye(cx, cy, W, f, **o)
            mdy = OVAL_RY - (o["d"] + LID_T)/2                      # the mark's middle under the eye line
            ox = cx + f*o.get("g", 1.0)*GAZE_K*LID_LEN*W
            return e + (f'<circle cx="{ox + f*gx*W:.2f}" cy="{cy + (mdy + gy)*W:.2f}" r="{gr*W:.2f}" '
                        f'fill="{TEETH}"/>'), top
        return _lid_eye(cx, cy, W, f, **o)
    if et == "full":    return _full_eye(cx, cy, W, f)
    if et == "worried": return _full_eye(cx, cy, W, f, bar=True)
    if et == "slit":    return _slit_eye(cx, cy, W, f)
    if et == "shut":    return _shut_eye(cx, cy, W, f, **SHUT12)
    if et == "happy":   return _arc_eye(cx, cy, W, f)
    if et == "lol":     return _chevron(cx, cy, We, side), cy - 0.034*We
    if et == "cheek":   return _cheek_eye(cx, cy, We, 0.33)
    return _lid_eye(cx, cy, W, f, d=2*OVAL_RY, arc=0.0, T=0.0001) if et == "plain" else _oval_eye(cx, cy, We, 0)

def face_eyes(x, y, W, f, kind, rest_lid=0.0, ceil=None, blink=None):
    """both eyes and brows of a reaction, at the eye line (x, y). ceil = (left, right): how far over the eye centre the
    hat's brim leaves room on each side of the screen (head widths); None = no hat. blink: None | "half" | "shut" keeps
    this reaction's brows where they are and closes its eyes (the half blink leaves a 0.03 W slit under the lid).
    The near eye is drawn NEAR_K, the far one FAR_K (3/4 view); everything in his feature plum."""
    et, o, nb, fb = spec(kind, rest_lid)
    out, tops = "", {}
    es = es_of(kind)
    if et == "ring":
        rs, tops = ring_pair(x, y, W, f, **o)
        if blink is None: out += rs
    for side in (-1, 1):
        cx = x + side*es/2*W
        k = FAR_K if side == f else NEAR_K
        Wk = W*k
        if et == "ring":
            e, top = "", tops[side]
        else:
            e, top = _eye(et, cx, y, Wk, f, side, o)                  # the brows sit on the OPEN eye's top
        if blink == "shut":
            e = _shut_eye(cx, y, Wk, f, **SHUT15)[0]
        elif blink == "half":
            if et in ("worried", "full"): e = _lid_eye(cx, y + -0.005*Wk, Wk, f, d=HALF_DEPTH, g=0.0, L=0.20, rx=0.06, ry=0.085)[0]
            else: e = _lid_eye(cx, y, Wk, f, d=HALF_DEPTH, g=o.get("g", 1.0))[0]
        out += e
        c = None if ceil is None else y - (ceil[0] if side < 0 else ceil[1])*W
        b = fb if side == f else nb
        out += _brow_fit(cx, side, W, top, tuple(b[:5]) + ((b[5] or BROW_L)*k,), c)
    return out.replace(INK, FEAT_COL)

# reactions with their own blink frames (held long; the brows and mouth stay through the blink)
BLINK_KINDS = ["neutral", "unimpressed", "one_brow", "stern", "worried", "smirk", "angry", "suspicious", "smile", "oh", "bored"]
# reactions a talker can hold through a line (talk_<kind>_<state>: these eyes and brows with his talk mouths)
TALK_KINDS = ["one_brow", "unimpressed", "worried", "wow", "eyes_shut"]
CHIN_UP = 0.065                                                     # smug: the face slides up 0.065 W (the chef's chin-up)

# ---------------- his mouths, measured (wf3; study3/mouths) ----------------
# Every mouth is drawn in eye spacings (ES) from the centre of the eye marks (as his were measured: a lid eye's mark
# centre is the oval's column and the middle of lid + oval; a ring's is its centre; a closed line's its middle), and
# sits 0.03 ES toward the NEAR eye (his 02-16: 0.023-0.044). Shapes, his numbers (w, h, y = box centre below the eye
# marks, a = share of the height above the corner line, ends = thickness at 85 % of the half width / max, rot = degrees
# the far end is turned down, dx = extra shift toward the near eye):
#   neutral / stern  cop pill        1.07 x 0.20 at 0.69, a 0.40, ends 0.66
#   unimpressed      11 tiny lens    0.41 x 0.20 at 0.77, a 0.50, ends 0.57, a slight arch
#   slit / bored     05 long pill    1.29 x 0.22 at 0.87, a 0.45, ends 0.68
#   look_up          04 long pill    1.35 x 0.25 at 0.83, a 0.40, ends 0.63
#   angry            03 tiny almond  0.37 x 0.20 at 0.86, far end 13 deg down, 0.12 toward the near eye, ends 0.45
#   one_brow         chef f423       1.11 x 0.17 at 0.68, far end 3 deg down, pointed (08 hides it: moustache)
#   wow / stunned    02 closed bowl  0.44 x 0.19 at 0.90, flat top (a 0.17), round bottom
#   worried          dad (14 hides)  0.40 x 0.14 at 0.70, flat top (a 0.10)
#   eyes_shut / smug 12 almond       0.56 x 0.23 at 1.02 (very low), far end 9 deg down
#   alarmed          06 open almond  0.87 x 0.43 at 0.87, a 0.39, pointed corners, maroon inside
#   determined       13 open D       0.88 x 0.70 at 0.87, a 0.38, maroon inside
#   nervous          16 gritted grid 0.76 x 0.59 at 0.83, rounded box, 4 teeth x 2 rows
#   smirk            burglar         0.95 x 0.38 at 0.62, a thin hooked stroke (10 hides it: moustache)
#   laugh            07              2.0 wide (eyes 0.205 W apart), lens with a thick upper lip, one row of 4 teeth in
#                                    the middle, the lip lines crossing past the corners
#   big_laugh / lol  09              2.2 x 0.66 grin: smile-curved top, 4 upper teeth under a thin top band
#   content / smile  15              1.34 x 0.31 at 0.97: flat top, round bottom, a short strip of 3 small teeth
# Closed mouths are the eyes' plum (his cop: mouth #423543, eyes #3e323e). Open ones (h >= 0.26) are maroon inside with
# a plum rim 0.03 ES (his chef: fill #3f0e13, eyes #1b0e0c); no tongue. Teeth are the face's white.
OPEN_IN, OPEN_MID = "#5a2a35", "#4a2a36"
TEETH = "#fbf8f3"
MOUTH_DX = 0.03
MOUTH_DROP = 0.0     # a project can lower every mouth of one character (e.g. to make room for a moustache)
#            shape    w     h     y     a     ends  rot   sag    dx
MOUTHS = {
    "neutral":     ("lens", 1.07, 0.20, 0.69, 0.40, 0.66, 0.0, 0.0, 0.0),
    "stern":       ("lens", 1.07, 0.20, 0.69, 0.40, 0.66, 0.0, 0.0, 0.0),
    "unimpressed": ("lens", 0.41, 0.20, 0.77, 0.50, 0.57, 0.0, -0.03, 0.0),
    "slit":        ("lens", 1.29, 0.22, 0.87, 0.45, 0.68, 0.0, 0.0, 0.0),
    "bored":       ("lens", 1.29, 0.22, 0.87, 0.45, 0.68, 0.0, 0.0, 0.0),
    "look_up":     ("lens", 1.35, 0.25, 0.83, 0.40, 0.63, 0.0, 0.0, 0.0),
    "angry":       ("lens", 0.37, 0.20, 0.86, 0.50, 0.45, 21.0, 0.0, 0.12),
    "one_brow":    ("lens", 1.11, 0.17, 0.68, 0.47, 0.49, 4.0, 0.0, 0.0),
    "suspicious":  ("lens", 0.41, 0.20, 0.77, 0.50, 0.57, 6.0, 0.0, -0.10),   # 11's lens, slid to the facing side
    "wow":         ("lens", 0.44, 0.19, 0.90, 0.17, 0.49, 0.0, 0.0, 0.0),
    "stunned":     ("lens", 0.44, 0.19, 0.90, 0.17, 0.49, 0.0, 0.0, 0.0),
    "worried":     ("lens", 0.40, 0.14, 0.70, 0.10, 0.46, 0.0, 0.0, 0.0),
    "eyes_shut":   ("lens", 0.56, 0.23, 1.02, 0.50, 0.45, 12.0, 0.0, 0.0),
    "smug":        ("lens", 0.56, 0.23, 1.02, 0.50, 0.45, 12.0, 0.0, 0.0),
    "alarmed":     ("lens", 0.87, 0.43, 0.87, 0.39, 0.46, 0.0, 0.0, 0.0),
    "oh":          ("lens", 0.58, 0.40, 0.84, 0.39, 0.47, 0.0, 0.0, 0.0),    # 06's almond, rounder and smaller
    "determined":  ("lens", 0.88, 0.70, 0.87, 0.38, 0.45, 0.0, 0.0, 0.0),
    "scream":      ("lens", 0.95, 0.85, 0.95, 0.38, 0.45, 0.0, 0.0, 0.0),    # 13's D, taller
    "yell":        ("lens", 1.05, 0.62, 0.86, 0.36, 0.45, 0.0, 0.0, 0.0),
    "nervous":     ("grid", 0.76, 0.59, 0.83),
    "smirk":       ("smirk", 0.95, 0.38, 0.62),
    "laugh":       ("laugh07", 2.0, 0.68, 0.78),
    "giggle":      ("grin", 1.75, 0.55, 0.86),
    "big_laugh":   ("grin", 2.2, 0.66, 0.88),
    "lol":         ("grin", 2.2, 0.66, 0.88),
    "content":     ("smile15", 1.34, 0.31, 1.03),    # 15 is caught mid-blink: 0.97 under the closed line
    "blissful":    ("smile15", 1.34, 0.31, 1.03),    # = 1.03 under the open arcs (the line sits 0.06 lower)
    "smile":       ("smile15", 1.34, 0.31, 1.0),
    "happy":       ("smile15", 1.34, 0.31, 1.0),
    "grin":        ("smile15", 1.34, 0.31, 1.0),
}
# his laughing faces draw the closed eyes closer together (07: 0.203 W, 09: 0.22 W apart against 0.272 at rest)
ES_OF = {"laugh": 0.205, "big_laugh": 0.215, "lol": 0.215, "giggle": 0.22}
def es_of(kind): return ES_OF.get(kind, ES)

# his talking, the chef's quoted line measured every frame (study3/mouths/talk_his.png): four open drawings, the same
# for every talker; T0 is the held expression's own closed mouth. (shape w h a ends rot, top = where its top edge sits
# against the closed mouth's top: they open mostly downward)
#   1 T1 slightly open almond  1.23 x 0.30, top -0.05
#   2 T2 half open almond      1.26 x 0.46, top -0.10
#   3 T3 wide open round D     1.09 x 0.69, top -0.19
#   4 To narrow 'o'            0.97 x 0.39, top -0.07
TALK = {1: (1.23, 0.30, 0.40, 0.59, 3.0, -0.05), 2: (1.26, 0.46, 0.42, 0.52, 3.0, -0.10),
        3: (1.09, 0.69, 0.39, 0.45, 3.0, -0.19), 4: (0.97, 0.39, 0.39, 0.50, 4.0, -0.07)}
TALK_STATES = (0, 1, 2, 3, 4)

def _mark(kind, W, f):
    """(dx, dy) in head widths from the eye anchor (face x, eye line) to the middle of the two eye marks, measured like
    his (the near / far sizes average out)"""
    base = _split(kind)[0]
    et, o, _, _ = spec(base)
    if et == "lid":
        return f*o.get("g", 1.0)*GAZE_K*LID_LEN*W, (OVAL_RY - (o["d"] + LID_T)/2)*W
    if et == "ring": return 0.0, RING_DY*W
    if et == "shut": return 0.0, SHUT_Y*W
    if et in ("worried", "full"): return f*0.004*W, -0.005*W
    if et == "slit": return 0.0, (OVAL_RY - 0.005 - 0.0275)*W
    return 0.0, 0.0

def _lens_pts(cx, cy, E, f, w, h, a, ends, rot=0.0, sag=0.0, n=40):
    """his closed / open mouth outline: a lens w x h (ES = E px), a share of the height over the corner line, edge
    profile (4t(1-t))^p with p from `ends`; bbox centred on (cx, cy); the far end turned down rot degrees"""
    p = math.log(ends)/math.log(1 - 0.85**2); hw = w/2*E
    top = [(-hw + 2*hw*i/n, -a*h*E*(4*(i/n)*(1 - i/n))**p) for i in range(n + 1)]
    bot = [(-hw + 2*hw*i/n, (1 - a)*h*E*(4*(i/n)*(1 - i/n))**p) for i in range(n, -1, -1)]
    pts = top + bot[1:-1]
    ys = [q[1] for q in pts]; off = -(min(ys) + max(ys))/2
    th = math.radians(rot)*f; c, s = math.cos(th), math.sin(th)
    out = []
    for x, y in pts:
        y = y + off + sag*E*(1 - (x/hw)**2)
        out.append((cx + x*c - y*s, cy + x*s + y*c))
    return out

def _open_fill(E):
    gid = f"rmo{next(_ids)}"
    return (f'<defs><radialGradient id="{gid}" cx="50%" cy="58%" r="55%"><stop offset="0" stop-color="{OPEN_IN}"/>'
            f'<stop offset="0.75" stop-color="{OPEN_MID}"/><stop offset="1" stop-color="{FEAT_COL}"/></radialGradient></defs>', gid)

def _lens_svg(cx, cy, E, f, w, h, a, ends, rot=0.0, sag=0.0):
    d = poly(_lens_pts(cx, cy, E, f, w, h, a, ends, rot, sag))
    if h < 0.26:
        return f'<path d="{d}" fill="{FEAT_COL}"/>'
    defs, gid = _open_fill(E)
    return (defs + f'<path d="{d}" fill="url(#{gid})" stroke="{FEAT_COL}" stroke-width="{0.03*E:.2f}" '
            f'stroke-linejoin="round"/>')

GRID_RIM, GRID_LINE = 0.095, 0.068      # 16 at its own resolution: the cells are 0.32 light on average (ours 0.32)
def _grid_svg(cx, cy, E, w=0.76, h=0.59):
    """16: gritted teeth, a rounded box with a thick plum rim, white inside, one bite line and three tooth lines"""
    X, Y, Wd, Hd = cx - w/2*E, cy - h/2*E, w*E, h*E; t = GRID_RIM*E; lt = GRID_LINE*E
    s = (f'<rect x="{X+t/2:.2f}" y="{Y+t/2:.2f}" width="{Wd-t:.2f}" height="{Hd-t:.2f}" rx="{0.17*E:.2f}" fill="{TEETH}" '
         f'stroke="{FEAT_COL}" stroke-width="{t:.2f}"/>')
    s += f'<path d="M {X+t*0.6:.2f} {cy:.2f} L {X+Wd-t*0.6:.2f} {cy:.2f}" stroke="{FEAT_COL}" stroke-width="{lt:.2f}"/>'
    for q in (-0.25, 0.0, 0.25):
        xx = cx + q*(w - GRID_RIM)*E
        s += f'<path d="M {xx:.2f} {Y+t*0.6:.2f} L {xx:.2f} {Y+Hd-t*0.6:.2f}" stroke="{FEAT_COL}" stroke-width="{lt:.2f}"/>'
    return s

def _smirk_svg(cx, cy, E, f):
    """the burglar's smirk: a thin plum stroke (0.10 ES), a small curl at the near end, a shallow U, and a short
    detached tick rising at the far end"""
    P = lambda u, v: (cx + f*u*E, cy + v*E)
    a, b, c, d = P(-0.47, -0.07), P(-0.40, -0.17), P(-0.30, -0.10), P(-0.25, 0.0)
    e1, e2, e3 = P(-0.08, 0.20), P(0.16, 0.19), P(0.29, 0.03)
    t0, t1 = P(0.34, 0.0), P(0.47, -0.17)
    sw = 0.10*E
    return (f'<path d="M {a[0]:.2f} {a[1]:.2f} Q {b[0]:.2f} {b[1]:.2f} {c[0]:.2f} {c[1]:.2f} Q {d[0]:.2f} {d[1]:.2f} {d[0]:.2f} {d[1]:.2f} '
            f'C {e1[0]:.2f} {e1[1]:.2f} {e2[0]:.2f} {e2[1]:.2f} {e3[0]:.2f} {e3[1]:.2f}" stroke="{FEAT_COL}" stroke-width="{sw:.2f}" '
            f'stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
            f'<path d="M {t0[0]:.2f} {t0[1]:.2f} L {t1[0]:.2f} {t1[1]:.2f}" stroke="{FEAT_COL}" stroke-width="{sw*0.85:.2f}" '
            f'stroke-linecap="round" fill="none"/>')

# the railroad video's smirk (the user's crop): one short tapered stroke, blunt at the near-the-middle end, dipping
# a little and rising toward the facing side, where it thins to a point; sits a touch toward that side
SMIRK_STYLE = "burglar"
def _rail_smirk_svg(cx, cy, E, f):
    A, C, B = (-0.24, 0.02), (0.04, 0.10), (0.32, -0.13)
    n = 24; cl = []
    for i in range(n + 1):
        t = i/n; u = 1 - t
        cl.append((u*u*A[0] + 2*u*t*C[0] + t*t*B[0], u*u*A[1] + 2*u*t*C[1] + t*t*B[1]))
    ox = 0.12*E*f; cy -= 0.03*E
    left, right = [], []
    for i, (x, y) in enumerate(cl):
        t = i/n
        w = E*(0.056*(1 - t)**0.6 + 0.010 + 0.016*math.sin(math.pi*t))
        x0, y0 = cl[max(0, i - 1)]; x1, y1 = cl[min(n, i + 1)]
        dx, dy = (x1 - x0)*f, (y1 - y0); L = math.hypot(dx, dy) or 1
        nx, ny = -dy/L, dx/L
        X, Y = cx + ox + f*x*E, cy + y*E
        left.append((X + nx*w, Y + ny*w)); right.append((X - nx*w, Y - ny*w))
    a = cl[0]; X0, Y0 = cx + ox + f*a[0]*E, cy + a[1]*E
    return (f'<path d="{poly(left + right[::-1])}" fill="{FEAT_COL}"/>'
            f'<circle cx="{X0:.2f}" cy="{Y0:.2f}" r="{0.064*E:.2f}" fill="{FEAT_COL}"/>')

def _teeth_row(xs, top_fn, h_fn, E, gap):
    """a row of teeth: cells between the x edges xs (pairs), each from top_fn(x) down h_fn(x), white, square cut"""
    out = ""
    for x0, x1 in xs:
        pts = []
        for i in range(7):
            x = x0 + (x1 - x0)*i/6; pts.append((x, top_fn(x)))
        for i in range(6, -1, -1):
            x = x0 + (x1 - x0)*i/6; pts.append((x, top_fn(x) + h_fn(x)))
        out += f'<path d="{poly(pts)}" fill="{TEETH}"/>'
    return out

# a project can switch every toothy grin to the railroad video's drawing: a full row of big upper teeth filling most
# of the mouth, split by thin plum lines, a dark sliver under them (the user: our small square teeth read as baby teeth)
TEETH_STYLE = "small"
def _full_row(cx, E, hw, top, bot, n, frac, tick=0.55):
    """his railroad grins: white upper teeth fill most of the mouth (a thin dark sliver under them); the teeth are told
    apart only by short plum ticks hanging from the top edge, never full-height lines"""
    xs = [-hw + 2*hw*i/40 for i in range(41)]
    low = lambda x: top(x) + frac*(bot(x) - top(x))
    band = [(cx + x, top(x)) for x in xs] + [(cx + x, low(x)) for x in xs[::-1]]
    out = f'<path d="{poly(band)}" fill="{TEETH}"/>'
    for i in range(1, n):
        x = hw*(-1 + 2*i/n)*0.94
        y0, y1 = top(x), top(x) + tick*(low(x) - top(x))
        out += (f'<path d="M {cx + x:.2f} {y0:.2f} L {cx + x:.2f} {y1:.2f}" stroke="{FEAT_COL}" '
                f'stroke-width="{0.046*E:.2f}" stroke-linecap="round"/>')
    return out

def _full_grin(cx, cy, E, w, h, up_k, n, frac, tick=0.55):
    """the railroad grin: the top edge a smile curve (its ends up_k*h above the middle), the bottom deep and round,
    filled with a full row of big upper teeth"""
    hw = w/2*E; up = up_k*h*E
    yt = lambda x: cy - h/2*E + up*(1 - (x/hw)**2)
    yb = lambda x: cy - h/2*E + h*E*max(0.0, 1 - (x/hw)**2)**0.55
    xs = [-hw + 2*hw*i/40 for i in range(41)]
    outline = [(cx + x, yt(x)) for x in xs] + [(cx + x, yb(x)) for x in xs[::-1]]
    defs, gid = _open_fill(E)
    out = defs + f'<path d="{poly(outline)}" fill="url(#{gid})"/>'
    out += _full_row(cx, E, hw, yt, yb, n, frac, tick)
    out += (f'<path d="{poly(outline + outline[:1])}" fill="none" stroke="{FEAT_COL}" stroke-width="{0.07*E:.2f}" '
            f'stroke-linejoin="round"/>')
    return out

def _laugh07_svg(cx, cy, E, f, w=2.0, h=0.68):
    """07: a wide lens, the upper lip a thick plum band, one row of four teeth across the middle, a plum band under
    them; the upper lip's line runs on past each corner as a short tick (his crossing lip lines)"""
    hw = w/2*E; cy = cy - 0.10*h*E                                    # the box (0.40 h up, 0.60 down) centred on cy
    top = lambda x: cy - 0.40*h*E*max(0.0, 1 - (x/hw)**2)**0.62     # the lens edges about the corner line
    bot = lambda x: cy + 0.60*h*E*max(0.0, 1 - (x/hw)**2)**0.62
    n = 40; xs = [-hw + 2*hw*i/n for i in range(n + 1)]
    outline = [(cx + x, top(x)) for x in xs] + [(cx + x, bot(x)) for x in xs[::-1]]
    defs, gid = _open_fill(E)
    out = defs + (f'<path d="{poly(outline)}" fill="url(#{gid})" stroke="{FEAT_COL}" stroke-width="{0.06*E:.2f}" '
                  f'stroke-linejoin="round"/>')
    # the teeth: four cells, centres -0.6 -0.2 0.2 0.6 ES, 0.30 wide (outer 0.26), 0.08 apart, their tops 0.30 h under
    # the lens top in the middle, 0.18 ES tall
    cells = [(-0.75, -0.47), (-0.36, -0.06), (0.04, 0.36), (0.45, 0.73)]
    yt = lambda x: cy - 0.40*h*E + 0.45*h*E + 0.10*E*(x/hw)**2*(-1)
    hh = lambda x: 0.19*E*(1 - 0.25*(x/hw)**2)
    out += _teeth_row([(cx + a*E, cx + b*E) for a, b in cells], lambda x: yt(x - cx), lambda x: hh(x - cx), E, 0.08)
    # the crossing ticks at the corners (near end down, far end down-out)
    sw = 0.06*E
    for sgn, (u0, v0, u1, v1) in ((-1, (-0.70, 0.10, -0.76, 0.36)), (1, (0.78, -0.10, 1.08, 0.20))):
        out += (f'<path d="M {cx+f*u0*E:.2f} {cy+v0*E:.2f} L {cx+f*u1*E:.2f} {cy+v1*E:.2f}" stroke="{FEAT_COL}" '
                f'stroke-width="{sw:.2f}" stroke-linecap="round"/>')
    return out

def _grin_svg(cx, cy, E, f, w=2.2, h=0.66):
    """09: a wide grin, the top edge a smile curve (ends 0.15 ES above its middle), the bottom deep and round; four
    upper teeth hanging under a thin plum top band, dark below them"""
    hw = w/2*E; up = 0.16*h/0.66*E
    yt = lambda x: cy - h/2*E + up*(1 - (x/hw)**2)                     # top edge (box top = the corners)
    yb = lambda x: cy - h/2*E + h*E*max(0.0, 1 - (x/hw)**2)**0.55
    n = 40; xs = [-hw + 2*hw*i/n for i in range(n + 1)]
    outline = [(cx + x, yt(x)) for x in xs] + [(cx + x, yb(x)) for x in xs[::-1]]
    defs, gid = _open_fill(E)
    out = defs + (f'<path d="{poly(outline)}" fill="url(#{gid})" stroke="{FEAT_COL}" stroke-width="{0.06*E:.2f}" '
                  f'stroke-linejoin="round"/>')
    k = w/2.2
    cells = [(-0.70*k, -0.39*k), (-0.31*k, 0.0), (0.08*k, 0.39*k), (0.47*k, 0.78*k)]
    out += _teeth_row([(cx + a*E, cx + b*E) for a, b in cells], lambda x: yt(x - cx) + 0.075*E,
                      lambda x: 0.20*E*(h/0.66)*(1 - 0.35*((x - cx)/hw)**2), E, 0.08)
    return out

def _smile15_svg(cx, cy, E, f, w=1.34, h=0.31):
    """15: a flat-topped half moon, plum, with a short strip of three small teeth across its middle"""
    out = f'<path d="{poly(_lens_pts(cx, cy, E, f, w, h, 0.03, 0.50))}" fill="{FEAT_COL}"/>'
    t0 = cy - h/2*E + 0.105*E
    cells = [(-0.165, -0.065), (-0.045, 0.045), (0.065, 0.165)]
    out += _teeth_row([(cx + a*E, cx + b*E) for a, b in cells], lambda x: t0, lambda x: 0.07*E, E, 0.02)
    return out

def mouth_svg(kind, x, ye, W, f, es=None):
    """the mouth of a reaction, his drawing for it, placed from this face's eye marks (x, ye = the face point's x and
    the eye line)"""
    es = es or es_of(kind); E = es*W
    m = MOUTHS.get(kind) or MOUTHS["neutral"]
    mdx, mdy = _mark(kind, W, f)
    shp, w, h, y = m[:4]
    dx = m[8] if len(m) > 8 else 0.0
    cx = x + mdx - f*(MOUTH_DX + dx)*E; cy = ye + mdy + (y + MOUTH_DROP)*E
    if shp == "lens": return _lens_svg(cx, cy, E, f, w, h, *m[4:8])
    if shp == "grid": return _grid_svg(cx, cy, E, w, h)
    if shp == "smirk": return _rail_smirk_svg(cx, cy, E, f) if SMIRK_STYLE == "rail" else _smirk_svg(cx, cy, E, f)
    if TEETH_STYLE == "full" and shp in ("laugh07", "grin", "smile15"):
        # his boss's grin: a crescent about 0.4 W wide, its top a smile curve, teeth filling ~85 % of it
        if shp == "smile15": return _full_grin(cx, cy - 0.04*E, E, 1.42, 0.40, 0.42, 5, 0.86, 0.6)
        if shp == "laugh07": return _full_grin(cx, cy - 0.02*E, E, 1.62, 0.56, 0.30, 5, 0.80, 0.55)
        return _full_grin(cx, cy - 0.03*E, E, 1.70, 0.56, 0.34, 5, 0.80, 0.55)       # "anyone"'s big grin
    if shp == "laugh07": return _laugh07_svg(cx, cy, E, f, w, h)
    if shp == "grin": return _grin_svg(cx, cy, E, f, w, h)
    if shp == "smile15": return _smile15_svg(cx, cy, E, f, w, h)
    return ""

def talk_mouth_svg(kind, state, x, ye, W, f, rest="flat"):
    """talk drawing `state` (0 = the expression's own closed mouth, 1-4 his T1, T2, T3, To) for a talker holding
    `kind`; the open drawings hang from the closed mouth's top edge (his open mostly downward)"""
    if state == 0:
        if kind == "neutral" and rest == "smirk": return mouth_svg("smirk", x, ye, W, f)
        return mouth_svg(kind, x, ye, W, f)
    es = es_of(kind); E = es*W
    m = MOUTHS.get(kind) or MOUTHS["neutral"]
    mdx, mdy = _mark(kind, W, f)
    rtop = m[3] - m[2]/2 if m[0] == "lens" else 0.59
    rtop = min(0.72, max(0.55, rtop))
    w, h, a, ends, rot, dtop = TALK[state]
    cx = x + mdx - f*MOUTH_DX*E; cy = ye + mdy + (rtop + dtop + h/2 + MOUTH_DROP)*E
    return _lens_svg(cx, cy, E, f, w, h, a, ends, rot)

# ---------------- the reactions (the names the generator's library uses) ----------------
def rest_mouth(kind, x, y, W, f):
    """the character's resting mouth (blink / blink_half and talk_0 of a smirker): his pill, or the smirk"""
    return mouth_svg("smirk" if kind == "smirk" else "neutral", x, y, W, f)

def _split(kind):
    """'blink_half_stern' -> ('stern', 'half'); 'blink_neutral' -> ('neutral', 'shut'); 'blink' -> ('neutral', 'shut')
    with the resting mouth (the old blink)"""
    if kind == "blink": return "neutral", "shut", True
    if kind == "blink_half": return "neutral", "half", True
    if kind.startswith("blink_half_"): return kind[11:], "half", False
    if kind.startswith("blink_"): return kind[6:], "shut", False
    return kind, None, False

def face(kind, rest_lid=0.0, rest_tilt=0.0, mouth="flat", ceil=None):
    """a reaction as a face function. rest_lid / rest_tilt / mouth = the character's own resting lids, brows, mouth;
    ceil = the room under the hat (face_eyes). Kinds: the first library's names, his (one_brow, stern, slit, alarmed,
    look_up, worried, eyes_shut, determined, smug) and blink_<kind> / blink_half_<kind> (the held face's brows and
    mouth, his blinks never touch the mouth)."""
    base, blink, rest = _split(kind)
    def fn(x, y, W, H, s, f):
        ye = y + H*EYE_Y
        c = ceil
        if base == "smug":                                          # the chin goes up: the whole face slides up
            ye -= CHIN_UP*W
            if c is not None: c = (c[0] - CHIN_UP, c[1] - CHIN_UP)
        out = face_eyes(x, ye, W, f, base, rest_lid, c, blink)
        if rest: return out + rest_mouth(mouth, x, ye, W, f)
        return out + mouth_svg(base, x, ye, W, f)
    return fn

def expr_eyes(kind, rest_lid=0.0, rest_tilt=0.0, ceil=None):
    """a reaction's eyes and brows alone, for talk_face(): a talker keeps his expression through the line"""
    def fn(x, y, W, H, s, f):
        return face_eyes(x, y + H*EYE_Y, W, f, kind, rest_lid, ceil)
    fn.kind = kind
    return fn

def talk_eyes(rest_lid=0.0, rest_tilt=0.0, ceil=None):
    """the character's own resting eyes, for talk_face()"""
    return expr_eyes("neutral", rest_lid, rest_tilt, ceil)

# ---------------- glasses on the same eye line (accessories stay on in every reaction) ----------------
def glasses(x, y, W, H, s, f):
    """round wire glasses sized to these eyes: a ring per eye, a bridge, a faint glass tint"""
    ex, y = ES/2*W, y + H*EYE_Y
    r, th = 0.112*W, 0.022*W
    out = ""
    for side in (-1, 1):
        out += (f'<circle cx="{x+side*ex:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#ffffff" fill-opacity="0.10" '
                f'stroke="{INK}" stroke-width="{th:.1f}"/>')
    out += stroke(f"M {x-ex+r:.1f} {y-0.01*W:.1f} Q {x:.1f} {y-0.04*W:.1f} {x+ex-r:.1f} {y-0.01*W:.1f}", 1, th*0.9)
    return out

def sunglasses(x, y, W, H, s, f):
    """dark flat-topped lenses over these eyes, with a small shine"""
    ex, y = ES/2*W, y + H*EYE_Y
    hw, top, bot = 0.112*W, y - 0.088*W, y + 0.092*W
    out = ""
    for side in (-1, 1):
        cx = x + side*ex
        out += (f'<path d="M {cx-hw:.1f} {top:.1f} L {cx+hw:.1f} {top:.1f} Q {cx+hw*0.95:.1f} {bot:.1f} {cx:.1f} {bot:.1f} '
                f'Q {cx-hw*0.95:.1f} {bot:.1f} {cx-hw:.1f} {top:.1f} Z" fill="#141018" stroke="{INK}" stroke-width="{0.02*W:.1f}"/>')
        out += stroke(f"M {cx-hw*0.55:.1f} {top+0.025*W:.1f} L {cx-hw*0.15:.1f} {top+0.025*W:.1f}", 1, 0.016*W, "#ffffff")
    out += stroke(f"M {x-ex+hw:.1f} {top+0.02*W:.1f} Q {x:.1f} {top:.1f} {x+ex-hw:.1f} {top+0.02*W:.1f}", 1, 0.022*W)
    return out

def talk_face(eyes_fn, state, mouth="flat"):
    """a talk frame with the talker's held eyes and brows (expr_eyes / talk_eyes): state 0 = that expression's own
    closed mouth, 1-4 = his four open drawings T1, T2, T3, To (TALK)"""
    kind = getattr(eyes_fn, "kind", "neutral")
    def fn(x, y, W, H, s, f):
        return eyes_fn(x, y, W, H, s, f) + talk_mouth_svg(kind, state, x, y + H*EYE_Y, W, f, mouth)
    return fn

# ---------------- hair (no bald heads: the user's rule; older men get grey hair) ----------------
def _cubic(p0, c1, c2, p3, n=24):
    return [((1-t)**3*p0[0] + 3*(1-t)**2*t*c1[0] + 3*(1-t)*t*t*c2[0] + t**3*p3[0],
             (1-t)**3*p0[1] + 3*(1-t)**2*t*c1[1] + 3*(1-t)*t*t*c2[1] + t**3*p3[1]) for t in [k/n for k in range(n+1)]]

def hair(color, part=1, style=None, rise=0.0):
    """their hair, measured on the boss, the "Japan" guy and the office pair: a cap over the skull that comes DOWN the
    temples to about eye level, a hairline with character (a fringe sweeping diagonally from high on one side to low
    on the other, or two curtains splitting at a side part for the older men), and a few long parallel strand bands
    that follow the flow (lighter bands on dark hair, darker on grey). style: "sweep" | "part" | "bowl"
    (default: "part" for grey, "sweep" otherwise). part = +1 puts the high side / part on the facing side."""
    style = style or ("part" if color.lower() in ("#a39fae",) else "sweep")
    grey = style == "part"
    band = mix(color, INK, 0.30) if grey else mix(color, "#ffffff", 0.22)
    hi = mix(color, "#ffffff", 0.30)
    def draw(cx, hcy, W, H, s, f, hp):
        k = part*f                                                     # +1: high side / part on screen right
        P = lambda u, v: (cx + k*u*W, hcy + (v - rise*(1 - min(1.0, abs(u)/0.55)) if v < 0 else v)*H)   # rise lifts the hairline over the brows
        side_y = hcy + 0.02*H
        arc = [(cx + (x-cx)*1.04, hcy + (y-hcy)*1.04) for x, y in hp if y < side_y]
        arc.sort(key=lambda q: math.atan2(q[1]-(hcy+0.3*H), q[0]-cx))  # screen left end -> over the top -> right end
        L, Rt = arc[0], arc[-1]
        hi_end, lo_end = (Rt, L) if k > 0 else (L, Rt)               # ends on the high side and the low side
        if style == "part":
            A = P(0.10, -0.33)                                         # the part's point on the hairline
            edge = _cubic(hi_end, P(0.44, -0.16), P(0.20, -0.24), A) + _cubic(A, P(0.04, -0.20), P(-0.20, -0.20), lo_end)[1:]
            strands = [_cubic(P(0.11, -0.40 - 0.07*q), P(0.0, -0.30 - 0.07*q), P(-0.30, -0.27 - 0.06*q), P(-0.50, -0.06 - 0.10*q)) for q in range(3)]
            strands += [_cubic(P(0.13, -0.42 - 0.06*q), P(0.24, -0.33 - 0.06*q), P(0.40, -0.24 - 0.05*q), P(0.52, -0.08 - 0.08*q)) for q in range(2)]
        elif style == "bowl":
            edge = _cubic(hi_end, P(0.40, -0.28), P(-0.40, -0.28), lo_end)
            strands = [_cubic(P(0.42, -0.14 - 0.09*q), P(0.30, -0.36 - 0.08*q), P(-0.30, -0.36 - 0.08*q), P(-0.42, -0.14 - 0.09*q)) for q in range(3)]
        else:                                                          # sweep
            edge = _cubic(hi_end, P(0.40, -0.34), P(-0.06, -0.26), lo_end)
            strands = [_cubic(P(0.44, -0.18 - 0.08*q), P(0.34, -0.42 - 0.06*q), P(-0.10, -0.36 - 0.07*q), P(-0.48, -0.10 - 0.09*q)) for q in range(3)]
        if k < 0: edge = edge[::-1]
        shape = arc + (edge[::-1] if edge[0][0] < edge[-1][0] else edge)  # close the cap: right end back to the left end
        cid = f"rh{int(cx)}{int(hcy)}{int(W)}{abs(hash((color, style, part))) % 99999}"
        out = f'<path d="{poly(shape)}" fill="{color}"/>'
        out += f'<clipPath id="{cid}"><path d="{poly(shape)}"/></clipPath><g clip-path="url(#{cid})">'
        out += f'<ellipse cx="{cx+k*0.05*W:.1f}" cy="{hcy-0.40*H:.1f}" rx="{0.30*W:.1f}" ry="{0.07*H:.1f}" fill="{hi}" opacity="0.35"/>'
        for q, st in enumerate(strands):
            d = "M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in st)
            out += stroke(d, s, 3.4 if q % 2 == 0 else 2.6, band)
        out += '</g>' + ink_ring(shape, 8.5*s, 0.45)
        if style == "part":                                            # the part: an ink line from the crown to the point
            A = P(0.10, -0.33); C0 = P(0.16, -0.52)
            out += stroke(f"M {C0[0]:.1f} {C0[1]:.1f} Q {cx+k*0.11*W:.1f} {hcy-0.42*H:.1f} {A[0]:.1f} {A[1]:.1f}", s, 4.2)
        return out
    return draw

def hair_under(hat, color, part=1, style=None):
    """hair under a hat: the hair cap is drawn first, the hat over it, so the hair shows at the temples"""
    h = hair(color, part, style)
    def draw(cx, hcy, W, H, s, f, hp):
        return h(cx, hcy, W, H, s, f, hp) + hat(cx, hcy, W, H, s, f, hp)
    return draw

# the rage face borrows the angry face's mouth and spacing
# his purple boss ("my railroad."): gritted white teeth in a dark rounded box, a little wider than the eye gap
MOUTHS.setdefault("rage", ("grid", 0.84, 0.60, 0.88))
if "angry" in ES_OF: ES_OF.setdefault("rage", ES_OF["angry"])
