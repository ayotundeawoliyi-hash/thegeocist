"""Cast for "The Packages Nobody Ordered", drawn with the steamboat generator (make_steam.py, imported unchanged)
in Rick's Clips' look: white bean heads, plum ink, barrel torsos, arms from the shoulder, round ball hands, thin stick
legs with check-mark feet, Rick's eyes and brows on every face, hair on everyone, no glasses, men only, nothing over
the face.

Cast:
  dad      the hero: orange button shirt, messy brown hair, round worried eyes. Gets the boxes, calls the police,
           keeps watch at night (dadpj: the same man in striped pajamas, with a flashlight).
  son      his little boy: red tee, spiky dark hair.
  cop      the officer who shrugs: Rick-style police shirt (pockets drawn in navy lines, gold star, black belt).
           copcap: the same with a police cap, if the no-hats rule is lifted for him.
  mail     the mailman: light blue shirt, satchel on a strap, a box in his hands.
  seller   the man behind it all: dark green hoodie over a grey top, scruffy black hair, a smug smirk, a laptop.
Run:  python3 make_packages.py [lineup | ids...]  ->  sprites/*.png + sprites.json (+ lineup.png)
"""
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, "/home/user/thegeocist/steamboat-short/chars")
import make_steam as MS
from make_steam import MO, M, C, R, HT, SD, INK, mix, poly, catmull
sys.path.insert(0, "/home/user/thegeocist/oranges-short/chars")
import cop_study as CS

MO.OUT = f"{HERE}/sprites"
MO.MANIFEST = f"{HERE}/sprites.json"
S = MO.S
DOWN = MO.DOWN

MO.POSE.update({
    "box":   (((0.56, 0.46), (0.40, 0.62)), ((0.56, 0.46), (0.40, 0.62))),        # a parcel held in both hands at the belly
    "box_up": (((0.60, 0.36), (0.44, 0.40)), ((0.60, 0.36), (0.44, 0.40))),       # the parcel lifted to look at it
    "call":  (DOWN, ((0.70, 0.30), (0.62, -0.06))),                              # phone at the ear, beside the head
    "flash": (DOWN, ((0.62, 0.36), (0.86, 0.30))),                               # a flashlight pointed ahead
    "laptop": (((0.50, 0.55), (0.30, 0.70)), ((0.50, 0.55), (0.30, 0.70))),      # typing on a laptop held low
})

def box_svg(x, y, s, w=118, h=84, tilt=0.0):
    """a cardboard parcel: a front face and a lit top, a brown tape strip over both, a white shipping label with a
    barcode and address lines"""
    W_, H_ = w*s, h*s; d = 26*s
    x0, y0 = x - W_/2, y - H_/2
    out = f'<g transform="rotate({tilt:.1f} {x:.1f} {y:.1f})">'
    top = [(x0, y0), (x0 + d*0.7, y0 - d*0.6), (x0 + W_ + d*0.7, y0 - d*0.6), (x0 + W_, y0)]
    side = [(x0 + W_, y0), (x0 + W_ + d*0.7, y0 - d*0.6), (x0 + W_ + d*0.7, y0 + H_ - d*0.6), (x0 + W_, y0 + H_)]
    out += f'<path d="{poly(top)} Z" fill="#e2b27a" stroke="{INK}" stroke-width="{4*s:.1f}" stroke-linejoin="round"/>'
    out += f'<path d="{poly(side)} Z" fill="#a8723f" stroke="{INK}" stroke-width="{4*s:.1f}" stroke-linejoin="round"/>'
    out += f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{W_:.1f}" height="{H_:.1f}" fill="#c88f55" stroke="{INK}" stroke-width="{4.5*s:.1f}" stroke-linejoin="round"/>'
    tx = x0 + W_*0.5
    out += f'<path d="M {tx - 9*s:.1f} {y0:.1f} L {tx + 9*s:.1f} {y0:.1f} L {tx + 9*s + d*0.7:.1f} {y0 - d*0.6:.1f} L {tx - 9*s + d*0.7:.1f} {y0 - d*0.6:.1f} Z" fill="#9a6a3a" opacity="0.9"/>'
    out += f'<rect x="{tx - 9*s:.1f}" y="{y0:.1f}" width="{18*s:.1f}" height="{H_*0.42:.1f}" fill="#9a6a3a" opacity="0.9"/>'
    lx, ly, lw, lh = x0 + W_*0.16, y0 + H_*0.44, W_*0.50, H_*0.42
    out += f'<rect x="{lx:.1f}" y="{ly:.1f}" width="{lw:.1f}" height="{lh:.1f}" rx="{2*s:.1f}" fill="#f6f3ea" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>'
    for k in range(3): out += f'<path d="M {lx + 5*s:.1f} {ly + (7 + 6*k)*s:.1f} L {lx + lw*(0.75 - 0.15*k):.1f} {ly + (7 + 6*k)*s:.1f}" stroke="#6a6474" stroke-width="{1.8*s:.1f}"/>'
    for k in range(9): out += f'<rect x="{lx + (5 + k*3.6)*s:.1f}" y="{ly + lh - 11*s:.1f}" width="{(1.3 if k % 3 else 2.3)*s:.1f}" height="{7*s:.1f}" fill="#2a2430"/>'
    return out + "</g>"

