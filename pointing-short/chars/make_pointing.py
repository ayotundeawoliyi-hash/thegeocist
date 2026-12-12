"""Cast for "Why Japanese Train Drivers Point at Nothing", drawn ONLY with the ricks-clips project's make_characters.py
(the ricks-clips-3d-video skill's generator, copied unchanged next to this file): white round bean heads, plum ink #241726, barrel torsos with the gradient /
weave / grain / dashed hem, arms from the shoulder on the torso outline, round ball hands, thick dark legs with the
foot bending forward, the skill's face library (face_lib2) and its talk frames (talk_face).

Characters are added the way the project says (one dict per character: id, seed, face_dir, torso, pants, build, face,
hat, behind, torso_extra, scale, arms with "near"/"far" poses). The clothes are our own, built like the project's
(torso_extra layers in coats.py). Hands are plain black balls, no fingers and no gloves, like theirs.
Seated people are the same drawing with short legs (leg_len), which is how a sitting person reads from the front.

The video swaps faces every few frames, so each character is written as layers:
  <id>_body_<pose>.png  the whole character with a blank face and no hat (head centre in the manifest)
  <id>_face_<kind>.png  the face alone, in a head-local box
  <id>_hat.png          the hat / hair front, in the same head-local box
Run:  python3 make_pointing.py   ->  iceland-short/public/pointing/chars/*.png + src/videos/pointing/sprites.json
"""
import os, sys, math, random, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import make_characters as M
from make_characters import INK, mix, stroke, poly, catmull, ink_ring, face_lib2, talk_face, eye, tapered
import coats as C
import ricks_eyes as R    # Rick's Clips eyes: tall ovals under a flat lid line, thick brow dashes

ROOT = "/home/user/thegeocist/iceland-short"
OUT = f"{ROOT}/public/pointing/chars"
MANIFEST = f"{ROOT}/src/videos/pointing/sprites.json"
BW, BH, FOOT = 800, 1000, 955          # body canvas (base px), soles at y = 955
CX = BW / 2
S = 1.30                               # adult scale (head 260 px wide in the base canvas)
NAVY, NAVY_D, GOLD = "#26386e", "#1c2550", "#e9b949"

# ---------------- one height for everyone ----------------
# Every figure is the same size: one scale (S), and the legs are fitted so every head sits exactly as high as a
# "regular" figure's, standing or seated. The project's "thin" build is a head taller, so narrow people use "slim":
# narrow but no taller (added here, the generator file stays as it is).
M.BUILDS.setdefault("slim", dict(w=0.78, h=0.96, legs=0.76, egg=0.0))
def same_height(c, seated=False):
    b, r = M.BUILDS[c.get("build", "regular")], M.BUILDS["regular"]
    # a regular figure's torso + legs, in head heights; seated, the hip sits ~0.33 m up (half the standing leg)
    target = 1.15*r["h"] + 1.55*r["legs"]*(0.50 if seated else 1.0)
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
    # acting poses (the user: lively, never just standing there bored)
    "point_h": (DOWN, ((0.58, 0.40), (0.84, 0.30))),           # in-between: the arm on its way up to a point
    "cross":  (((0.44, 0.58), (-0.16, 0.40)), ((0.44, 0.52), (-0.18, 0.46))),   # arms folded across the chest (smug, proud)
    "hips":   (((0.64, 0.42), (0.34, 0.78)), ((0.64, 0.42), (0.34, 0.78))),     # hands on hips
    "shrug":  (((0.46, 0.52), (0.78, 0.22)), ((0.46, 0.52), (0.78, 0.22))),     # palms out, "what?"
    "wave":   (DOWN, ((0.66, -0.02), (0.80, -0.52))),           # one hand up high
    "present": (((0.50, 0.40), (0.66, 0.12)), ((0.50, 0.40), (0.66, 0.12))),    # both hands up and out ("ta-da")
    # a four-frame walk: contact, passing, contact, passing (legs from STRIDE), the arms swinging a little
    "walk1":  (((0.47, 0.55), (0.42, 0.92)), ((0.47, 0.55), (0.56, 0.90))),
    "walk2":  (DOWN, DOWN),
    "walk3":  (((0.47, 0.55), (0.56, 0.90)), ((0.47, 0.55), (0.42, 0.92))),
    "walk4":  (DOWN, DOWN),
}
STRIDE = {"walk1": {"near": (18, 0), "far": (-18, 3)}, "walk2": {"near": (0, 0), "far": (6, 30)},
          "walk3": {"near": (-14, 3), "far": (14, 0)}, "walk4": {"near": (6, 30), "far": (0, 0)}}
