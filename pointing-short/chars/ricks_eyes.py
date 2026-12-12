"""Rick's Clips faces, measured from "The Job Nobody Wants in Japan" (the user's reference upload).

Their eyes are not the generator's small round dots. Each eye is:
  - a solid dark OVAL, taller than wide (about 0.07 x 0.13 of the head width), no white highlight;
  - with a thick flat LID line across its top, wider than the eye, which cuts the top of the oval off
    (a lower lid = sleepier, more unimpressed);
  - under a separate thick BROW dash with rounded ends, about a tenth of the head width above the lid.
Eye centres sit about 0.125 head widths either side of the face centre.
Happy faces close the eyes into thick upside-down U arcs; shock opens them into white rings with a small pupil.
Mouths are small: a dark crescent smile, a flat line, a small "o", or an open D with a tongue (never teeth).

Every function has the generator's face signature (x, y, W, H, s, f): face centre, head width/height, scale, facing.
Sizes are fractions of the head width W, so they hold at any scale.
"""
import itertools
import make_characters as M
from make_characters import INK, stroke

DARK, TONGUE = M.DARK, M.TONGUE
_ids = itertools.count()
# measured on their close-ups against our head width W: their eyes, brows and mouths are ~1.4x the first pass
FEAT, MOUTH = 1.4, 1.35
# where the features sit, as fractions of the head height from the face point the cast script passes (head centre
# + 0.08 H). Theirs are spread over the head like an adult's: eyes on the head's middle line, mouth ~0.2 H below.
# Features bunched low on a big round head read as a baby face ("cute"), which is not their look.
EYE_Y, MOUTH_Y = -0.08, 0.13

# ---------------- parts ----------------
def _oval_eye(cx, cy, W, lid, side=1):
    """solid oval hanging under a thick lid line; lid 0 = wide awake (lid on top of the oval), 0.3 = their usual
    half-lidded look (a "D" hanging from the lid), 0.6 = bored. The lid reaches further out than in, and its outer end
    dips a little, as in their close-ups."""
    rx, ry = 0.038*W, 0.066*W
    ly = cy - ry*0.62 + lid*2*ry*0.75            # lid line height (at the eye centre)
    xi, xo = cx - side*0.062*W, cx + side*0.088*W
    yi, yo = ly - 0.004*W, ly + 0.014*W
    cid = f"rce{next(_ids)}"
    clip = f"M {cx-rx*2:.1f} {ly + (yi-ly)*(side>0) + (yo-ly)*(side<0):.1f} L {cx+rx*2:.1f} {ly + (yo-ly)*(side>0) + (yi-ly)*(side<0):.1f} L {cx+rx*2:.1f} {cy+ry*2:.1f} L {cx-rx*2:.1f} {cy+ry*2:.1f} Z"
    out = (f'<clipPath id="{cid}"><path d="{clip}"/></clipPath>'
           f'<ellipse clip-path="url(#{cid})" cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{INK}"/>')
    out += (f'<path d="M {xi:.1f} {yi:.1f} Q {cx:.1f} {ly-0.008*W:.1f} {xo:.1f} {yo:.1f}" '
            f'stroke="{INK}" stroke-width="{0.032*W:.1f}" stroke-linecap="round" fill="none"/>')
    return out, ly

def _brow(cx, y, W, side, tilt=0.0, lift=0.0, arch=0.010):
    """thick dash with rounded ends; tilt > 0 raises the inner end (worried), < 0 lowers it (angry)"""
    hw, th = 0.062*W, 0.036*W
    yi = y - lift*W - tilt*0.034*W            # inner end (towards the nose)
    yo = y - lift*W + tilt*0.034*W            # outer end
    xi, xo = cx - side*hw, cx + side*hw
    return (f'<path d="M {xi:.1f} {yi:.1f} Q {cx:.1f} {(yi+yo)/2-arch*W:.1f} {xo:.1f} {yo:.1f}" stroke="{INK}" '
            f'stroke-width="{th:.1f}" stroke-linecap="round" fill="none"/>')

def _happy(cx, cy, W):
    hw = 0.06*W
    return (f'<path d="M {cx-hw:.1f} {cy+0.014*W:.1f} Q {cx:.1f} {cy-0.068*W:.1f} {cx+hw:.1f} {cy+0.012*W:.1f}" '
            f'stroke="{INK}" stroke-width="{0.031*W:.1f}" stroke-linecap="round" fill="none"/>')