def phone_side(x, y, s, f):
    """a phone held to the ear, seen edge-on beside the head: a dark slab with a lit edge"""
    out = f'<g transform="rotate({-18*f} {x:.1f} {y:.1f})">'
    out += f'<rect x="{x - 9*s:.1f}" y="{y - 34*s:.1f}" width="{18*s:.1f}" height="{62*s:.1f}" rx="{6*s:.1f}" fill="#2d3b63" stroke="{INK}" stroke-width="{3.5*s:.1f}"/>'
    out += f'<path d="M {x - 3*s:.1f} {y - 28*s:.1f} L {x - 3*s:.1f} {y + 20*s:.1f}" stroke="#bfe3ff" stroke-width="{2.5*s:.1f}" stroke-linecap="round" opacity="0.7"/>'
    return out + "</g>"

def flashlight_svg(x, y, s, f):
    """a black rubber flashlight in the fist, the lens toward the facing side, a pale glow at the lens (the beam
    itself is drawn in the set)"""
    tip = (x + f*62*s, y - 6*s)
    out = f'<path d="M {x - f*20*s:.1f} {y + 2*s:.1f} L {tip[0]:.1f} {tip[1]:.1f}" stroke="{INK}" stroke-width="{20*s:.1f}" stroke-linecap="round"/>'
    out += f'<path d="M {x - f*20*s:.1f} {y + 2*s:.1f} L {tip[0]:.1f} {tip[1]:.1f}" stroke="#3a3f4f" stroke-width="{14*s:.1f}" stroke-linecap="round"/>'
    out += f'<ellipse cx="{tip[0]:.1f}" cy="{tip[1]:.1f}" rx="{8*s:.1f}" ry="{15*s:.1f}" fill="#fff6c8" stroke="{INK}" stroke-width="{3.5*s:.1f}"/>'
    out += f'<ellipse cx="{tip[0] + f*10*s:.1f}" cy="{tip[1]:.1f}" rx="{16*s:.1f}" ry="{24*s:.1f}" fill="#fff3b0" opacity="0.35"/>'
    return out

