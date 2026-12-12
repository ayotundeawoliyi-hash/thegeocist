"""Cast builder (worked example: the cast of "Why Japanese Train Drivers Point at Nothing"; replace CAST and
make_crowd for a new video). Drawn ONLY with the ricks-clips project's make_characters.py
(the ricks-clips-3d-video skill's generator, copied unchanged next to this file): white round bean heads, plum ink #241726, barrel torsos with the gradient /
weave / grain / dashed hem, arms from the shoulder on the torso outline, round ball hands, thick dark legs with the
foot bending forward, and Rick's Clips faces from ricks_eyes.py (half-lidded oval eyes, heavy brows, filled dark mouths).

Characters are added the way the project says (one dict per character: id, seed, face_dir, torso, pants, build, face,
hat, behind, torso_extra, scale, arms with "near"/"far" poses). The clothes are our own, built like the project's
(torso_extra layers in coats.py). White gloves (the script says "white gloves") are a white ball with an ink ring
drawn over the ball hand.
Seated people are the same drawing with short legs (leg_len), which is how a sitting person reads from the front.

The video swaps faces every few frames, so each character is written as layers:
  <id>_body_<pose>.png  the whole character with a blank face and no hat (head centre in the manifest)
  <id>_face_<kind>.png  the face alone, in a head-local box
  <id>_hat.png          the hat / hair front, in the same head-local box
Run:  python3 -I make_cast.py   ->  iceland-short/public/pointing/chars/*.png + src/videos/pointing/sprites.json
"""
import os, sys, math, random, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import make_characters as M
from make_characters import INK, mix, stroke, poly, catmull, ink_ring, face_lib2, talk_face, eye, tapered
import coats as C
import ricks_eyes as R    # Rick's Clips eyes: tall ovals under a flat lid line, thick brow dashes

# where the layers go: set CAST_OUT (PNG folder, served by Remotion from public/) and CAST_MANIFEST (sprites.json; a
# sprites.ts with the same data is written beside it for the TypeScript side)
ROOT = "/home/user/thegeocist/iceland-short"
OUT = os.environ.get("CAST_OUT", f"{ROOT}/public/pointing/chars")
MANIFEST = os.environ.get("CAST_MANIFEST", f"{ROOT}/src/videos/pointing/sprites.json")
BW, BH, FOOT = 800, 1000, 955          # body canvas (base px), soles at y = 955
CX = BW / 2
S = 1.30                               # adult scale (head 260 px wide in the base canvas)
NAVY, NAVY_D, GOLD = "#26386e", "#1c2550", "#e9b949"

# ---------------- one height for everyone ----------------
# Every figure is the same size: one scale (S), and the legs are fitted so every head sits exactly as high as a
# "regular" figure's, standing or seated. The project's "thin" build is a head taller, so narrow people use "slim":
# narrow but no taller (added here, the generator file stays as it is).
M.BUILDS.setdefault("slim", dict(w=0.70, h=1.04, legs=1.0, egg=0.0))
def same_height(c, seated=False):
    b = M.BUILDS[c.get("build", "regular")]
    target = 1.15 + 1.55*(0.42 if seated else 1.0)            # regular torso + legs, in head heights
    return max(0.25, (target - 1.15*b["h"]) / (1.55*b["legs"]))

# ---------------- arm poses: (left side, right side), each (elbow, hand) in head widths / torso heights ----------------
def arms_for(c, pose):
    """the generator's own per-arm poses: "near" is the arm on the side the figure faces"""
    left, right = POSE[pose]
    return {"near": right, "far": left} if c.get("face_dir", 1) > 0 else {"near": left, "far": right}

DOWN = M.POSES["down"]
POSE = {
    "rest":   (DOWN, DOWN),
    "point":  (DOWN, ((0.74, 0.16), (1.12, 0.02))),          # screen-right arm straight out, finger forward
    "pointup": (DOWN, ((0.70, 0.04), (1.02, -0.30))),        # pointing up at a signal
    "front":  (M.POSES["front"], M.POSES["front"]),        # hands together over the belly (proud, waiting)
    "both_up": (M.POSES["both_up"], M.POSES["both_up"]),
    "half_up": (M.POSES["half_up"], M.POSES["half_up"]),
    "phone":  (((0.46, 0.55), (0.12, 0.30)), ((0.46, 0.55), (0.16, 0.26))),   # phone held up at the chest, filming
    "clip":   (((0.46, 0.60), (0.06, 0.52)), DOWN),       # clipboard against the chest
    "wheel":  (((0.50, 0.50), (0.30, 0.42)), ((0.50, 0.50), (0.34, 0.40))),   # both hands forward on the controls
}