WALK = ["walk1", "walk2", "walk3", "walk4"]
# no pose puts a hand over the face (the user: the face does the acting)

def geom(c, oy=FOOT, cx=CX):
    """the skill's own sizing (character() in make_characters.py), to find the head and the hands"""
    s = c.get("scale", 1.0); W = 200*s; H = 0.93*W; kid = c.get("kid", False)
    th = (1.0 if kid else 1.15)*H; legs = (0.95 if kid else 1.55)*H; tw = (0.80 if kid else 0.82)*W; btw = tw
    b = M.BUILDS[c.get("build", "regular")]; tw *= b["w"]; th *= b["h"]; legs *= b["legs"]*c.get("leg_len", 1.0)
    arm_k = tw/btw; hip = oy - legs; top = hip - th + 8*s; hcy = top - H*0.5 + 16*s
    return dict(s=s, W=W, H=H, th=th, tw=tw, arm_k=arm_k, top=top, hcy=hcy)

def hands(c, pose, cx=CX, oy=FOOT):
    g = geom(c, oy, cx); out = []
    for side, ((exr, eyr), (hxr, hyr)) in zip((-1, 1), POSE[pose]):
        k_e = max(g["arm_k"], 1.0) if hyr < 0 else g["arm_k"]
        el = (cx + side*exr*g["W"]*k_e, g["top"] + eyr*g["th"])
        hd = (cx + side*hxr*g["W"]*(k_e if hxr > 0.3 else 1.0), g["top"] + hyr*g["th"])
        out.append((side, el, hd))
    return out

# ---------------- hats, uniforms, props (in the skill's drawing style) ----------------
def rail_cap(color=NAVY, band=GOLD, peak="#1a1420"):
    """their uniform cap (measured on the traffic officer): it SITS ON TOP of the head, the face and brows fully
    clear below it. A crown that flares wider than the head with a rounded top, a narrow band with a gold cord, a
    short dark peak at the front and one big badge. No hair shows under it."""
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.27                                   # bottom of the band
        bt = base - H*0.085                                   # top of the band
        top = base - H*0.36
        sx = cx + f*W*0.03                                    # the cap turns a little with the face
        crown = [(sx - W*0.44, bt + 2*s), (sx - W*0.56, top + H*0.10), (sx - W*0.40, top), (sx, top - H*0.03),
                 (sx + W*0.40, top), (sx + W*0.56, top + H*0.10), (sx + W*0.44, bt + 2*s)]
        crown = M.catmull(crown + [(sx, bt + H*0.02)], 10)
        out = f'<path d="{poly(crown)}" fill="{color}"/>' + ink_ring(crown, 8*s, 0.45)
        bandp = [(sx - W*0.45, bt), (sx, bt + H*0.03), (sx + W*0.45, bt), (sx + W*0.46, base), (sx, base + H*0.035), (sx - W*0.46, base)]
        bandp = M.catmull(bandp, 8)
        out += f'<path d="{poly(bandp)}" fill="#1a1420"/>' + ink_ring(bandp, 6*s, 0.4)
        out += stroke(f"M {sx-W*0.42:.1f} {bt+H*0.035:.1f} Q {sx:.1f} {bt+H*0.075:.1f} {sx+W*0.42:.1f} {bt+H*0.035:.1f}", s, 3.4, band)
        pk = [(sx - W*0.34 + f*W*0.04, base - 2*s), (sx + f*W*0.04, base + H*0.02), (sx + W*0.34 + f*W*0.04, base - 2*s),
              (sx + W*0.30 + f*W*0.06, base + H*0.05), (sx + f*W*0.05, base + H*0.085), (sx - W*0.30 + f*W*0.02, base + H*0.05)]
        pk = M.catmull(pk, 8)
        out += f'<path d="{poly(pk)}" fill="{peak}"/>' + ink_ring(pk, 6*s, 0.4)
        bx, by, r = sx + f*W*0.02, bt - H*0.13, W*0.075             # the badge, big and plain
        out += f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="{r:.1f}" fill="{band}" stroke="{INK}" stroke-width="{4.2*s:.1f}"/>'
        out += f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="{r*0.42:.1f}" fill="{mix(band, INK, 0.30)}"/>'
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
             "scream", "wow", "laugh", "giggle", "suspicious", "blissful", "lol", "angry",
             "neutral", "smile", "happy", "grin"]          # the skill's library (no toothy grin)