def _wide(cx, cy, W, f):
    r = 0.064*W
    return (f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="{0.02*W:.1f}"/>'
            f'<circle cx="{cx+f*0.006*W:.1f}" cy="{cy:.1f}" r="{0.019*W:.1f}" fill="{INK}"/>')

def _chevron(cx, cy, W, side):
    a, b = 0.045*W, 0.03*W
    return stroke(f"M {cx-side*a:.1f} {cy-b:.1f} L {cx+side*a*0.6:.1f} {cy:.1f} L {cx-side*a:.1f} {cy+b:.1f}", 1, 0.026*W)

def _closed(cx, cy, W):
    hw = 0.062*W
    return (f'<path d="M {cx-hw:.1f} {cy:.1f} Q {cx:.1f} {cy+0.02*W:.1f} {cx+hw:.1f} {cy:.1f}" stroke="{INK}" '
            f'stroke-width="{0.026*W:.1f}" stroke-linecap="round" fill="none"/>')

# ---------------- eyes + brows ----------------
def eyes(x, y, W, f, state="open", lid=0.0, brow_tilt=0.0, brow_lift=0.0, odd_brow=None):
    """both eyes and brows. state: open | happy | wide | lol | closed. odd_brow = (tilt, lift) for the facing-side brow
    (a raised skeptical brow)."""
    ex, out = 0.125*W, ""
    W = W*FEAT                     # feature size (spacing above stays on the true head width)
    for side in (-1, 1):
        cx = x + side*ex
        if state == "open":
            e, ly = _oval_eye(cx, y, W, lid, side)
        elif state == "happy":
            e, ly = _happy(cx, y, W), y - 0.05*W
        elif state == "wide":
            e, ly = _wide(cx, y, W, f), y - 0.06*W
        elif state == "lol":
            e, ly = _chevron(cx, y, W, side), y - 0.04*W
        else:
            e, ly = _closed(cx, y + 0.01*W, W), y - 0.035*W
        out += e
        t, l = (odd_brow if (odd_brow and side == f) else (brow_tilt, brow_lift))
        out += _brow(cx, ly - 0.10*W, W, side, t, l)
    return out

# ---------------- mouths ----------------
def _wedge(x, y, W, hw, thick, lift_l, lift_r, frown=False):
    """their mouth: a FILLED dark crescent, thick in the middle, tapering to round ends. lift_* raise each end
    (a smirk lifts one); frown flips it"""
    k = -1 if frown else 1
    yl, yr = y - k*lift_l*W, y - k*lift_r*W
    top = y + k*thick*W*0.35; bot = y + k*thick*W*1.75
    return (f'<path d="M {x-hw*W:.1f} {yl:.1f} Q {x:.1f} {top:.1f} {x+hw*W:.1f} {yr:.1f} Q {x:.1f} {bot:.1f} {x-hw*W:.1f} {yl:.1f} Z" '
            f'fill="{DARK}" stroke="{DARK}" stroke-width="{0.014*W:.1f}" stroke-linejoin="round"/>')

def _smile(x, y, W, f, w=0.075, depth=0.022):
    return _wedge(x, y, W, w, max(depth, 0.022), 0.014, 0.014)

def _line(x, y, W, w=0.05, tilt=0.0):
    """a short flat mouth: a thick dash, slightly frowning"""
    return _wedge(x, y + 0.004*W, W, w, 0.012, -0.002 + tilt, -0.002 - tilt, frown=True)

def _smirk(x, y, W, f):
    """lopsided: the facing-side end curls up thick, the other end stays low and thin"""
    return (_wedge(x + f*0.012*W, y, W, 0.065, 0.024, 0.03 if f < 0 else -0.004, 0.03 if f > 0 else -0.004))

def _frown(x, y, W, w=0.05):
    return _wedge(x, y + 0.012*W, W, w, 0.02, -0.006, -0.006, frown=True)

def _grit(x, y, W, w=0.085, h=0.05):
    """gritted teeth for strain: a white bar, inked, with one bite line and a few tooth lines"""
    out = (f'<rect x="{x-w*W:.1f}" y="{y-h*W*0.5:.1f}" width="{2*w*W:.1f}" height="{h*W:.1f}" rx="{h*W*0.45:.1f}" '
           f'fill="#ffffff" stroke="{INK}" stroke-width="{0.016*W:.1f}"/>')
    out += stroke(f"M {x-w*W*0.92:.1f} {y:.1f} L {x+w*W*0.92:.1f} {y:.1f}", 1, 0.009*W)
    for k in (-0.5, 0, 0.5):
        out += stroke(f"M {x+k*w*W:.1f} {y-h*W*0.45:.1f} L {x+k*w*W:.1f} {y+h*W*0.45:.1f}", 1, 0.009*W)
    return out