def laptop_svg(x, y, s, f):
    """an open laptop held low, seen from behind its lid: a silver lid with a soft logo disc, the keyboard deck's
    front edge below, cool screen light spilling over the lid's top edge"""
    w, h = 150*s, 92*s
    out = f'<path d="M {x - w/2 - 6*s:.1f} {y - h - 4*s:.1f} L {x + w/2 + 6*s:.1f} {y - h - 4*s:.1f}" stroke="#bfe3ff" stroke-width="{7*s:.1f}" stroke-linecap="round" opacity="0.6"/>'
    out += f'<rect x="{x - w/2:.1f}" y="{y - h:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{8*s:.1f}" fill="#b9c0ca" stroke="{INK}" stroke-width="{4.5*s:.1f}"/>'
    out += f'<rect x="{x - w/2 + 6*s:.1f}" y="{y - h + 6*s:.1f}" width="{w - 12*s:.1f}" height="{10*s:.1f}" rx="{4*s:.1f}" fill="#d9dee5" opacity="0.8"/>'
    out += f'<circle cx="{x:.1f}" cy="{y - h/2:.1f}" r="{11*s:.1f}" fill="#e6eaef" stroke="#8d949e" stroke-width="{2*s:.1f}"/>'
    out += f'<path d="M {x - w/2 - 10*s:.1f} {y + 2*s:.1f} L {x + w/2 + 10*s:.1f} {y + 2*s:.1f} L {x + w/2 + 2*s:.1f} {y + 14*s:.1f} L {x - w/2 - 2*s:.1f} {y + 14*s:.1f} Z" fill="#9aa1ab" stroke="{INK}" stroke-width="{4*s:.1f}" stroke-linejoin="round"/>'
    return out

def satchel_shirt(base, f, bag="#7a5232"):
    """the mailman's light blue shirt (plain collar and button line), a breast pocket with a blue patch, and a
    leather satchel strap running from the far shoulder across the chest to the bag at the near hip"""
    shirt = C.plain_shirt(base, f)
    def draw(cx, t, w, h, s):
        out = shirt(cx, t, w, h, s)
        px = cx - f*w*0.32 - w*0.09
        out += f'<rect x="{px:.1f}" y="{t + h*0.22:.1f}" width="{w*0.18:.1f}" height="{h*0.16:.1f}" rx="{2*s:.1f}" fill="none" stroke="{mix(base, INK, 0.4)}" stroke-width="{2.2*s:.1f}"/>'
        out += f'<rect x="{px + w*0.03:.1f}" y="{t + h*0.25:.1f}" width="{w*0.12:.1f}" height="{h*0.06:.1f}" rx="{1.5*s:.1f}" fill="#2f5bd0"/>'
        a, b = (cx - f*w*0.36, t - 4*s), (cx + f*w*0.42, t + h*0.80)
        out += f'<path d="M {a[0]:.1f} {a[1]:.1f} L {b[0]:.1f} {b[1]:.1f}" stroke="{INK}" stroke-width="{17*s:.1f}" stroke-linecap="round"/>'
        out += f'<path d="M {a[0]:.1f} {a[1]:.1f} L {b[0]:.1f} {b[1]:.1f}" stroke="{bag}" stroke-width="{11*s:.1f}" stroke-linecap="round"/>'
        bx, by = cx + f*w*0.42, t + h*0.86
        out += f'<rect x="{bx - 30*s:.1f}" y="{by - 22*s:.1f}" width="{60*s:.1f}" height="{46*s:.1f}" rx="{7*s:.1f}" fill="{bag}" stroke="{INK}" stroke-width="{4*s:.1f}"/>'
        out += f'<path d="M {bx - 30*s:.1f} {by - 6*s:.1f} Q {bx:.1f} {by + 4*s:.1f} {bx + 30*s:.1f} {by - 6*s:.1f}" stroke="{INK}" stroke-width="{3*s:.1f}" fill="{mix(bag, INK, 0.2)}"/>'
        out += f'<rect x="{bx - 5*s:.1f}" y="{by - 4*s:.1f}" width="{10*s:.1f}" height="{8*s:.1f}" fill="{SD.BRASS if hasattr(SD, "BRASS") else "#d0a24a"}" stroke="{INK}" stroke-width="{2*s:.1f}"/>'
        return out
    return draw