def geom(c, oy=FOOT, cx=CX):
    """the skill's own sizing (character() in make_characters.py), to find the head and the hands"""
    s = c.get("scale", 1.0); W = 200*s; H = 0.93*W; kid = c.get("kid", False)
    th = (1.0 if kid else 1.15)*H; legs = (0.95 if kid else 1.55)*H; tw = (0.80 if kid else 0.82)*W; btw = tw
    b = M.BUILDS[c.get("build", "regular")]; tw *= b["w"]; th *= b["h"]; legs *= b["legs"]*c.get("leg_len", 1.0)
    arm_k = tw/btw; hip = oy - legs; top = hip - th + 8*s; hcy = top - H*0.5 + 16*s
    return dict(s=s, W=W, H=H, th=th, tw=tw, arm_k=arm_k, top=top, hcy=hcy)

def hands(c, pose, cx=CX):
    g = geom(c, cx=cx); out = []
    for side, ((exr, eyr), (hxr, hyr)) in zip((-1, 1), POSE[pose]):
        k_e = max(g["arm_k"], 1.0) if hyr < 0 else g["arm_k"]
        el = (cx + side*exr*g["W"]*k_e, g["top"] + eyr*g["th"])
        hd = (cx + side*hxr*g["W"]*(k_e if hxr > 0.3 else 1.0), g["top"] + hyr*g["th"])
        out.append((side, el, hd))
    return out

# ---------------- hats, uniforms, props (in the skill's drawing style) ----------------
def rail_cap(color=NAVY, band=GOLD):
    """a railway crew cap: a stiff crown that wraps the skull, a gold band, a black peak on the facing side, a badge"""
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.22
        dome = M.skull_cap(hp, cx, hcy, H, base, 6*s, 1.07)
        # the crown flares a little wider than the skull at the top (a stiff cap, not a beanie)
        dome = [(cx + (x-cx)*(1.0 + 0.06*max(0.0, (base - y)/(H*0.5))), y) for x, y in dome]
        out = f'<path d="{poly(dome)}" fill="{color}"/>'
        out += f'<clipPath id="rc{int(cx)}{int(hcy)}{int(W)}"><path d="{poly(dome)}"/></clipPath><g clip-path="url(#rc{int(cx)}{int(hcy)}{int(W)})">'
        out += f'<ellipse cx="{cx-f*W*0.18:.1f}" cy="{hcy-H*0.48:.1f}" rx="{W*0.36:.1f}" ry="{H*0.12:.1f}" fill="#ffffff" opacity="0.13"/>'
        out += f'<rect x="{cx-W*0.7:.1f}" y="{base-H*0.11:.1f}" width="{W*1.4:.1f}" height="{H*0.10:.1f}" fill="{band}"/>'
        out += stroke(f"M {cx-W*0.7:.1f} {base-H*0.11:.1f} L {cx+W*0.7:.1f} {base-H*0.11:.1f}", s, 2.2, mix(band, INK, 0.45))
        out += '</g>' + ink_ring(dome, 8.5*s, 0.5)
        bx, by = cx + f*W*0.10, base - H*0.20               # badge above the band
        out += f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="{11*s:.1f}" fill="{band}" stroke="{INK}" stroke-width="{3.5*s:.1f}"/>'
        out += f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="{4*s:.1f}" fill="{mix(band, INK, 0.35)}"/>'
        peak = [(cx-f*W*0.30, base+2*s), (cx+f*W*0.10, base-2*s), (cx+f*W*0.52, base+6*s),
                (cx+f*W*0.58, base+15*s), (cx+f*W*0.20, base+22*s), (cx-f*W*0.26, base+12*s)]
        peak = catmull(peak if f > 0 else peak[::-1], 8)
        out += f'<path d="{poly(peak)}" fill="#1a1420"/>' + ink_ring(peak, 7*s, 0.4)
        out += stroke(f"M {cx-f*W*0.18:.1f} {base+9*s:.1f} Q {cx+f*W*0.15:.1f} {base+6*s:.1f} {cx+f*W*0.44:.1f} {base+12*s:.1f}", s, 2, "#5a5068")
        # gold chin cord across the front of the crown, a small button at each end
        a0, a1 = (cx - f*W*0.30, base - 3*s), (cx + f*W*0.36, base - 1*s)
        cd = f"M {a0[0]:.1f} {a0[1]:.1f} Q {cx+f*W*0.03:.1f} {base+5*s:.1f} {a1[0]:.1f} {a1[1]:.1f}"
        out += stroke(cd, s, 6.5) + stroke(cd, s, 3.6, band)
        for p in (a0, a1): out += f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="{5*s:.1f}" fill="{band}" stroke="{INK}" stroke-width="{2.4*s:.1f}"/>'
        return out
    return draw

