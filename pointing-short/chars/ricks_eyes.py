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
REST_LID = 0.30
# where the features sit, as fractions of the head height from the face point the cast script passes (head centre
# + 0.08 H). Theirs are spread over the head like an adult's: eyes on the head's middle line, mouth ~0.2 H below.
# Features bunched low on a big round head read as a baby face ("cute"), which is not their look.
EYE_Y, MOUTH_Y = -0.08, 0.13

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
    out += stroke(f"M {cx-rx*1.45:.1f} {ly:.1f} L {cx+rx*1.45:.1f} {ly:.1f}", 1, 0.026*W)
    return out, ly

def _brow(cx, top, W, side, tilt=0.0, lift=0.0, arch=0.016):
    """a short THICK bar over the eye, gently arched, level at rest. tilt < 0 drops the inner end onto the eye
    (angry, determined), tilt > 0 raises it (worried); lift raises the whole bar (happy, surprised, skeptical)"""
    hw = 0.056*W
    y = top - 0.040*W - lift*W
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
        if b: out += _brow(cx, top, We, side, *b)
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
        ANGRY, WORRY, UP, HIGH = (-1.1, -0.01), (0.9, 0.006), (0.0, 0.03), (0.0, 0.012)
        L = L if L > 0 else REST_LID
        if kind == "unimpressed": return eyes(x, y, W, f, "open", max(L, 0.45)) + _frown(mx, my, Wm, 0.042)
        if kind == "bored":       return eyes(x, y, W, f, "open", max(L, 0.55)) + _line(mx, my, Wm, 0.06)
        if kind == "smirk":       return eyes(x, y, W, f, "open", L, odd_brow=UP) + _smirk(mx, my, Wm, f)
        if kind == "suspicious":  return eyes(x, y, W, f, "open", max(L, 0.35), odd_brow=(-0.4, -0.01)) + _line(mx + f*0.02*W, my, Wm, 0.03)
        if kind == "oh":          return eyes(x, y, W, f, "open", 0, brows=HIGH) + _o(mx, my + 0.01*W, Wm)
        if kind == "stunned":     return eyes(x, y, W, f, "wide", brows=HIGH) + _o(mx, my + 0.012*W, Wm, 0.018, 0.03)
        if kind == "wow":         return eyes(x, y, W, f, "wide", brows=HIGH) + _open(mx, my - 0.01*W, Wm, 0.05, 0.07)
        if kind == "scream":      return eyes(x, y, W, f, "wide", brows=WORRY) + _tall(mx, my - 0.02*W, Wm, 0.045, 0.1)
        if kind == "yell":        return eyes(x, y, W, f, "open", 0.2, brows=ANGRY) + _open(mx, my - 0.015*W, Wm, 0.08, 0.08)
        if kind == "nervous":     return eyes(x, y, W, f, "lol", brows=(0.8, 0.024, 0.0)) + _grit(mx, my, Wm)
        if kind == "content":     return eyes(x, y, W, f, "happy") + _smile(mx, my, Wm, f)
        if kind == "giggle":      return eyes(x, y, W, f, "happy") + _open(mx, my - 0.005*W, Wm, 0.05, 0.04)
        if kind == "laugh":       return eyes(x, y, W, f, "happy") + _open(mx, my - 0.012*W, Wm, 0.085, 0.075)
        if kind == "big_laugh":   return eyes(x, y, W, f, "happy") + _open(mx, my - 0.02*W, Wm, 0.11, 0.10)
        if kind == "blissful":    return eyes(x, y, W, f, "happy") + _open(mx, my - 0.005*W, Wm, 0.055, 0.05)
        if kind == "lol":         return eyes(x, y, W, f, "lol") + _open(mx, my - 0.015*W, Wm, 0.08, 0.08)
        if kind == "angry":       return eyes(x, y, W, f, "open", 0.3, brows=ANGRY) + _frown(mx, my, Wm, 0.05)
        # the smile family, from calm to a full grin (closed mouths, no teeth): faces go neutral -> smile -> grin
        # through these, so a change reads as the face moving rather than a cut
        if kind == "neutral":     return eyes(x, y, W, f, "open", L) + _line(mx, my, Wm, 0.045)
        if kind == "smile":       return eyes(x, y, W, f, "open", L*0.6, brows=(0.0, 0.008)) + _wedge(mx, my, Wm, 0.07, 0.018, 0.014, 0.014)
        if kind == "happy":       return eyes(x, y, W, f, "open", 0, brows=(0.0, 0.022)) + _open(mx, my - 0.008*W, Wm, 0.075, 0.05)
        if kind == "grin":        return eyes(x, y, W, f, "cheek", 0.33, brows=(0.0, 0.016)) + _wedge(mx, my, Wm, 0.11, 0.034, 0.036, 0.036)
        if kind == "blink":       return eyes(x, y, W, f, "closed") + rest_mouth(mouth, mx, my, Wm, f)
        return eyes(x, y, W, f, "open", L) + rest_mouth(mouth, mx, my, Wm, f)      # "neutral"
    return fn

def talk_eyes(rest_lid=0.0, rest_tilt=0.0):
    """the character's own resting eyes, for talk_face()"""
    def fn(x, y, W, H, s, f):
        return eyes(x, y + H*EYE_Y, W, f, "open", rest_lid if rest_lid > 0 else REST_LID)
    return fn

# ---------------- glasses on the same eye line (accessories stay on in every reaction) ----------------
def glasses(x, y, W, H, s, f):
    """round wire glasses sized to these eyes: a ring per eye, a bridge, a faint glass tint"""
    ex, y = EX*W, y + H*EYE_Y
    r, th = 0.112*W, 0.022*W
    out = ""
    for side in (-1, 1):
        out += (f'<circle cx="{x+side*ex:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#ffffff" fill-opacity="0.10" '
                f'stroke="{INK}" stroke-width="{th:.1f}"/>')
    out += stroke(f"M {x-ex+r:.1f} {y-0.01*W:.1f} Q {x:.1f} {y-0.04*W:.1f} {x+ex-r:.1f} {y-0.01*W:.1f}", 1, th*0.9)
    return out

def sunglasses(x, y, W, H, s, f):
    """dark flat-topped lenses over these eyes, with a small shine"""
    ex, y = EX*W, y + H*EYE_Y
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
    """lip-flap frames with the character's own eyes: 0 closed (their resting mouth), 1 half open, 2 open"""
    def fn(x, y, W, H, s, f):
        my = y + H*MOUTH_Y; mx = x + f*0.01*W; Wm = W*MOUTH
        out = eyes_fn(x, y, W, H, s, f)
        if state == 0: return out + rest_mouth(mouth, mx, my, Wm, f)
        if state == 1: return out + f'<ellipse cx="{mx:.1f}" cy="{my+0.012*W:.1f}" rx="{0.045*Wm:.1f}" ry="{0.026*Wm:.1f}" fill="{DARK}"/>'
        return out + _open(mx, my - 0.012*W, Wm, 0.065, 0.065)
    return fn

# ---------------- hair (no bald heads: the user's rule; older men get grey hair) ----------------
def _cubic(p0, c1, c2, p3, n=24):
    return [((1-t)**3*p0[0] + 3*(1-t)**2*t*c1[0] + 3*(1-t)*t*t*c2[0] + t**3*p3[0],
             (1-t)**3*p0[1] + 3*(1-t)**2*t*c1[1] + 3*(1-t)*t*t*c2[1] + t**3*p3[1]) for t in [k/n for k in range(n+1)]]

def hair(color, part=1, style=None):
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
        P = lambda u, v: (cx + k*u*W, hcy + v*H)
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