def hoodie(base, under, f):
    """the seller's zip hoodie hanging open over a grey top: hood rim round the neck, two drawstrings with metal
    tips, a zip line each side of the opening, a kangaroo pocket"""
    rim, dark = mix(base, INK, 0.22), mix(base, INK, 0.40)
    def draw(cx, t, w, h, s):
        out = f'<path d="M {cx - w*0.16:.1f} {t:.1f} L {cx + w*0.16:.1f} {t:.1f} L {cx + w*0.12:.1f} {t + h*1.05:.1f} L {cx - w*0.12:.1f} {t + h*1.05:.1f} Z" fill="{under}"/>'
        for side in (-1, 1):
            out += f'<path d="M {cx + side*w*0.15:.1f} {t + 2*s:.1f} L {cx + side*w*0.12:.1f} {t + h*1.05:.1f}" stroke="{dark}" stroke-width="{3*s:.1f}"/>'
            out += f'<path d="M {cx + side*w*0.10:.1f} {t + h*0.06:.1f} Q {cx + side*w*0.12:.1f} {t + h*0.22:.1f} {cx + side*w*0.09:.1f} {t + h*0.34:.1f}" stroke="#eeeae0" stroke-width="{3*s:.1f}" fill="none" stroke-linecap="round"/>'
            out += f'<rect x="{cx + side*w*0.09 - 3*s:.1f}" y="{t + h*0.33:.1f}" width="{6*s:.1f}" height="{9*s:.1f}" rx="{2*s:.1f}" fill="#b9c0ca" stroke="{INK}" stroke-width="{1.6*s:.1f}"/>'
        out += (f'<path d="M {cx - w*0.44:.1f} {t - 6*s:.1f} Q {cx:.1f} {t + h*0.18:.1f} {cx + w*0.44:.1f} {t - 6*s:.1f} '
                f'L {cx + w*0.30:.1f} {t - 8*s:.1f} Q {cx:.1f} {t + h*0.07:.1f} {cx - w*0.30:.1f} {t - 8*s:.1f} Z" fill="{rim}" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>')
        py = t + h*0.62
        for side in (-1, 1):
            out += f'<path d="M {cx + side*w*0.14:.1f} {py:.1f} L {cx + side*w*0.40:.1f} {py + h*0.04:.1f} L {cx + side*w*0.42:.1f} {py + h*0.30:.1f}" stroke="{dark}" stroke-width="{2.6*s:.1f}" fill="none" stroke-linejoin="round"/>'
        return out
    return draw

# ---------------- each man his own eyes (Rick gives every character one eye family) ----------------
#   ring: white rings with a dark pupil (his worried dad): the calm faces get rings, sized like his "stunned" rings
#   full: solid dark ovals (his railroad men)      lid: the cop's heavy-lidded ovals (the kit default)
#   sly:  the lids pulled low over the ovals (half-shut, knowing)
STYLE = {"dad": "ring", "dadpj": "ring", "son": "ring", "mail": "full", "seller": "sly", "cop": "lid", "copcap": "lid",
         "neigh1": "full", "neigh2": "sly", "clerk": "full"}
CUR = {"style": "lid"}
_SPEC = R.spec
def spec(kind, rest_lid=0.0):
    et, o, nb, fb = _SPEC(kind, rest_lid)
    st = CUR["style"]
    if st == "ring" and et in ("lid", "full", "worried") and kind not in ("angry", "stern", "rage", "yell"):
        o = R.ring_opts("stunned"); o.update(near=0.92, far=0.82, pk=0.30)
        if kind in ("unimpressed", "bored", "suspicious"): o.update(pk=0.26)
        return "ring", o, nb, fb
    if st == "full" and et == "lid" and kind not in ("unimpressed", "bored", "angry", "stern", "rage", "yell"):
        return "full", {}, nb, fb
    if st == "sly" and et == "lid":
        o = dict(o); o["d"] = max(o.get("d", 0.0), R.depth_of(0.5)); return et, o, nb, fb
    return et, o, nb, fb
R.spec = spec
_FACE_SVG = MO.face_svg
def face_svg(c, fn):
    CUR["style"] = STYLE.get(c["id"], "lid")
    return _FACE_SVG(c, fn)
