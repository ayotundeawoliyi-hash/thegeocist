"""Cast for "Why the General Hated the Dipper", drawn with the packages generator (make_packages.py, which itself
runs the steamboat/oranges kit unchanged): white bean heads, plum ink, barrel torsos, arms from the shoulder, round
ball hands, thin stick legs, Rick's eyes and brows on every face.

The user's reference: an engineer in a yellow hard hat, round glasses, an orange hi-vis vest with silver bands over a
blue button shirt, hands on hips, a calm half-lidded smile. The hard hat and glasses are the user's own choice for
this hero (they lift the no-hats / no-glasses rule for him only).

Cast:
  eng      the hero, who builds the dipper: yellow hard hat, round glasses, hi-vis vest, half-lidded calm eyes.
  rival    the show-off engineer: slicked black hair, a sharp navy suit with a gold tie, sly eyes.
  general  the boss: olive uniform with epaulettes and a ribbon rack, grey hair and moustache, stern eyes.
  pilot    the dipper's pilot: orange flight suit with patches, ginger hair, holds a sick bag.
  radar    the radar operator: grey-blue shirt, dark hair, round worried eyes (stares at the empty screen).
Run:  python3 make_dipper.py [lineup | sheet | ids...]  ->  sprites/*.png + sprites.json (+ lineup.png)
"""
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, "/home/user/thegeocist/packages-short/chars")
import make_packages as PK
from make_packages import MS, MO, M, C, R, HT, INK, mix, poly, catmull

MO.OUT = f"{HERE}/sprites"
MO.MANIFEST = f"{HERE}/sprites.json"
S = MO.S
DOWN = MO.DOWN

MO.POSE.update({
    "bag":   (DOWN, ((0.62, 0.42), (0.40, 0.30))),                     # a paper sick bag held up at the chest
    "hipsv": (((0.80, 0.30), (0.40, 0.62)), ((0.80, 0.30), (0.40, 0.62))),   # hands on the hips at the waist (the reference)
    "salute": (DOWN, ((0.80, 0.10), (0.30, -0.42))),                   # the general's salute, hand at the brow
})

# ---------------- hats and faces ----------------
def hard_hat(col="#f4c21f", hair="#2a2026"):
    """a safety hard hat on the skull: a smooth dome with a raised centre ridge, a full brim that sticks out further at
    the front, a short dark tuft of hair showing at the back under the brim"""
    def draw(cx, hcy, W, H, s, f, hp):
        D = mix(col, "#8a5a20", 0.40); L = mix(col, "#ffffff", 0.35)
        base = hcy - H*0.23
        dcx = cx + f*W*0.02
        out = ""
        # back hair tuft under the brim (the reference shows a dark patch at the back of the head)
        bx = cx - f*W*0.36
        tuft = catmull([(bx - f*W*0.13, base + 4*s), (bx - f*W*0.15, base + H*0.20), (bx - f*W*0.10, base + H*0.36),
                        (bx + f*W*0.02, base + H*0.40), (bx + f*W*0.10, base + H*0.30), (bx + f*W*0.12, base + 4*s)], 8)
        out += f'<path d="{poly(tuft)} Z" fill="{hair}"/>' + HT.ink_ring(tuft, 6*s, 0.4)
        dome = [(dcx + math.cos(a)*W*0.49, base + math.sin(a)*H*0.46) for a in [math.pi + i*math.pi/32 for i in range(33)]]
        dome += [(dcx + W*0.49, base + 3*s), (dcx - W*0.49, base + 3*s)]
        cid = f"hh{int(cx)}{int(hcy)}"
        out += f'<path d="{poly(dome)}" fill="{col}"/><clipPath id="{cid}"><path d="{poly(dome)}"/></clipPath><g clip-path="url(#{cid})">'
        out += f'<ellipse cx="{dcx - f*W*0.34:.1f}" cy="{base:.1f}" rx="{W*0.36:.1f}" ry="{H*0.34:.1f}" fill="{D}" opacity="0.55"/>'
        out += f'<ellipse cx="{dcx + f*W*0.18:.1f}" cy="{base - H*0.30:.1f}" rx="{W*0.16:.1f}" ry="{H*0.07:.1f}" fill="{L}" opacity="0.7"/>'
        out += (f'<path d="M {dcx - W*0.08:.1f} {base:.1f} Q {dcx - W*0.07:.1f} {base - H*0.36:.1f} {dcx:.1f} {base - H*0.45:.1f} '
                f'Q {dcx + W*0.07:.1f} {base - H*0.36:.1f} {dcx + W*0.08:.1f} {base:.1f} Z" fill="{mix(col, "#ffffff", 0.18)}" stroke="{D}" stroke-width="{3*s:.1f}"/>')
        out += '</g>' + HT.ink_ring(dome, 8*s, 0.5)
        bpts = [(dcx - f*W*0.53, base - 4*s), (dcx, base - 12*s), (dcx + f*W*0.53, base - 6*s), (dcx + f*W*0.58, base + 6*s),
                (dcx + f*W*0.2, base + 18*s), (dcx - f*W*0.53, base + 12*s)]
        bpts = catmull(bpts if f > 0 else bpts[::-1], 8)
        out += f'<path d="{poly(bpts)}" fill="{mix(col, "#8a5a20", 0.18)}"/>' + HT.ink_ring(bpts, 6.5*s, 0.4)
        return out
    return draw