def with_tufts(hat, color="#cfc9d6"):
    """grey hair tufts over the ears under a cap (the skill's teacher tufts, minus the lone hair)"""
    def draw(cx, hcy, W, H, s, f, hp):
        out = ""
        for side in (-1, 1):
            bx = cx + side*W*0.47
            pts = [(bx - side*6*s, hcy - H*0.16), (bx + side*13*s, hcy - H*0.12), (bx + side*17*s, hcy - H*0.0),
                   (bx + side*9*s, hcy + H*0.08), (bx + side*14*s, hcy + H*0.16), (bx - side*4*s, hcy + H*0.14)]
            pts = catmull(pts if side > 0 else pts[::-1], 10)
            out += f'<path d="{poly(pts)}" fill="{color}"/>' + ink_ring(pts, 6*s, 0.3)
        return out + hat(cx, hcy, W, H, s, f, hp)
    return draw

# ---------------- eyes for the talk frames (the character's own eyes) + accessories ----------------
def eyes_round(x, y, W, H, s, f):          # the rookie: the skill's kid eyes (round, brows up)
    return M.kid_eyes(x, y, W, H, s, f)
def eyes_stern(x, y, W, H, s, f):          # the trainer: the skill's lidded farmer eyes
    return M.farmer_eyes(x, y, W, H, s, f)
def eyes_plain(x, y, W, H, s, f):
    return M.eyes_dot(x, y, s, W*0.13)

def moustache(x, y, W, H, s, f):
    my = y + H*0.075; out = ""   # just above the mouth (ricks_eyes MOUTH_Y)
    for side in (-1, 1):
        pts = [(x, my-3*s), (x+side*16*s, my-6*s), (x+side*30*s, my+2*s), (x+side*26*s, my+9*s), (x+side*10*s, my+6*s), (x, my+4*s)]
        pts = catmull(pts if side > 0 else pts[::-1], 8)
        out += f'<path d="{poly(pts)}" fill="#cfc9d6"/>' + ink_ring(pts, 4.5*s, 0.3)
    return out
def sunglasses(x, y, W, H, s, f):
    ex = W*0.13; out = ""
    for side in (-1, 1):
        out += f'<path d="M {x+side*ex-26*s:.1f} {y-14*s:.1f} L {x+side*ex+26*s:.1f} {y-14*s:.1f} Q {x+side*ex+24*s:.1f} {y+18*s:.1f} {x+side*ex:.1f} {y+18*s:.1f} Q {x+side*ex-24*s:.1f} {y+18*s:.1f} {x+side*ex-26*s:.1f} {y-14*s:.1f} Z" fill="#141018" stroke="{INK}" stroke-width="{4.5*s:.1f}"/>'
        out += f'<path d="M {x+side*ex-14*s:.1f} {y-8*s:.1f} L {x+side*ex-4*s:.1f} {y-8*s:.1f}" stroke="#ffffff" stroke-width="{4*s:.1f}" stroke-linecap="round" opacity="0.7"/>'
    out += stroke(f"M {x-ex+26*s:.1f} {y-10*s:.1f} Q {x:.1f} {y-14*s:.1f} {x+ex-26*s:.1f} {y-10*s:.1f}", s, 5)
    return out