MO.face_svg = face_svg

_PREV = MO.body_inner
def body_inner(c, pose, cx=MO.CX, oy=MO.FOOT, face=None, hat=False):
    CUR["style"] = STYLE.get(c["id"], "lid")
    body, g = _PREV(c, pose, cx, oy, face, hat)
    seat = pose.startswith("seat_"); arm = pose[5:] if seat else pose
    if arm not in ("box", "box_up", "call", "flash", "laptop"): return body, g
    cc = dict(c); cc["leg_len"] = MO.same_height(c, seat)
    hs = MO.hands(cc, arm, cx, oy); s = cc["scale"]; f = cc.get("face_dir", 1)
    hl, hr = hs[0][2], hs[1][2]
    ball = lambda p: f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="{M.HAND_R*s:.1f}" fill="{INK}"/>'
    if arm in ("box", "box_up"):
        bx, by = (hl[0] + hr[0])/2, (hl[1] + hr[1])/2 - 18*s
        extra = box_svg(bx, by, s, tilt=-3*f) + ball(hl) + ball(hr)
    elif arm == "call":
        near = hr if f > 0 else hl
        extra = phone_side(near[0] - f*6*s, near[1] - 8*s, s, f) + ball(near)
    elif arm == "flash":
        near = hr if f > 0 else hl
        extra = flashlight_svg(near[0], near[1], s, f) + ball(near)
    else:
        lx, ly = (hl[0] + hr[0])/2, (hl[1] + hr[1])/2 + 4*s
        extra = laptop_svg(lx, ly, s, f) + ball(hl) + ball(hr)
    return body + extra, g
MO.body_inner = body_inner