def boot(ax, ay, f, s, W, col="#9a6a3a", tilt=0.0, sole=None, laces=False):
    """a brown ankle work boot (the reference's): a tall shaft round the ankle, a round toe forward, a dark sole, a
    padded collar, crossed lace strokes (lines, never dots)"""
    gy = ay + 4*s; sh, tw, ln = 0.24*W, 0.085*W, 0.20*W
    lo, sole = mix(col, INK, 0.35), sole or "#3a2a20"
    pts = catmull([(ax - f*tw, gy - sh), (ax + f*tw, gy - sh), (ax + f*tw*1.05, gy - sh*0.45), (ax + f*(tw + ln*0.55), gy - sh*0.38),
                   (ax + f*(tw + ln), gy - sh*0.18), (ax + f*(tw + ln*1.02), gy), (ax - f*tw*1.15, gy), (ax - f*tw*1.12, gy - sh*0.5)], 6)
    rot = f'transform="rotate({math.degrees(tilt)*f*0.6:.1f} {ax:.1f} {ay:.1f})"'
    out = f'<g {rot}><path d="{poly(pts)} Z" fill="{col}"/>'
    out += f'<path d="{poly(pts)} Z" fill="none" stroke="{INK}" stroke-width="{4.5*s:.1f}" stroke-linejoin="round"/>'
    out += f'<rect x="{min(ax - f*tw*1.15, ax + f*(tw + ln*1.02)):.1f}" y="{gy - 0.045*W:.1f}" width="{tw*2.15 + ln*1.02:.1f}" height="{0.045*W:.1f}" fill="{sole}" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    out += f'<path d="M {ax - f*tw:.1f} {gy - sh + 5*s:.1f} L {ax + f*tw:.1f} {gy - sh + 5*s:.1f}" stroke="{lo}" stroke-width="{6*s:.1f}"/>'
    for k in range(3):
        y = gy - sh*(0.80 - k*0.17); x = ax + f*tw*0.35
        out += f'<path d="M {x - 7*s:.1f} {y - 5*s:.1f} L {x + 7*s:.1f} {y + 5*s:.1f} M {x - 7*s:.1f} {y + 5*s:.1f} L {x + 7*s:.1f} {y - 5*s:.1f}" stroke="#f0e2c4" stroke-width="{2.6*s:.1f}" stroke-linecap="round"/>'
    return out + "</g>"

def moustache_grey(x, y, W, H, s, f):
    return MO.grey_moustache(x, y, W, H, s, f)