def _o(x, y, W, rx=0.022, ry=0.026):
    return f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx*W:.1f}" ry="{ry*W:.1f}" fill="{DARK}"/>'

def _open(x, y, W, w=0.075, h=0.07, tongue=True):
    """an open D-shaped mouth (flat top, round bottom), a tongue at the bottom; no teeth"""
    hw, hh = w*W, h*W
    out = (f'<path d="M {x-hw:.1f} {y:.1f} Q {x:.1f} {y-0.012*W:.1f} {x+hw:.1f} {y:.1f} '
           f'Q {x+hw*0.9:.1f} {y+hh*1.1:.1f} {x:.1f} {y+hh:.1f} Q {x-hw*0.9:.1f} {y+hh*1.1:.1f} {x-hw:.1f} {y:.1f} Z" fill="{DARK}"/>')
    if tongue:
        out += f'<ellipse cx="{x:.1f}" cy="{y+hh*0.78:.1f}" rx="{hw*0.55:.1f}" ry="{hh*0.26:.1f}" fill="{TONGUE}"/>'
    return out

def _tall(x, y, W, w=0.04, h=0.075):
    return (f'<ellipse cx="{x:.1f}" cy="{y+h*W*0.45:.1f}" rx="{w*W:.1f}" ry="{h*W*0.6:.1f}" fill="{DARK}"/>'
            f'<ellipse cx="{x:.1f}" cy="{y+h*W*0.8:.1f}" rx="{w*W*0.6:.1f}" ry="{h*W*0.2:.1f}" fill="{TONGUE}"/>')

def _wavy(x, y, W):
    hw = 0.06*W; d = f"M {x-hw:.1f} {y:.1f}"
    for k in range(4):
        x1 = x - hw + (k+0.5)*hw/2; x2 = x - hw + (k+1)*hw/2
        d += f" Q {x1:.1f} {y+(0.014 if k % 2 else -0.014)*W:.1f} {x2:.1f} {y:.1f}"
    return stroke(d, 1, 0.016*W, DARK)

# ---------------- the reactions (the names the generator's library uses) ----------------
def rest_mouth(kind, x, y, W, f):
    """the resting mouth: deadpan by default (their adults rarely smile at rest)"""
    if kind == "smirk": return _smirk(x, y, W, f)
    if kind == "frown": return _frown(x, y, W, 0.05)
    return _line(x, y, W, 0.055)

def face(kind, rest_lid=0.0, rest_tilt=0.0, mouth="flat"):
    """a reaction as a face function. rest_lid / rest_tilt / mouth = the character's own resting lids, brows, mouth."""
    def fn(x, y, W, H, s, f):
        my = y + H*MOUTH_Y; mx = x + f*0.01*W; y = y + H*EYE_Y
        Wm = W*MOUTH
        L, T = rest_lid, rest_tilt
        if kind == "unimpressed": return eyes(x, y, W, f, "open", max(L, 0.45), T - 0.2) + _frown(mx + f*0.01*W, my, Wm, 0.042)
        if kind == "bored":       return eyes(x, y, W, f, "open", max(L, 0.58), 0.0, -0.01) + _line(mx, my, Wm, 0.06)
        if kind == "smirk":       return eyes(x, y, W, f, "open", max(L, 0.3), T, 0, odd_brow=(-0.3, 0.025)) + _smirk(mx, my, Wm, f)
        if kind == "suspicious":  return eyes(x, y, W, f, "open", max(L, 0.52), -0.5, -0.01, odd_brow=(0.1, 0.03)) + _line(mx + f*0.02*W, my, Wm, 0.03)
        if kind == "oh":          return eyes(x, y, W, f, "open", 0.0, 0.2, 0.02) + _o(mx, my + 0.01*W, Wm)
        if kind == "stunned":     return eyes(x, y, W, f, "wide", 0, 0.1, 0.035) + _o(mx, my + 0.012*W, Wm, 0.018, 0.03)
        if kind == "wow":         return eyes(x, y, W, f, "wide", 0, 0.2, 0.035) + _open(mx, my - 0.01*W, Wm, 0.05, 0.07)
        if kind == "scream":      return eyes(x, y, W, f, "wide", 0, 0.8, 0.03) + _tall(mx, my - 0.02*W, Wm, 0.045, 0.1)
        if kind == "yell":        return eyes(x, y, W, f, "open", max(L, 0.15), -0.8, 0.0) + _open(mx, my - 0.015*W, Wm, 0.08, 0.08)
        if kind == "nervous":     return eyes(x, y, W, f, "lol", 0, 0.6, 0.01) + _grit(mx, my, Wm)
        if kind == "content":     return eyes(x, y, W, f, "happy", 0, 0.0, 0.01) + _smile(mx, my, Wm, f)
        if kind == "giggle":      return eyes(x, y, W, f, "happy", 0, 0.2, 0.015) + _open(mx, my - 0.005*W, Wm, 0.05, 0.04)
        if kind == "laugh":       return eyes(x, y, W, f, "happy", 0, 0.1, 0.02) + _open(mx, my - 0.012*W, Wm, 0.07, 0.065)
        if kind == "big_laugh":   return eyes(x, y, W, f, "happy", 0, 0.2, 0.03) + _open(mx, my - 0.02*W, Wm, 0.09, 0.09)
        if kind == "blissful":    return eyes(x, y, W, f, "happy", 0, 0.3, 0.035) + _open(mx, my - 0.005*W, Wm, 0.055, 0.05)
        if kind == "lol":         return eyes(x, y, W, f, "lol", 0, 0.2, 0.02) + _open(mx, my - 0.015*W, Wm, 0.08, 0.08)
        if kind == "blink":       return eyes(x, y, W, f, "closed", 0, T) + rest_mouth(mouth, mx, my, Wm, f)
        return eyes(x, y, W, f, "open", L, T) + rest_mouth(mouth, mx, my, Wm, f)      # "neutral"
    return fn