def blink_face(eyes_y=2):
    def face(x, y, W, H, s, f):
        return M.eyes_closed(x, y + eyes_y*s, s, W*0.13) + stroke(f"M {x-10*s:.1f} {y+H*0.24:.1f} Q {x:.1f} {y+H*0.24+3*s:.1f} {x+10*s:.1f} {y+H*0.24:.1f}", s, 5, M.DARK)
    return face

ALL_FACES = ["unimpressed", "oh", "big_laugh", "yell", "bored", "smirk", "stunned", "nervous", "content",
             "scream", "wow", "laugh", "giggle", "suspicious", "blissful", "lol"]          # the skill's library (no toothy grin)

# ---------------- the cast ----------------
GLOVE = True
CAST = [
    dict(id="trainer", rest=(0.45, -0.5), mouth="frown", seed=201, face_dir=1, torso=NAVY, pants=NAVY_D, build="chubby", scale=S,
         hat=with_tufts(rail_cap()), torso_extra=C.crew_jacket(NAVY, 1, chest="pen", chain_watch=True, belly=True), gloves=True, eyes=eyes_stern, acc=moustache,
         poses=["rest", "point", "pointup", "front", "seat_rest", "seat_point"], faces=ALL_FACES, talk=True),
    dict(id="rook", rest=(0.36, 0.0), mouth="flat", seed=202, face_dir=1, torso="#2e4486", pants=NAVY_D, build="regular", scale=S,
         hat=rail_cap("#2e4486"), behind=M.make_behind("cap", "#3b2a20", 9), torso_extra=C.crew_jacket("#2e4486", 1, shirt="#dfe9f6", tie="#c0392b", tie_stripes="#1d2a5c", btn=C.SILVER, ep=C.SILVER, ep_stripes=0, pin=False, chest="notebook", trainee=True), gloves=True, eyes=eyes_round,
         poses=["rest", "point", "both_up", "seat_rest", "seat_point", "seat_wheel", "seat_both_up"], faces=ALL_FACES, talk=True,
         extra_faces={"cool_smirk": M.with_overlay(R.face("smirk"), R.sunglasses), "cool_content": M.with_overlay(R.face("content"), R.sunglasses),
                      "cool_stunned": M.with_overlay(R.face("stunned"), R.sunglasses), "cool_oh": M.with_overlay(R.face("oh"), R.sunglasses)}),
    dict(id="cond", rest=(0.4, -0.15), mouth="flat", seed=203, face_dir=-1, torso=NAVY, pants=NAVY_D, build="slim", scale=S,
         hat=rail_cap(), torso_extra=C.crew_jacket(NAVY, -1, ep_stripes=1, chest="", whistle_cord=True, bag=True), gloves=True, eyes=M.teacher_eyes, acc=R.glasses,
         poses=["rest", "point", "seat_point"], faces=["unimpressed", "yell", "bored", "content", "oh"], talk=False),
    dict(id="guard", rest=(0.42, -0.45), mouth="frown", seed=204, face_dir=-1, torso="#5b9bd8", pants=NAVY_D, build="stocky", scale=S,
         hat=rail_cap(NAVY), torso_extra=C.platform_vest("#5b9bd8", -1), gloves=True, eyes=eyes_plain,
         poses=["rest", "point"], faces=["unimpressed", "yell", "stunned", "scream", "oh", "wow"], talk=False),
    dict(id="tourist", rest=(0.3, 0.1), mouth="smirk", seed=205, face_dir=1, torso="#ef8a2e", pants="#2f4c8a", build="regular", scale=S,
         hat=M.make_hair("cap", "#43a86b", 205), behind=M.make_behind("cap", "#c7772f", 205), torso_extra=C.tourist_hoodie("#ef8a2e", 1), gloves=False, eyes=eyes_plain,
         poses=["phone", "rest"], faces=["giggle", "big_laugh", "lol", "laugh", "wow", "oh", "content"], talk=False),
    dict(id="res1", rest=(0.35, 0.05), mouth="flat", seed=206, face_dir=1, torso="#eeeeea", pants="#4a3b33", build="slim", scale=S,
         hat=M.teacher_hair, torso_extra=C.lab_coat(1, "#7fb6e8", "#2f62c9", "#f2c230", lower=("ruler", "paper")), gloves=False, eyes=M.teacher_eyes, acc=R.glasses,
         poses=["clip", "pointup"], faces=["content", "big_laugh", "oh", "wow", "suspicious", "smirk"], talk=False),
    dict(id="res2", rest=(0.42, -0.1), mouth="smirk", seed=207, face_dir=-1, torso="#eeeeea", pants="#3a3a48", build="regular", scale=S,
         hat=M.hair_front("bob", "#1f1a1c", 207), behind=M.hair_back("bob", "#1f1a1c", 207), torso_extra=C.lab_coat(-1, "#ea6fa4", "#5b2a86", None, lanyard=True, stain_col="#2f62c9", lower=("notebook", "pencil")), gloves=False, eyes=eyes_plain,
         poses=["clip"], faces=["content", "big_laugh", "wow", "oh", "suspicious", "laugh"], talk=False),
]