# ---------------- clothes ----------------
def hivis_vest(shirt="#4f86c9", vest="#f0682a", band="#e4e8ee"):
    """the hero's open hi-vis vest over a blue button shirt: the shirt's placket and buttons down the middle, two orange
    panels each with a silver band over the shoulder and two across, a pocket with a pen"""
    shirt_fn = C.plain_shirt(shirt, 1)
    vd = mix(vest, INK, 0.30)
    def draw(cx, t, w, h, s):
        out = shirt_fn(cx, t, w, h, s)
        for sd in (-1, 1):
            panel = [(cx + sd*w*0.16, t - 6*s), (cx + sd*w*0.46, t - 6*s), (cx + sd*w*1.05, t + h*0.15),
                     (cx + sd*w*1.05, t + h*0.80), (cx + sd*w*0.13, t + h*0.80), (cx + sd*w*0.13, t + h*0.30)]
            out += f'<path d="{poly(panel)} Z" fill="{vest}" stroke="{INK}" stroke-width="{3*s:.1f}" stroke-linejoin="round"/>'
            out += f'<path d="M {cx + sd*w*0.14:.1f} {t + h*0.30:.1f} L {cx + sd*w*0.14:.1f} {t + h*0.80:.1f}" stroke="{vd}" stroke-width="{4*s:.1f}"/>'
            vx = cx + sd*w*0.31
            out += f'<path d="M {vx:.1f} {t - 6*s:.1f} L {vx - sd*w*0.02:.1f} {t + h*0.46:.1f}" stroke="{INK}" stroke-width="{14*s:.1f}"/>'
            out += f'<path d="M {vx:.1f} {t - 6*s:.1f} L {vx - sd*w*0.02:.1f} {t + h*0.46:.1f}" stroke="{band}" stroke-width="{9*s:.1f}"/>'
            for y in (0.44, 0.66):
                x0, x1 = cx + sd*w*0.14, cx + sd*w*1.05
                out += f'<path d="M {x0:.1f} {t + h*y:.1f} L {x1:.1f} {t + h*y:.1f}" stroke="{INK}" stroke-width="{14*s:.1f}"/>'
                out += f'<path d="M {x0:.1f} {t + h*y:.1f} L {x1:.1f} {t + h*y:.1f}" stroke="{band}" stroke-width="{9*s:.1f}"/>'
        for k in range(4):
            out += f'<circle cx="{cx + 3*s:.1f}" cy="{t + h*(0.12 + 0.17*k):.1f}" r="{4.5*s:.1f}" fill="#eef3fa" stroke="{INK}" stroke-width="{1.6*s:.1f}"/>'
        out += f'<path d="M {cx - w*1.05:.1f} {t + h*0.86:.1f} L {cx + w*1.05:.1f} {t + h*0.86:.1f}" stroke="{mix(shirt, INK, 0.35)}" stroke-width="{4*s:.1f}"/>'
        px = cx + w*0.42
        out += f'<rect x="{px:.1f}" y="{t + h*0.18:.1f}" width="{w*0.26:.1f}" height="{h*0.14:.1f}" rx="{2*s:.1f}" fill="{vd}" opacity="0.75"/>'
        out += f'<path d="M {px + w*0.08:.1f} {t + h*0.11:.1f} l 0 {h*0.10:.1f}" stroke="#2f5bd0" stroke-width="{5*s:.1f}" stroke-linecap="round"/>'
        return out
    return draw