FACES = MO.ALL_FACES
BASIC = ["rest", "point", "cross", "hips", "both_up", "shrug", "wave"]
CAST = [
    dict(id="dad", rest=(0.0, 0.0), mouth="flat", look="worried", seed=601, face_dir=1, torso="#e0893a", pants="#2f3d5c", build="regular", scale=S,
         hat=HT.dad_hair(), torso_extra=C.plain_shirt("#e0893a", 1), eyes=MO.eyes_round, sleeves=("wrist", "#e0893a", None),
         show="box", poses=BASIC + ["box", "box_up", "call"] + MO.WALK, faces=["worried"] + [k for k in FACES if k != "worried"], talk=True, leg_len=1.0),
    dict(id="dadpj", rest=(0.0, 0.0), mouth="flat", look="suspicious", seed=601, face_dir=1, torso="#7fa7d9", pants="#7fa7d9", build="regular", scale=S,
         hat=HT.dad_hair(), torso_extra=MO.pajamas("#7fa7d9", 1), eyes=MO.eyes_round,
         show="flash", poses=["rest", "flash", "both_up", "shrug", "cross", "seat_rest", "seat_flash"] + MO.WALK, faces=["suspicious"] + [k for k in FACES if k != "suspicious"], talk=False),
    dict(id="son", kid=True, rest=(0.0, 0.0), mouth="flat", look="wow", seed=602, face_dir=-1, torso="#d8423a", pants="#3e5f8a", build="regular", scale=S*0.82,
         hat=HT.spiky_hair("#3e2c24"), torso_extra=C.plain_tee("#d8423a", -1, camera=False), eyes=MO.eyes_round,
         show="wave", poses=BASIC + ["box"] + MO.WALK, faces=["wow"] + [k for k in FACES if k != "wow"], talk=False),
    dict(id="cop", rest=(0.30, 0.0), mouth="flat", look="unimpressed", seed=603, face_dir=-1, torso="#1c4ba3", pants="#1c2440", build="stocky", scale=S,
         hat=HT.farmer_hair("#2a2026", "#3a2e34", "#1a1418", "#161114", "#4a3e44"), torso_extra=CS.police_shirt("#1c4ba3", -1), eyes=MO.eyes_stern,
         show="shrug", poses=BASIC + MO.WALK, faces=["unimpressed"] + [k for k in FACES if k != "unimpressed"], talk=True),
    dict(id="copcap", rest=(0.30, 0.0), mouth="flat", look="unimpressed", seed=603, face_dir=-1, torso="#1c4ba3", pants="#1c2440", build="stocky", scale=S,
         hat=HT.police_cap(), torso_extra=CS.police_shirt("#1c4ba3", -1), eyes=MO.eyes_stern,
         show="hips", poses=BASIC + MO.WALK, faces=["unimpressed"] + [k for k in FACES if k != "unimpressed"], talk=True),
    dict(id="mail", rest=(0.0, 0.0), mouth="smile", look="smile", seed=604, face_dir=-1, torso="#9cc4ea", pants="#2b3a66", build="slim", scale=S,
         hat=HT.ginger_hair(), torso_extra=satchel_shirt("#9cc4ea", -1), eyes=MO.eyes_plain, sleeves=("wrist", "#9cc4ea", None),
         show="box", poses=BASIC + ["box"] + MO.WALK, faces=["content"] + [k for k in FACES if k != "content"], talk=False, leg_len=1.12),
    dict(id="seller", rest=(0.2, 0.0), mouth="smirk", look="smirk", seed=605, face_dir=1, torso="#2f5a45", pants="#2a2a33", build="chubby", scale=S,
         hat=HT.bowl_hair("#3a2a26"), torso_extra=hoodie("#2f5a45", "#a9a6ae", 1), eyes=MO.eyes_plain,
         show="laptop", poses=BASIC + ["laptop", "box", "seat_rest", "seat_laptop"], faces=["one_brow"] + [k for k in FACES if k != "one_brow"], talk=False, leg_len=0.92),
]
CAST += [
    dict(id="neigh1", rest=(0.0, 0.0), mouth="flat", look="suspicious", acc=MO.grey_moustache, seed=606, face_dir=-1, torso="#8a5a9c", pants="#3a3346", build="chubby", scale=S,
         hat=HT.grey_hair(), torso_extra=C.plain_shirt("#8a5a9c", -1, tie=None), eyes=MO.eyes_plain, sleeves=("wrist", "#8a5a9c", None),
         show="cross", poses=BASIC + MO.WALK, faces=["suspicious"] + [k for k in FACES if k != "suspicious"], talk=False, leg_len=0.94),
    dict(id="neigh2", rest=(0.0, 0.0), mouth="smirk", look="smirk", seed=607, face_dir=-1, torso="#3f8f6a", pants="#2a2a33", build="slim", scale=S,
         hat=HT.spiky_hair("#d9aa45"), torso_extra=C.plain_tee("#3f8f6a", -1, camera=False), eyes=MO.eyes_plain,
         show="point", poses=BASIC + MO.WALK, faces=["smirk"] + [k for k in FACES if k != "smirk"], talk=False, leg_len=1.08),
    dict(id="clerk", rest=(0.0, 0.0), mouth="smile", look="smile", seed=608, face_dir=1, torso="#f2c230", pants="#2f3d5c", build="regular", scale=S,
         hat=HT.honey_bowl("#7a4a2c", "#8e5a36", "#a87048", "#4e321e", "#5a3a22"), torso_extra=C.plain_shirt("#f2c230", 1, tie="#2f62c9"), eyes=MO.eyes_round, sleeves=("wrist", "#f2c230", None),
         show="call", poses=BASIC + ["call"], faces=["smile"] + [k for k in FACES if k != "smile"], talk=True),
]
for _c in CAST: _c.update(MO.LEGS); _c.update(rick_feet=True, foot_len=0.13, toe_down=0, heel_r=0.45, hip=0.11, ankle=0.17, knee_bow=7, leg_w=11.0)