def make_crowd(n=14, seed=2027):
    """adult commuters and passengers in the skill's style: suits and coats, varied builds, the skill's hair"""
    rnd = random.Random(seed); out = []
    men = ["bald", "bowl", "spiky", "messy", "curly", "cap", "beanie"]; women = ["bob", "long", "ponytail", "braids"]
    suits = ["#3a3f4f", "#2c3550", "#5a4a3e", "#4a6fa5", "#6b7280"]
    for i in range(n):
        girl = i % 3 == 1
        col = rnd.choice(suits) if rnd.random() < 0.35 else M.SHIRTS[i % len(M.SHIRTS)]
        hair = rnd.choice(M.HAIR_COLORS[:3] + ["#1f1a1c", "#1f1a1c"])
        fd = rnd.choice([-1, 1])
        d = dict(id=f"x{i:02d}", rest=(rnd.choice([0.3, 0.4, 0.5, 0.55]), rnd.choice([0.0, -0.2, -0.35, -0.5])), mouth=rnd.choice(["flat", "flat", "frown", "smirk"]), seed=400 + i*11, face_dir=fd, torso=col, pants=rnd.choice(M.PANTS),
                 build=rnd.choice(["slim", "regular", "chubby", "stocky"]), scale=S, gloves=False, eyes=eyes_plain,
                 torso_extra=C.office_suit(col, fd, tie=rnd.choice(["#c0392b", "#2f62c9", "#43a86b", "#8e5bd0"]), tie_stripes=rnd.choice([None, "#f2c230", "#f4f1ea"]), square=rnd.choice(["#f2c230", "#f4f1ea", "#ea6fa4"])) if col in suits
                             else C.shirt_plus(M.make_pattern(rnd.choice(["stripes", "dots", "plain"]), col), col, fd, pen=rnd.random() < 0.5, lanyard=rnd.random() < 0.3),
                 poses=["rest", "both_up", "seat_rest"], faces=["bored", "content", "stunned", "scream", "oh", "wow", "unimpressed", "big_laugh"], talk=False)
        if girl:
            st = rnd.choice(women); d.update(hat=M.hair_front(st, hair, 400 + i*11), behind=M.hair_back(st, hair, 400 + i*11))
        else:
            st = rnd.choice(men); hc = rnd.choice(["#d8423a", "#3f8fd6", "#43a86b", "#f2c230"]) if st in ("cap", "beanie") else hair
            d.update(hat=M.make_hair(st, hc, 400 + i*11), behind=M.make_behind(st, hair, 400 + i*11))
        out.append(d)
    return out