def talk_eyes(rest_lid=0.0, rest_tilt=0.0):
    """the character's own resting eyes, for talk_face()"""
    def fn(x, y, W, H, s, f):
        return eyes(x, y + H*EYE_Y, W, f, "open", rest_lid, rest_tilt)
    return fn

# ---------------- glasses on the same eye line (accessories stay on in every reaction) ----------------
def glasses(x, y, W, H, s, f):
    """round wire glasses sized to these eyes: a ring per eye, a bridge, a faint glass tint"""
    ex, y = 0.125*W, y + H*EYE_Y
    r, th = 0.098*W, 0.022*W
    out = ""
    for side in (-1, 1):
        out += (f'<circle cx="{x+side*ex:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#ffffff" fill-opacity="0.10" '
                f'stroke="{INK}" stroke-width="{th:.1f}"/>')
    out += stroke(f"M {x-ex+r:.1f} {y-0.01*W:.1f} Q {x:.1f} {y-0.04*W:.1f} {x+ex-r:.1f} {y-0.01*W:.1f}", 1, th*0.9)
    return out

def sunglasses(x, y, W, H, s, f):
    """dark flat-topped lenses over these eyes, with a small shine"""
    ex, y = 0.125*W, y + H*EYE_Y
    hw, top, bot = 0.105*W, y - 0.07*W, y + 0.075*W
    out = ""
    for side in (-1, 1):
        cx = x + side*ex
        out += (f'<path d="M {cx-hw:.1f} {top:.1f} L {cx+hw:.1f} {top:.1f} Q {cx+hw*0.95:.1f} {bot:.1f} {cx:.1f} {bot:.1f} '
                f'Q {cx-hw*0.95:.1f} {bot:.1f} {cx-hw:.1f} {top:.1f} Z" fill="#141018" stroke="{INK}" stroke-width="{0.02*W:.1f}"/>')
        out += stroke(f"M {cx-hw*0.55:.1f} {top+0.025*W:.1f} L {cx-hw*0.15:.1f} {top+0.025*W:.1f}", 1, 0.016*W, "#ffffff")
    out += stroke(f"M {x-ex+hw:.1f} {top+0.02*W:.1f} Q {x:.1f} {top:.1f} {x+ex-hw:.1f} {top+0.02*W:.1f}", 1, 0.022*W)
    return out

def talk_face(eyes_fn, state, mouth="flat"):
    """lip-flap frames with the character's own eyes: 0 closed (their resting mouth), 1 half open, 2 open"""
    def fn(x, y, W, H, s, f):
        my = y + H*MOUTH_Y; mx = x + f*0.01*W; Wm = W*MOUTH
        out = eyes_fn(x, y, W, H, s, f)
        if state == 0: return out + rest_mouth(mouth, mx, my, Wm, f)
        if state == 1: return out + f'<ellipse cx="{mx:.1f}" cy="{my+0.012*W:.1f}" rx="{0.045*Wm:.1f}" ry="{0.026*Wm:.1f}" fill="{DARK}"/>'
        return out + _open(mx, my - 0.012*W, Wm, 0.065, 0.065)
    return fn