SHEET = {
    "dad":    [("box", "worried"), ("box_up", "oh"), ("call", "talk_worried_2"), ("both_up", "stunned"), ("shrug", "nervous"), ("rest", "blink_worried")],
    "dadpj":  [("flash", "suspicious"), ("seat_flash", "bored"), ("seat_rest", "eyes_shut"), ("both_up", "alarmed"), ("rest", "blink_suspicious"), ("cross", "unimpressed")],
    "son":    [("wave", "wow"), ("box", "smile"), ("both_up", "big_laugh"), ("point", "oh"), ("rest", "lol"), ("rest", "blink_smile")],
    "cop":    [("shrug", "unimpressed"), ("hips", "one_brow"), ("cross", "bored"), ("point", "talk_unimpressed_1"), ("rest", "smirk"), ("rest", "blink_unimpressed")],
    "mail":   [("box", "content"), ("wave", "smile"), ("rest", "blissful"), ("box", "oh"), ("point", "neutral"), ("rest", "blink_smile")],
    "neigh1": [("cross", "suspicious"), ("point", "oh"), ("hips", "unimpressed"), ("shrug", "worried"), ("rest", "laugh"), ("rest", "blink_suspicious")],
    "neigh2": [("point", "smirk"), ("cross", "one_brow"), ("both_up", "big_laugh"), ("wave", "smile"), ("rest", "wow"), ("rest", "blink_smirk")],
    "clerk":  [("call", "smile"), ("call", "talk_wow_1"), ("shrug", "worried"), ("point", "oh"), ("rest", "content"), ("rest", "blink_smile")],
    "seller": [("laptop", "one_brow"), ("seat_laptop", "smug"), ("cross", "smirk"), ("both_up", "laugh"), ("rest", "suspicious"), ("rest", "blink_smirk")],
}
def sheet(path):
    """each man in a row: six poses, each with its own face (blinks included), drawn as the face sprites draw them"""
    import cairosvg
    rows = []
    for r, c in enumerate([c for c in CAST if c["id"] in SHEET]):
        lid, tilt = c.get("rest", (0.0, 0.0)); mouth = c.get("mouth", "flat")
        for i, (pose, fk) in enumerate(SHEET[c["id"]]):
            x, y = 300 + i*420, 1030 + r*1150
            if fk.startswith("talk_"):
                _, k, st = fk.rsplit("_", 2)[0], fk.split("_")[1], int(fk[-1])
                fc = lambda X, Y, W, H, s_, f, k=k, st=st: R.talk_face(R.expr_eyes(k, lid, tilt, None), st, mouth)(X, Y, W, H, s_, f)
            else:
                fc = R.face(fk, lid, tilt, mouth)
            rows.append(MO.body_inner(c, pose, x, y, fc, True)[0])
            rows.append(f'<text x="{x}" y="{y + 70}" text-anchor="middle" font-family="DejaVu Sans" font-size="30" fill="{INK}">{c["id"]}: {fk}</text>')
    n = len([c for c in CAST if c["id"] in SHEET])
    svg = M.svg_doc("".join(rows), 300*2 + 420*5, 1150*n, bg="#f3f0ea")
    cairosvg.svg2png(bytestring=svg.encode(), write_to=path, output_width=1800)

if __name__ == "__main__":
    if "sheet" in sys.argv[1:]:
        sheet(f"{HERE}/faces_sheet.png"); print("sheet"); sys.exit()
    os.makedirs(MO.OUT, exist_ok=True)
    only = sys.argv[1:]
    if "lineup" in only:
        MS.lineup(f"{HERE}/lineup.png", CAST); print("lineup"); sys.exit()
    man = json.load(open(MO.MANIFEST)) if os.path.exists(MO.MANIFEST) and only else {}
    for c in CAST:
        if only and not any(c["id"] == p for p in only): continue
        MO.build(c, 1.5, man); print("built", c["id"], flush=True)
    json.dump(dict(sorted(man.items())), open(MO.MANIFEST, "w"), indent=1)
    MS.lineup(f"{HERE}/lineup.png", CAST)
    print("done")
