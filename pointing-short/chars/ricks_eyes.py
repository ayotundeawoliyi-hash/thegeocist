"""Rick's Clips faces.

Eyes (the user's rule: "rick clips ain't slanted, it's straight"): plain UPRIGHT solid ovals, about 0.06 x 0.10 of the
head width, about 0.12 head widths either side of the face centre, on the head's middle line. No lids and no brows at
rest. A lid, when there is one (bored, unimpressed), is a straight horizontal line. A brow appears only for a feeling
(angry or determined: a straight bar dropping onto the eye; worried; a raised skeptical brow) and is always a straight bar.
Happy closes the eyes into small arcs; shock opens them into white rings with a pupil; strain is > <.
Mouths are small filled dark shapes: a flat dash, a small frown, a smirk, an "o", an open D with a tongue.
Features sit like an adult's (eyes mid-head, mouth well below): bunched low they read as a baby face, "cute".

Every function has the generator's face signature (x, y, W, H, s, f): face point, head width/height, scale, facing.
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
def _oval_eye(cx, cy, W, lid=0.0):
    """a plain upright solid oval (no slant, no lid at rest). lid > 0 = a STRAIGHT horizontal lid line across the
    eye, the oval cut off above it (0.45 unimpressed, 0.55 bored)"""
    rx, ry = 0.034*W, 0.058*W
    if lid <= 0:
        return f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{INK}"/>', cy - ry
    ly = cy - ry + lid*2*ry
    cid = f"rce{next(_ids)}"
    out = (f'<clipPath id="{cid}"><rect x="{cx-rx*2:.1f}" y="{ly:.1f}" width="{rx*4:.1f}" height="{ry*3:.1f}"/></clipPath>'
           f'<ellipse clip-path="url(#{cid})" cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{INK}"/>')
    out += stroke(f"M {cx-rx*1.55:.1f} {ly:.1f} L {cx+rx*1.55:.1f} {ly:.1f}", 1, 0.02*W)
    return out, ly

def _brow(cx, top, W, side, tilt=0.0, lift=0.0):
    """a STRAIGHT bar just over the eye. tilt < 0 drops the inner end onto the eye (angry, determined),
    tilt > 0 raises it (worried); lift raises the whole bar (surprised, skeptical)"""
    hw = 0.048*W
    y = top - 0.028*W - lift*W
    yi, yo = y - tilt*0.03*W, y + tilt*0.03*W
    return stroke(f"M {cx-side*hw:.1f} {yi:.1f} L {cx+side*hw:.1f} {yo:.1f}", 1, 0.024*W)

def _happy(cx, cy, W):
    hw = 0.048*W
    return (f'<path d="M {cx-hw:.1f} {cy+0.01*W:.1f} Q {cx:.1f} {cy-0.055*W:.1f} {cx+hw:.1f} {cy+0.01*W:.1f}" '
            f'stroke="{INK}" stroke-width="{0.024*W:.1f}" stroke-linecap="round" fill="none"/>')

def _wide(cx, cy, W, f):
    r = 0.066*W
    return (f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="{0.018*W:.1f}"/>'
            f'<circle cx="{cx+f*0.018*W:.1f}" cy="{cy+0.006*W:.1f}" r="{0.024*W:.1f}" fill="{INK}"/>')

def _chevron(cx, cy, W, side):
    a, b = 0.045*W, 0.034*W
    return stroke(f"M {cx-side*a:.1f} {cy-b:.1f} L {cx+side*a*0.6:.1f} {cy:.1f} L {cx-side*a:.1f} {cy+b:.1f}", 1, 0.022*W)

def _closed(cx, cy, W):
    hw = 0.045*W
    return stroke(f"M {cx-hw:.1f} {cy:.1f} L {cx+hw:.1f} {cy:.1f}", 1, 0.022*W)

# ---------------- eyes + brows ----------------
def eyes(x, y, W, f, state="open", lid=0.0, brows=None, odd_brow=None):
    """both eyes. state: open | happy | wide | lol | closed. No brows unless asked: brows = (tilt, lift) for both,
    odd_brow = (tilt, lift) for the facing-side brow alone (a raised skeptical brow)."""
    ex, out = 0.12*W, ""
    for side in (-1, 1):
        cx = x + side*ex
        if state == "open":
            e, top = _oval_eye(cx, y, W, lid)
        elif state == "happy":
            e, top = _happy(cx, y, W), y - 0.045*W
        elif state == "wide":
            e, top = _wide(cx, y, W, f), y - 0.066*W
        elif state == "lol":
            e, top = _chevron(cx, y, W, side), y - 0.034*W
        else:
            e, top = _closed(cx, y, W), y - 0.02*W
        out += e
        b = odd_brow if (odd_brow and side == f) else brows
        if b: out += _brow(cx, top, W, side, *b)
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
        L = rest_lid
        ANGRY, WORRY, UP = (-0.9, 0.0), (0.9, 0.01), (0.0, 0.045)
        if kind == "unimpressed": return eyes(x, y, W, f, "open", max(L, 0.45)) + _frown(mx, my, Wm, 0.042)
        if kind == "bored":       return eyes(x, y, W, f, "open", max(L, 0.55)) + _line(mx, my, Wm, 0.06)
        if kind == "smirk":       return eyes(x, y, W, f, "open", L, odd_brow=UP) + _smirk(mx, my, Wm, f)
        if kind == "suspicious":  return eyes(x, y, W, f, "open", max(L, 0.35), odd_brow=(-0.4, -0.01)) + _line(mx + f*0.02*W, my, Wm, 0.03)
        if kind == "oh":          return eyes(x, y, W, f, "open", 0) + _o(mx, my + 0.01*W, Wm)
        if kind == "stunned":     return eyes(x, y, W, f, "wide") + _o(mx, my + 0.012*W, Wm, 0.018, 0.03)
        if kind == "wow":         return eyes(x, y, W, f, "wide") + _open(mx, my - 0.01*W, Wm, 0.05, 0.07)
        if kind == "scream":      return eyes(x, y, W, f, "wide", brows=WORRY) + _tall(mx, my - 0.02*W, Wm, 0.045, 0.1)
        if kind == "yell":        return eyes(x, y, W, f, "open", 0, brows=ANGRY) + _open(mx, my - 0.015*W, Wm, 0.08, 0.08)
        if kind == "nervous":     return eyes(x, y, W, f, "lol") + _grit(mx, my, Wm)
        if kind == "content":     return eyes(x, y, W, f, "happy") + _smile(mx, my, Wm, f)
        if kind == "giggle":      return eyes(x, y, W, f, "happy") + _open(mx, my - 0.005*W, Wm, 0.05, 0.04)
        if kind == "laugh":       return eyes(x, y, W, f, "happy") + _open(mx, my - 0.012*W, Wm, 0.07, 0.065)
        if kind == "big_laugh":   return eyes(x, y, W, f, "happy") + _open(mx, my - 0.02*W, Wm, 0.09, 0.09)
        if kind == "blissful":    return eyes(x, y, W, f, "happy") + _open(mx, my - 0.005*W, Wm, 0.055, 0.05)
        if kind == "lol":         return eyes(x, y, W, f, "lol") + _open(mx, my - 0.015*W, Wm, 0.08, 0.08)
        if kind == "angry":       return eyes(x, y, W, f, "open", 0, brows=ANGRY) + _frown(mx, my, Wm, 0.05)
        if kind == "blink":       return eyes(x, y, W, f, "closed") + rest_mouth(mouth, mx, my, Wm, f)
        return eyes(x, y, W, f, "open", L) + rest_mouth(mouth, mx, my, Wm, f)      # "neutral"
    return fn

def talk_eyes(rest_lid=0.0, rest_tilt=0.0):
    """the character's own resting eyes, for talk_face()"""
    def fn(x, y, W, H, s, f):
        return eyes(x, y + H*EYE_Y, W, f, "open", rest_lid)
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