# ---------------- layers ----------------
def body_svg(c, pose):
    seat = pose.startswith("seat_"); arm = pose[5:] if seat else pose
    cc = dict(c); cc["face"] = lambda *a: ""; cc.pop("hat", None)
    cc["leg_len"] = same_height(c, seat)
    cc["arms"] = arms_for(c, arm); cc["id"] = f'{c["id"]}{pose}'
    body = M.character(cc, CX, FOOT)
    extra = ""
    for side, el, hd in hands(cc, arm):
        pointing = arm in ("point", "pointup") and side == 1
        if pointing:   # a short index finger along the forearm
            dx, dy = hd[0]-el[0], hd[1]-el[1]; L = math.hypot(dx, dy) or 1; ux, uy = dx/L, dy/L; s = cc["scale"]
            extra += stroke(f"M {hd[0]:.1f} {hd[1]:.1f} L {hd[0]+ux*24*s:.1f} {hd[1]+uy*24*s:.1f}", s, 7.5, INK if not c.get("gloves") else INK)
            if c.get("gloves"): extra += stroke(f"M {hd[0]:.1f} {hd[1]:.1f} L {hd[0]+ux*23*s:.1f} {hd[1]+uy*23*s:.1f}", s, 3.6, "#ffffff")
        if c.get("gloves"):
            s = cc["scale"]; extra += f'<circle cx="{hd[0]:.1f}" cy="{hd[1]:.1f}" r="{10.5*s:.1f}" fill="#ffffff" stroke="{INK}" stroke-width="{4.2*s:.1f}"/>'
        if arm == "phone" and side == 1:
            s = cc["scale"]; px, py = (hands(cc, arm)[0][2][0] + hd[0])/2, hd[1] + 2*s
            extra += f'<g transform="rotate(-6 {px:.1f} {py:.1f})"><rect x="{px-30*s:.1f}" y="{py-48*s:.1f}" width="{60*s:.1f}" height="{100*s:.1f}" rx="{9*s:.1f}" fill="#2b2f3a" stroke="{INK}" stroke-width="{5*s:.1f}"/>'
            extra += f'<circle cx="{px+14*s:.1f}" cy="{py-30*s:.1f}" r="{7*s:.1f}" fill="#141018" stroke="#6a7080" stroke-width="{2*s:.1f}"/><circle cx="{px-14*s:.1f}" cy="{py+30*s:.1f}" r="{6*s:.1f}" fill="#ff3b2f"/></g>'
        if arm == "clip" and side == -1:
            s = cc["scale"]; px, py = hd[0] + 10*s, hd[1] - 10*s
            extra += f'<g transform="rotate(8 {px:.1f} {py:.1f})"><rect x="{px-40*s:.1f}" y="{py-56*s:.1f}" width="{80*s:.1f}" height="{108*s:.1f}" rx="{6*s:.1f}" fill="#b07a46" stroke="{INK}" stroke-width="{5*s:.1f}"/>'
            extra += f'<rect x="{px-32*s:.1f}" y="{py-42*s:.1f}" width="{64*s:.1f}" height="{88*s:.1f}" fill="#f6f3ea"/>'
            extra += "".join(stroke(f"M {px-24*s:.1f} {py+(-28+k*14)*s:.1f} L {px+(18 if k % 2 else 8)*s:.1f} {py+(-28+k*14)*s:.1f}", s, 2.5, "#8a93a4") for k in range(5))
            extra += f'<rect x="{px-14*s:.1f}" y="{py-62*s:.1f}" width="{28*s:.1f}" height="{12*s:.1f}" rx="{3*s:.1f}" fill="#c9ccd2" stroke="{INK}" stroke-width="{3*s:.1f}"/></g>'
            # the hand holds it: redraw the ball hand on top
            extra += f'<circle cx="{hd[0]:.1f}" cy="{hd[1]:.1f}" r="{11*s:.1f}" fill="{INK}"/>'
    g = geom(cc)
    return M.svg_doc(body + extra, BW, BH), g

def head_box(c):
    g = geom(c); W, H = g["W"], g["H"]
    return dict(w=round(1.9*W), h=round(1.8*H), hx=round(0.95*W), hy=round(1.0*H))   # head-local canvas, head centre at (hx, hy)

def face_svg(c, fn):
    hb = head_box(c); g = geom(c); W, H, s, f = g["W"], g["H"], g["s"], c.get("face_dir", 1)
    return M.svg_doc(fn(hb["hx"] + f*W*0.10, hb["hy"] + H*0.08, W, H, s, f), hb["w"], hb["h"])

def hat_svg(c):
    hb = head_box(c); g = geom(c); W, H, s, f = g["W"], g["H"], g["s"], c.get("face_dir", 1)
    hp = M.head_shape(hb["hx"], hb["hy"], W, f, c["seed"])
    return M.svg_doc(c["hat"](hb["hx"], hb["hy"], W, H, s, f, hp), hb["w"], hb["h"])