# ---------------- the cast ----------------
GLOVE = True
# hair colours (the user: no bald heads; older men get grey hair, like the reference boss)
GREY, BLACK, BROWN, DBROWN = "#a39fae", "#2a2430", "#6b4a32", "#3e2c24"
CAST = [
    dict(id="trainer", rest=(0.0, 0.0), mouth="frown", seed=201, face_dir=1, torso=NAVY, pants=NAVY_D, build="regular", scale=S,
         hat=rail_cap(), torso_extra=C.plain_jacket(NAVY, 1, lapel=False), gloves=True, eyes=eyes_stern, show="point",
         poses=["rest", "point", "point_h", "pointup", "front", "cross", "hips", "shrug", "present", "wave"], faces=ALL_FACES, talk=True),
    dict(id="rook", rest=(0.0, 0.0), mouth="flat", seed=202, face_dir=1, torso="#2e4486", pants=NAVY_D, build="slim", scale=S,
         hat=rail_cap("#2e4486"), torso_extra=C.plain_jacket("#2e4486", 1, shirt="#dfe9f6", tie="#c0392b", btn=C.SILVER, mark=True, lapel=False), gloves=True, eyes=eyes_round,
         poses=["rest", "point", "both_up", "shrug", "seat_rest", "seat_point", "seat_point_h", "seat_wheel", "seat_both_up", "seat_cross", "seat_shrug"], faces=ALL_FACES, talk=True,
         extra_faces={"cool_smirk": M.with_overlay(R.face("smirk"), R.sunglasses), "cool_grin": M.with_overlay(R.face("grin"), R.sunglasses),
                      "cool_neutral": M.with_overlay(R.face("neutral"), R.sunglasses)}),
    dict(id="cond", rest=(0.0, 0.0), mouth="flat", seed=203, face_dir=-1, torso=NAVY, pants=NAVY_D, build="slim", scale=S,
         hat=rail_cap(), torso_extra=C.plain_jacket(NAVY, -1, bag=True, lapel=False), gloves=True, eyes=M.teacher_eyes,
         poses=["rest", "point", "point_h", "hips", "wave"], faces=ALL_FACES, talk=False),
    dict(id="guard", rest=(0.0, 0.0), mouth="frown", seed=204, face_dir=-1, torso="#5b9bd8", pants=NAVY_D, build="stocky", scale=S,
         hat=rail_cap(NAVY), torso_extra=C.plain_vest("#5b9bd8", -1), gloves=True, eyes=eyes_plain, show="point",
         poses=["rest", "point", "point_h", "both_up", "shrug"], faces=ALL_FACES, talk=False),
    dict(id="tourist", rest=(0.0, 0.0), mouth="smirk", seed=205, face_dir=1, torso="#ef8a2e", pants="#2f4c8a", build="regular", scale=S,
         hat=M.make_hair("cap", "#43a86b", 205), torso_extra=C.plain_tee("#ef8a2e", 1), gloves=False, eyes=eyes_plain,
         poses=["phone", "rest", "point", "shrug"] + WALK, faces=ALL_FACES, talk=False),
    dict(id="res1", rest=(0.0, 0.0), mouth="flat", seed=206, face_dir=1, torso="#eeeeea", pants="#4a3b33", build="slim", scale=S,
         hat=R.hair(GREY), torso_extra=C.plain_labcoat(1, "#7fb6e8", "#2f62c9"), gloves=False, eyes=M.teacher_eyes,
         poses=["clip", "pointup", "both_up", "shrug"], faces=ALL_FACES, talk=False),
    dict(id="res2", rest=(0.0, 0.0), mouth="smirk", seed=207, face_dir=-1, torso="#eeeeea", pants="#3a3a48", build="regular", scale=S,
         hat=R.hair(BLACK, -1), torso_extra=C.plain_labcoat(-1, "#f2c230", None, lanyard="#5b2a86"), gloves=False, eyes=eyes_plain,
         poses=["clip", "both_up", "point"], faces=ALL_FACES, talk=False),
]