def uniform(base="#56643c", f=1):
    """the general's olive service jacket (the kit's crew jacket: lapels, tie, gold buttons, epaulettes with stars)
    with a ribbon rack and two hanging medals on the chest"""
    jacket = C.crew_jacket(base, f, shirt="#e9e2c6", tie="#3a3420", btn="#e9b949", ep="#e9b949", ep_stripes=0, pin=False, chest=None)
    cols = [("#c0392b", "#f4f1ea"), ("#2f5bd0", "#e9b949"), ("#2e8b57", "#f4c430"), ("#7b3fa0", "#f4f1ea"), ("#e9b949", "#c0392b"), ("#1c2440", "#f4f1ea")]
    def draw(cx, t, w, h, s):
        out = jacket(cx, t, w, h, s)
        rx, ry = cx - f*w*0.40, t + h*0.16
        bw, bh = w*0.17, h*0.055
        for i, (a, b) in enumerate(cols):
            x = rx + (i % 3)*bw - bw*1.5 + (0 if f > 0 else 0); y = ry + (i // 3)*bh
            out += f'<rect x="{x:.1f}" y="{y:.1f}" width="{bw:.1f}" height="{bh:.1f}" fill="{a}" stroke="{INK}" stroke-width="{2*s:.1f}"/>'
            out += f'<rect x="{x + bw*0.42:.1f}" y="{y:.1f}" width="{bw*0.16:.1f}" height="{bh:.1f}" fill="{b}"/>'
        for k in range(2):
            mx = rx - bw*0.55 + k*bw*1.1; my = ry + bh*2 + 2*s
            out += f'<path d="M {mx - 7*s:.1f} {my:.1f} L {mx + 7*s:.1f} {my:.1f} L {mx + 6*s:.1f} {my + 12*s:.1f} L {mx - 6*s:.1f} {my + 12*s:.1f} Z" fill="{cols[k][0]}" stroke="{INK}" stroke-width="{2*s:.1f}"/>'
            out += f'<circle cx="{mx:.1f}" cy="{my + 19*s:.1f}" r="{8*s:.1f}" fill="#e9b949" stroke="{INK}" stroke-width="{2.6*s:.1f}"/>'
            out += f'<circle cx="{mx:.1f}" cy="{my + 19*s:.1f}" r="{3.5*s:.1f}" fill="#c8922a"/>'
        return out
    return draw

def flight_suit(base="#e0702c", f=-1):
    """a one-piece flight suit: a zip down the middle, a collar, a flag patch and a squadron patch, a sleeve pocket
    line, a dark harness strap at the waist"""
    d = mix(base, INK, 0.40)
    def draw(cx, t, w, h, s):
        out = f'<path d="M {cx:.1f} {t + 2*s:.1f} L {cx:.1f} {t + h*1.05:.1f}" stroke="{d}" stroke-width="{4*s:.1f}"/>'
        out += f'<path d="M {cx - 6*s:.1f} {t + 2*s:.1f} L {cx + 6*s:.1f} {t + 2*s:.1f} L {cx + 6*s:.1f} {t + h*0.08:.1f} L {cx - 6*s:.1f} {t + h*0.08:.1f} Z" fill="#c9ced6" stroke="{INK}" stroke-width="{2*s:.1f}"/>'
        for sd in (-1, 1):
            out += (f'<path d="M {cx + sd*w*0.06:.1f} {t - 2*s:.1f} L {cx + sd*w*0.40:.1f} {t - 4*s:.1f} L {cx + sd*w*0.30:.1f} {t + h*0.16:.1f} Z" '
                    f'fill="{mix(base, INK, 0.15)}" stroke="{INK}" stroke-width="{2.4*s:.1f}" stroke-linejoin="round"/>')
        fx, fy = cx - w*0.58, t + h*0.24
        out += f'<rect x="{fx:.1f}" y="{fy:.1f}" width="{w*0.34:.1f}" height="{h*0.13:.1f}" rx="{2*s:.1f}" fill="#f4f1ea" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>'
        out += f'<rect x="{fx:.1f}" y="{fy:.1f}" width="{w*0.12:.1f}" height="{h*0.13:.1f}" fill="#2f5bd0"/>'
        out += f'<path d="M {fx + w*0.12:.1f} {fy + h*0.045:.1f} L {fx + w*0.34:.1f} {fy + h*0.045:.1f} M {fx + w*0.12:.1f} {fy + h*0.09:.1f} L {fx + w*0.34:.1f} {fy + h*0.09:.1f}" stroke="#c0392b" stroke-width="{3*s:.1f}"/>'
        px, py = cx + w*0.44, t + h*0.30
        out += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{w*0.15:.1f}" fill="#1c2440" stroke="{INK}" stroke-width="{2.6*s:.1f}"/>'
        out += f'<path d="M {px - w*0.09:.1f} {py + w*0.04:.1f} L {px:.1f} {py - w*0.08:.1f} L {px + w*0.09:.1f} {py + w*0.04:.1f} L {px:.1f} {py:.1f} Z" fill="#e9b949"/>'
        out += f'<path d="M {cx - w*1.05:.1f} {t + h*0.82:.1f} L {cx + w*1.05:.1f} {t + h*0.82:.1f}" stroke="{INK}" stroke-width="{14*s:.1f}"/>'
        out += f'<path d="M {cx - w*1.05:.1f} {t + h*0.82:.1f} L {cx + w*1.05:.1f} {t + h*0.82:.1f}" stroke="#3a3f4f" stroke-width="{9*s:.1f}"/>'
        out += f'<rect x="{cx - 12*s:.1f}" y="{t + h*0.82 - 9*s:.1f}" width="{24*s:.1f}" height="{18*s:.1f}" rx="{3*s:.1f}" fill="#b9c0ca" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>'
        return out
    return draw

def sick_bag(x, y, s, f):
    """a white paper sick bag, crumpled at the top, held up at the chest"""
    w, h = 54*s, 72*s
    pts = [(x - w/2, y - h*0.35), (x - w*0.3, y - h*0.5), (x - w*0.05, y - h*0.4), (x + w*0.2, y - h*0.52), (x + w/2, y - h*0.36),
           (x + w*0.46, y + h*0.5), (x - w*0.46, y + h*0.5)]
    out = f'<path d="{poly(pts)} Z" fill="#f2efe6" stroke="{INK}" stroke-width="{4*s:.1f}" stroke-linejoin="round"/>'
    out += f'<path d="M {x - w*0.45:.1f} {y - h*0.22:.1f} L {x + w*0.45:.1f} {y - h*0.22:.1f}" stroke="#b9b3a6" stroke-width="{2.5*s:.1f}"/>'
    out += f'<path d="M {x - w*0.18:.1f} {y + h*0.15:.1f} Q {x:.1f} {y + h*0.02:.1f} {x + w*0.18:.1f} {y + h*0.15:.1f}" stroke="#2f8a3a" stroke-width="{4*s:.1f}" fill="none" stroke-linecap="round"/>'
    return out

_PREV = MO.body_inner
def body_inner(c, pose, cx=MO.CX, oy=MO.FOOT, face=None, hat=False):
    body, g = _PREV(c, pose, cx, oy, face, hat)
    seat = pose.startswith("seat_"); arm = pose[5:] if seat else pose
    if c.get("gloves"):
        cc = dict(c); cc["leg_len"] = MO.same_height(c, seat); s = cc["scale"]
        for _, _, hd in MO.hands(cc, arm, cx, oy):
            body += f'<circle cx="{hd[0]:.1f}" cy="{hd[1]:.1f}" r="{M.HAND_R*s*1.3:.1f}" fill="{c["gloves"]}" stroke="{INK}" stroke-width="{4*s:.1f}"/>'
    if arm != "bag": return body, g
    cc = dict(c); cc["leg_len"] = MO.same_height(c, seat)
    hs = MO.hands(cc, arm, cx, oy); s = cc["scale"]; f = cc.get("face_dir", 1)
    near = hs[1][2] if f > 0 else hs[0][2]
    ball = f'<circle cx="{near[0]:.1f}" cy="{near[1]:.1f}" r="{M.HAND_R*s:.1f}" fill="{INK}"/>'
    return body + sick_bag(near[0], near[1] - 30*s, s, f) + ball, g
MO.body_inner = body_inner

M.BUILDS["vest"] = dict(w=0.84, h=1.16, legs=0.74, egg=0.0)   # the user's engineer: a tall straight vest body, long legs
# ---------------- the hero, drawn from the user's reference (eng_draw.py), plugged into the kit's layers ----------------
import eng_draw as E
_PREV2 = MO.body_inner
def body_inner2(c, pose, cx=MO.CX, oy=MO.FOOT, face=None, hat=False):
    if not c.get("custom"): return _PREV2(c, pose, cx, oy, face, hat)
    g = dict(MO.geom(c, oy, cx)); f = c.get("face_dir", 1)
    svg, hcy = E.figure(pose, cx, oy, g["W"], g["s"], f, face, c["hat"] if hat else None, g["H"])
    g["hcy"] = hcy
    return svg, g
MO.body_inner = body_inner2
_FACE2 = MO.face_svg
def face_svg2(c, fn):
    if c.get("custom"):
        fn0 = fn; fn = lambda x, y, W, H, s, f: fn0(x + f*W*E.FACE_DX, y, W, H, s, f)
    return _FACE2(c, fn)
MO.face_svg = face_svg2
def calm_talk(st):
    eyes = lambda x, y, W, H, s, f: E.calm_eyes(x, y, W, H, s, f)
    return R.talk_face(eyes, st, "smirk")
def calm_blink(x, y, W, H, s, f):
    return E.calm_eyes(x, y, W, H, s, f, lid=1.0) + E.calm_face(x, y, W, H, s, f).split("<!--m-->")[-1]
ENG_FACES = E.all_faces()
_RFACE = R.face
def face_calm(kind, *a, **kw):
    """"calm" = the reference's own resting face (calm_face in eng_draw.py); every other kind is the kit's"""
    return E.expr("calm") if kind == "calm" else _RFACE(kind, *a, **kw)
R.face = face_calm

PK.STYLE.update({"eng": "lid", "rival": "sly", "general": "lid", "pilot": "full", "radar": "ring"})

FACES = MO.ALL_FACES
BASIC = ["rest", "point", "cross", "hips", "both_up", "shrug", "wave"]
def faces(first): return [first] + [k for k in FACES if k != first]
CAST = [
    dict(id="eng", custom=True, rest=(0.35, 0.0), mouth="smirk", look="calm", seed=701, face_dir=1, torso="#4a86cf", pants="#2f3646", build="regular", scale=S,
         hat=E.hard_hat(), acc=E.glasses, eyes=MO.eyes_stern, extra_faces=ENG_FACES,
         show="hipsv", poses=["rest", "hipsv", "point", "both_up", "shrug", "wave", "cross"] + MO.WALK,
         faces=["calm"], talk=False),
    dict(id="rival", rest=(0.2, 0.0), mouth="smirk", look="smirk", seed=702, face_dir=-1, torso="#22305a", pants="#1c2440", build="slim", scale=S,
         hat=HT.slick_hair("#1a1418"), torso_extra=C.office_suit("#22305a", -1, tie="#e9b949", square="#e9b949"), eyes=MO.eyes_plain,
         show="cross", poses=BASIC + ["present"] + MO.WALK, faces=faces("one_brow"), talk=True, leg_len=1.04),
    dict(id="general", rest=(0.30, 0.0), mouth="flat", look="stern", seed=703, face_dir=-1, torso="#56643c", pants="#3e4a2a", build="chubby", scale=S,
         hat=HT.grey_hair(), torso_extra=uniform("#56643c", -1), eyes=MO.eyes_stern, acc=moustache_grey, sleeves=("wrist", "#56643c", None),
         show="hips", poses=BASIC + ["salute"] + MO.WALK, faces=faces("stern"), talk=True, leg_len=0.94),
    dict(id="pilot", rest=(0.0, 0.0), mouth="flat", look="nervous", seed=704, face_dir=1, torso="#e0702c", pants="#e0702c", build="regular", scale=S,
         hat=HT.ginger_hair(), torso_extra=flight_suit("#e0702c", 1), eyes=MO.eyes_plain,
         show="bag", poses=BASIC + ["bag"] + MO.WALK, faces=faces("nervous"), talk=False),
    dict(id="radar", rest=(0.0, 0.0), mouth="flat", look="worried", seed=705, face_dir=1, torso="#7f95ad", pants="#2f3646", build="stocky", scale=S,
         hat=HT.farmer_hair(), torso_extra=C.plain_shirt("#7f95ad", 1, tie="#1d2a5c"), eyes=MO.eyes_round, sleeves=("wrist", "#7f95ad", None),
         show="point", poses=BASIC + ["seat_rest", "seat_point"], faces=faces("worried"), talk=False),
]
for _c in CAST: _c.update(MO.LEGS); _c.update(rick_feet=True, foot_len=0.13, toe_down=0, heel_r=0.45, hip=0.11, ankle=0.17, knee_bow=7, leg_w=11.0)

if __name__ == "__main__":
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