def png(svg, path, scale):
    import cairosvg
    m = __import__("re").search(r'width="(\d+(?:\.\d+)?)"', svg); w = float(m.group(1))
    cairosvg.svg2png(bytestring=svg.encode(), write_to=path, output_width=round(w*scale))

def build(c, scale, man):
    cid = c["id"]; acc = c.get("acc"); eyes = c.get("eyes", eyes_plain)
    hb = head_box(c); entry = dict(scale=scale, face_dir=c.get("face_dir", 1), head=hb, bodies={}, faces=[], hat=bool(c.get("hat")))
    for pose in c["poses"]:
        svg, g = body_svg(c, pose); png(svg, f"{OUT}/{cid}_body_{pose}.png", scale)
        entry["bodies"][pose] = dict(hx=round(CX), hy=round(g["hcy"], 1))
    lid, tilt = c.get("rest", (0.0, 0.0)); mouth = c.get("mouth", "flat")
    faces = {k: R.face(k, lid, tilt, mouth) for k in c["faces"]}
    faces["blink"] = R.face("blink", lid, tilt, mouth)
    if c.get("talk"):
        for st in (0, 1, 2): faces[f"talk_{st}"] = R.talk_face(R.talk_eyes(lid, tilt), st, mouth)
    faces.update(c.get("extra_faces", {}))
    for k, fn in faces.items():
        if acc and not k.startswith("cool_"): fn = M.with_overlay(fn, acc)
        png(face_svg(c, fn), f"{OUT}/{cid}_face_{k}.png", scale); entry["faces"].append(k)
    if c.get("hat"): png(hat_svg(c), f"{OUT}/{cid}_hat.png", scale)
    man[cid] = entry

def lineup(path, chars):
    """a check sheet: every character fully composed (rest pose, first face, hat), side by side"""
    parts = []
    for i, c in enumerate(chars):
        x = 300 + i*420; cc = dict(c); cc["face"] = R.face(c["faces"][0], *c.get("rest", (0.0, 0.0)), c.get("mouth", "flat")); acc = c.get("acc"); cc["leg_len"] = same_height(c)
        if acc: cc["face"] = M.with_overlay(cc["face"], acc)
        cc["arms"] = arms_for(c, c["poses"][0] if not c["poses"][0].startswith("seat") else "rest"); cc["id"] = c["id"] + "L"
        parts.append(M.character(cc, x, 1030))
        parts.append(f'<text x="{x}" y="1100" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="34" fill="{INK}">{c["id"]}</text>')
    svg = M.svg_doc("".join(parts), 300*2 + 420*(len(chars)-1), 1150, bg="#f3f0ea")
    import cairosvg; cairosvg.svg2png(bytestring=svg.encode(), write_to=path, output_width=1800)

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[1:]
    man = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) and only else {}
    crowd = make_crowd()
    for c in CAST + crowd:
        if only and not any(c["id"].startswith(p) for p in only): continue
        build(c, 1.5 if c in CAST else 1.0, man); print("built", c["id"], flush=True)
    json.dump(dict(sorted(man.items())), open(MANIFEST, "w"), indent=1)
    open(MANIFEST.replace(".json", ".ts"), "w").write("// Generated by pointing-short/chars/make_pointing.py: layer manifest of public/pointing/chars (base px: body canvas 800x1000,\n// soles at y=955; PNGs at `scale` x base; head-local face/hat boxes with the head centre at head.hx/hy).\nexport type SpriteEntry = { scale: number; face_dir: number; head: { w: number; h: number; hx: number; hy: number }; bodies: Record<string, { hx: number; hy: number }>; faces: string[]; hat: boolean };\nexport const MAN: Record<string, SpriteEntry> = " + json.dumps(dict(sorted(man.items()))) + ";\n")
    if not only or "lineup" in only:
        lineup(os.environ.get("LINEUP", "/tmp/pointing_lineup.png"), CAST)
        lineup(os.environ.get("LINEUP2", "/tmp/pointing_crowd.png"), crowd[:8])
    print("done")