def make_crowd(n=30, seed=2027):
    """commuters in Rick's look: men only (their videos hardly have women), plain suits and shirts, varied builds,
    their hair caps (black, browns, grey for the older ones), a few caps and beanies with hair under them"""
    rnd = random.Random(seed); out = []
    suits = ["#3a3f4f", "#2c3550", "#5a4a3e", "#4a6fa5", "#6b7280"]
    hairs = [BLACK, BLACK, DBROWN, BROWN, GREY]
    for i in range(n):
        col = rnd.choice(suits) if rnd.random() < 0.45 else M.SHIRTS[i % len(M.SHIRTS)]
        fd = rnd.choice([-1, 1]); tie = rnd.choice(["#c0392b", "#2f62c9", "#43a86b", "#8e5bd0"])
        d = dict(id=f"x{i:02d}", rest=(0.0, 0.0), mouth=rnd.choice(["flat", "flat", "frown", "smirk"]), seed=400 + i*11, face_dir=fd, torso=col, pants=rnd.choice(M.PANTS),
                 build=rnd.choice(["slim", "regular", "regular", "stocky"]), scale=S, gloves=False, eyes=eyes_plain,
                 torso_extra=C.plain_jacket(col, fd, tie=tie, btn=mix(col, INK, 0.45), n_btn=2) if col in suits
                             else C.plain_shirt(col, fd, tie=tie if rnd.random() < 0.3 else None),
                 poses=["rest", "both_up", "seat_rest", "point", "shrug"] + WALK, faces=["bored", "content", "stunned", "scream", "oh", "wow", "unimpressed", "big_laugh", "laugh", "nervous", "smirk", "neutral", "smile", "happy", "grin"], talk=False)
        hc = rnd.choice(hairs); part = rnd.choice([-1, 1]); r = rnd.random()
        style = "part" if hc == GREY else ("sweep", "bowl")[i % 2]
        if r < 0.18:
            d.update(hat=R.hair_under(M.make_hair(rnd.choice(["cap", "beanie"]), rnd.choice(["#d8423a", "#3f8fd6", "#43a86b", "#f2c230"]), 400 + i*11), hc, part, style))
        else:
            d.update(hat=R.hair(hc, part, style))
        out.append(d)
    return out

# ---------------- layers ----------------
def body_svg(c, pose):
    inner, g = body_inner(c, pose)
    return M.svg_doc(inner, BW, BH), g

def body_inner(c, pose, cx=CX, oy=FOOT, face=None, hat=False):
    """the figure with its real hands: plain black balls, the phone, the clipboard. The layers pass a
    blank face and no hat; the lineup passes both"""
    seat = pose.startswith("seat_"); arm = pose[5:] if seat else pose
    cc = dict(c); cc["face"] = face or (lambda *a: "")
    if not hat: cc.pop("hat", None)
    cc["leg_len"] = same_height(c, seat)
    cc["arms"] = arms_for(c, arm); cc["id"] = f'{c["id"]}{pose}{int(cx)}'; cc["stride"] = STRIDE.get(arm, {})
    body = M.character(cc, cx, oy)
    extra = ""
    for side, el, hd in hands(cc, arm, cx, oy):
        # hands are plain black balls like theirs (the user: "black hand like rick clips, no fingers"): no pointing
        # finger and no white gloves; a point is the whole arm reaching out
        if arm == "phone" and side == 1:
            s = cc["scale"]; px, py = (hands(cc, arm, cx, oy)[0][2][0] + hd[0])/2, hd[1] + 2*s
            extra += f'<g transform="rotate(-6 {px:.1f} {py:.1f})"><rect x="{px-30*s:.1f}" y="{py-48*s:.1f}" width="{60*s:.1f}" height="{100*s:.1f}" rx="{9*s:.1f}" fill="#2b2f3a" stroke="{INK}" stroke-width="{5*s:.1f}"/>'
            extra += f'<circle cx="{px+14*s:.1f}" cy="{py-30*s:.1f}" r="{7*s:.1f}" fill="#141018" stroke="#6a7080" stroke-width="{2*s:.1f}"/><circle cx="{px-14*s:.1f}" cy="{py+30*s:.1f}" r="{6*s:.1f}" fill="#ff3b2f"/></g>'
        if arm == "clip" and side == -1:
            s = cc["scale"]; px, py = hd[0] + 34*s, hd[1] - 10*s
            # the board is held to read, so we see its BACK (the user: "show back, the front is unrealistic"): brown
            # hardboard with grain, an asset sticker, the clip's hinge at the top and the paper's edge peeking over it
            extra += f'<g transform="rotate(8 {px:.1f} {py:.1f})">'
            extra += f'<rect x="{px-30*s:.1f}" y="{py-60*s:.1f}" width="{60*s:.1f}" height="{10*s:.1f}" fill="#f6f3ea" stroke="{INK}" stroke-width="{2.5*s:.1f}"/>'
            extra += f'<rect x="{px-40*s:.1f}" y="{py-56*s:.1f}" width="{80*s:.1f}" height="{108*s:.1f}" rx="{6*s:.1f}" fill="#9c6634" stroke="{INK}" stroke-width="{5*s:.1f}"/>'
            extra += "".join(stroke(f"M {px-34*s:.1f} {py+(-40+k*19)*s:.1f} Q {px:.1f} {py+(-37+k*19+(3 if k % 2 else -3))*s:.1f} {px+34*s:.1f} {py+(-41+k*19)*s:.1f}", s, 2.2, "#7d4f27") for k in range(5))
            extra += f'<rect x="{px+6*s:.1f}" y="{py+26*s:.1f}" width="{24*s:.1f}" height="{14*s:.1f}" rx="{2*s:.1f}" fill="#eeeeea" stroke="#5a3a1c" stroke-width="{1.5*s:.1f}"/>'
            extra += "".join(f'<rect x="{px+(9+k*3.2)*s:.1f}" y="{py+29*s:.1f}" width="{(1.4 if k % 3 else 2.2)*s:.1f}" height="{8*s:.1f}" fill="#3a3a3a"/>' for k in range(6))
            extra += f'<rect x="{px-16*s:.1f}" y="{py-58*s:.1f}" width="{32*s:.1f}" height="{9*s:.1f}" rx="{3*s:.1f}" fill="#aeb3ba" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
            extra += f'<circle cx="{px-9*s:.1f}" cy="{py-53.5*s:.1f}" r="{2.2*s:.1f}" fill="#6c7279"/><circle cx="{px+9*s:.1f}" cy="{py-53.5*s:.1f}" r="{2.2*s:.1f}" fill="#6c7279"/></g>'
            # the hand holds it: redraw the ball hand on top
            extra += f'<circle cx="{hd[0]:.1f}" cy="{hd[1]:.1f}" r="{11*s:.1f}" fill="{INK}"/>'
    return body + extra, geom(cc, oy, cx)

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
        if os.environ.get("FACES_ONLY") and cid in man and pose in man[cid]["bodies"]:
            entry["bodies"][pose] = man[cid]["bodies"][pose]; continue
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
        x = 300 + i*420; fc = R.face(c["faces"][0], *c.get("rest", (0.0, 0.0)), c.get("mouth", "flat"))
        pose = c.get("show", c["poses"][0] if not c["poses"][0].startswith("seat") else "rest")
        parts.append(body_inner(c, pose, x, 1030, fc, True)[0])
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
