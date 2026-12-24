"""Cast for "To Save His Oranges, He Covered Them in Ice", drawn ONLY with the ricks-clips project's make_characters.py
(the skill's generator, copied unchanged next to this file), the same way as the Japan pointing cast
(pointing-short/chars/make_pointing.py): white round bean heads, plum ink, barrel torsos, arms from the shoulder,
round ball hands, thick dark legs, Rick's eyes and brows (ricks_eyes.py), hair on everyone, men only.

Cast: the farmer (flannel jacket), the farmer in his pajamas (3 a.m.), the neighbour (denim jacket; the only one who
talks), three friends (puffer, parka, parka), seated for the show. No hats (the user: "no hat please, hair please"):
each man has his own Rick-style hair (hats.py) drawn in the hat layer: the farmer a slicked near-black plum cap with a
side part (the same in his pajamas), the neighbour a grey quiff, the friends a blond bowl cut, a ginger crop of spikes
and the dad's short brown hair.
Props held in the hands are drawn here: the neighbour's lighting torch, a crumpled bag of crisps, a hand warmer.
Run:  python3 make_oranges.py   ->  iceland-short/public/oranges/chars/*.png + src/videos/oranges/sprites.json/.ts
"""
import os, sys, math, random, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import make_characters as M
from make_characters import INK, mix, stroke, poly, catmull, ink_ring, face_lib2, talk_face, eye, tapered
import coats as C
import ricks_eyes as R
import hats as HT       # the hat layer: Rick-style hair (slick, quiff, bowl, spiky, short) hugging the head outline

ROOT = "/home/user/thegeocist/iceland-short"
OUT = f"{ROOT}/public/oranges/chars"
MANIFEST = f"{ROOT}/src/videos/oranges/sprites.json"
BW, BH, FOOT = 800, 1000, 955          # body canvas (base px), soles at y = 955
CX = BW / 2
S = 1.30                               # adult scale (head 260 px wide in the base canvas)
NAVY, NAVY_D, GOLD = "#26386e", "#1c2550", "#e9b949"

# ---------------- one height for everyone ----------------
# Every figure is the same size: one scale (S), and the legs are fitted so every head sits exactly as high as a
# "regular" figure's, standing or seated. The project's "thin" build is a head taller, so narrow people use "slim":
# narrow but no taller (added here, the generator file stays as it is).
M.BUILDS.setdefault("slim", dict(w=0.78, h=0.96, legs=0.76, egg=0.0))
# his torso widths (with the ink): the dad 0.78 W, the bowler man 0.66, the cop 0.80 -> slim ~0.70, regular ~0.76,
# stocky and chubby capped at 0.85 (chubby was 0.89, regular 0.78)
M.BUILDS["chubby"] = dict(M.BUILDS["chubby"], w=0.955)
M.BUILDS["regular"] = dict(M.BUILDS["regular"], w=0.86)
# Their figures, measured on the coaster kid, the captain and the chef (full-body frames): the torso is an egg-shaped
# bean, narrower at the round shoulders and widest low down, with a round bottom; the legs are near-black sticks,
# straight, with only a stub of a foot; no shine line on the legs. Proportions (3.5 heads tall, torso ~1 head, legs
# ~1.5 heads) already matched and stay as they are.
def rick_bean(cx, top, w, h, f, seed, egg=0.0):
    # his pill (the dad, the bowler man, the cop): narrow round shoulders (just under the chin 0.84 of the widest),
    # widest at 60-80 % of the height, the bottom fifth a half-ellipse
    ctrl = [(0.00, 0.00), (0.28, 0.02), (0.39, 0.12), (0.46, 0.35), (0.505, 0.62), (0.50, 0.80), (0.42, 0.93), (0.24, 1.00),
            (0.00, 1.02), (-0.24, 1.00), (-0.42, 0.93), (-0.50, 0.80), (-0.505, 0.62), (-0.46, 0.35), (-0.39, 0.12), (-0.28, 0.02)]
    pts = [(cx + x*w*(1 + egg*0.35*math.sin(math.pi*y))*f + f*(y - 0.5)*w*-0.04, top + y*h) for x, y in ctrl]
    if f < 0: pts = pts[::-1]
    return M.wobble(M.catmull(pts), w*0.010, seed)
M.bean_shape = rick_bean
# Rick's legs (the dad, the burglar, the cop): 0.053-0.059 W thick, 0.25-0.34 W apart at the hem spreading to 0.38-0.53 W
# at the feet -> leg_w 11 (0.052 W, was 9) and ankles at 0.30 of the torso width (was 0.24)
# Round 2 (his figures measured at the same head width): legs straight, 0.30 W apart at the hem -> 0.36-0.39 at the
# ankles (ankle 0.25 of the torso width, was 0.30 -> 0.44-0.46 W), feet short ink ticks 0.12 W (toe 24, was 9 = 0.04 W)
# Rick's legs again (user: our hook feet "aint like that"): straight sticks ~0.06 W thick, near parallel, flat on the floor
LEGS = dict(pants="#2a1d26", toe=24, leg_shine=False, far_leg_light=0.06, ankle=0.21, leg_w=12.5)

# his legs, hem to sole: the dad 1.28 W, the bowler man 1.15, the cop's ~1.2 (mean 1.24); ours were 1.35 at 1.25
# (3.18 W skull to sole against his 2.95-3.0) -> 1.15 gives 1.24 W
LEG_K = 1.15
def same_height(c, seated=False):
    b, r = M.BUILDS[c.get("build", "regular")], M.BUILDS["regular"]
    # a regular figure's torso + legs, in head heights; seated, the hip sits ~0.33 m up (half the standing leg).
    # Standing legs are 1.25x the old ones: Rick's everyday figures measure 1.13-1.31 (mean 1.24) head widths from the
    # hem to the sole and 3.1 head widths in all; ours were 0.93-1.02 and 2.82 (the user: "his is like taller")
    target = 1.15*r["h"] + 1.55*r["legs"]*(0.50 if seated else LEG_K)
    return max(0.25, (target - 1.15*b["h"]) / (1.55*b["legs"]))

# ---------------- arm poses: (left side, right side), each (elbow, hand) in head widths / torso heights ----------------
def arms_for(c, pose):
    """the generator's own per-arm poses: "near" is the arm on the side the figure faces"""
    left, right = POSE[pose]
    return {"near": right, "far": left} if c.get("face_dir", 1) > 0 else {"near": left, "far": right}

# a hanging arm (his): hand at hem level with a soft elbow that stands 0.03-0.06 W off the torso outline, so arm and
# outline never fuse into one dark band (the kit's "down" elbow sat on the outline)
DOWN = ((0.535, 0.55), (0.50, 0.96))
POSE = {
    "rest":   (DOWN, DOWN),
    "point":  (DOWN, ((0.74, 0.16), (1.12, 0.02))),          # screen-right arm straight out, finger forward
    "pointup": (DOWN, ((0.70, 0.04), (1.02, -0.30))),        # pointing up at a signal
    "front":  (M.POSES["front"], M.POSES["front"]),        # hands together over the belly (proud, waiting)
    # a startle flinch (P090 "arms up", body in place): elbows jump out low, hands up beside the jaw, palms out; not a
    # hands-up surrender over the head (the user: "this part ain't Rick's Clips")
    "both_up": (((0.70, 0.36), (0.74, -0.04)), ((0.70, 0.36), (0.74, -0.04))),
    "half_up": (M.POSES["half_up"], M.POSES["half_up"]),
    "phone":  (((0.46, 0.55), (0.12, 0.30)), ((0.46, 0.55), (0.16, 0.26))),   # phone held up at the chest, filming
    "clip":   (((0.46, 0.60), (0.06, 0.52)), DOWN),       # clipboard against the chest
    "wheel":  (((0.50, 0.50), (0.30, 0.42)), ((0.50, 0.50), (0.34, 0.40))),   # both hands forward on the controls
    # acting poses (the user: lively, never just standing there bored)
    "point_h": (DOWN, ((0.58, 0.40), (0.84, 0.30))),           # in-between: the arm on its way up to a point
    "cross":  (((0.44, 0.58), (-0.16, 0.40)), ((0.44, 0.52), (-0.18, 0.46))),   # arms folded across the chest (smug, proud)
    # hands on hips, his way: elbows well out (0.15-0.30 W past the torso edge), hands at the side at 0.8 of the torso
    "hips":   (((0.80, 0.42), (0.36, 0.80)), ((0.80, 0.42), (0.36, 0.80))),
    # his wide two-arm shrug ("Not really."): hands at shoulder height about 0.9 W out
    "shrug":  (((0.58, 0.50), (0.90, 0.16)), ((0.58, 0.50), (0.90, 0.16))),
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
    arm_k = tw/btw; hip = oy - legs + c.get("hip_drop", 0.0)*s; top = hip - th + 8*s; hcy = top - H*0.5 + 16*s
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
def grey_moustache(x, y, W, H, s, f):
    """the neighbour's bushy grey moustache, sitting above his mouth (it never hides the lip flap)"""
    my = y + H*0.02; out = ""      # under the nose line, ABOVE the mouth: the lip flap stays visible
    for side in (-1, 1):
        pts = [(x + f*2*s, my-4*s), (x+side*15*s, my-7*s), (x+side*29*s, my-1*s), (x+side*26*s, my+6*s), (x+side*10*s, my+3*s), (x + f*2*s, my+1*s)]
        pts = catmull(pts if side > 0 else pts[::-1], 8)
        out += f'<path d="{poly(pts)}" fill="#bdb8c6"/>' + ink_ring(pts, 4.2*s, 0.3)
    return out
def goatee(color="#9a6a2a"):
    """a small chin goatee well below the mouth"""
    def fn(x, y, W, H, s, f):
        gx, gy = x + f*W*0.01, y + H*0.20
        pts = catmull([(gx - 15*s, gy), (gx + 15*s, gy), (gx + 9*s, gy + 20*s), (gx, gy + 27*s), (gx - 9*s, gy + 20*s)], 8)
        return f'<path d="{poly(pts)}" fill="{color}"/>' + ink_ring(pts, 4.2*s, 0.3)
    return fn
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
             "neutral", "smile"]          # no grin or happy faces (the user rejected them)          # the skill's library (no toothy grin)
# Rick's expressions measured on his cop and 16 face crops (ricks_eyes.spec): new eyes and brows, old mouths only
ALL_FACES += ["one_brow", "stern", "slit", "alarmed", "look_up", "worried", "eyes_shut", "determined", "smug"]

# ---------------- hats, clothes, props for the orange-grove cast ----------------
def cowboy_hat(color="#8a5a32", band="#3a2418"):
    """a cowboy hat sitting ON the head (face and brows clear): a pinched crown and a wide brim curling up at the sides"""
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.28; sx = cx + f*W*0.03
        dark = mix(color, INK, 0.30)
        brim = [(sx - W*0.86, base - H*0.10), (sx - W*0.62, base + H*0.02), (sx, base + H*0.06), (sx + W*0.62, base + H*0.02),
                (sx + W*0.86, base - H*0.10), (sx + W*0.70, base - H*0.02), (sx, base - H*0.03), (sx - W*0.70, base - H*0.02)]
        brim = M.catmull(brim, 10)
        crown = [(sx - W*0.40, base - H*0.01), (sx - W*0.44, base - H*0.30), (sx - W*0.26, base - H*0.42), (sx - W*0.06, base - H*0.36),
                 (sx + W*0.08, base - H*0.43), (sx + W*0.30, base - H*0.40), (sx + W*0.44, base - H*0.28), (sx + W*0.40, base - H*0.01)]
        crown = M.catmull(crown, 10)
        out = f'<path d="{poly(crown)}" fill="{color}"/>' + ink_ring(crown, 7*s, 0.45)
        out += stroke(f"M {sx-W*0.04:.1f} {base-H*0.36:.1f} Q {sx:.1f} {base-H*0.22:.1f} {sx+W*0.02:.1f} {base-H*0.12:.1f}", s, 3.0, dark)
        out += f'<path d="M {sx-W*0.41:.1f} {base-H*0.10:.1f} Q {sx:.1f} {base-H*0.06:.1f} {sx+W*0.41:.1f} {base-H*0.10:.1f} L {sx+W*0.40:.1f} {base-H*0.01:.1f} Q {sx:.1f} {base+H*0.02:.1f} {sx-W*0.40:.1f} {base-H*0.01:.1f} Z" fill="{band}"/>'
        out += f'<path d="{poly(brim)}" fill="{mix(color, "#ffffff", 0.08)}"/>' + ink_ring(brim, 7*s, 0.45)
        return out
    return draw

def night_cap(color="#4f7fd0", cuff="#f4f1ea", pom="#f4f1ea"):
    """a floppy pajama night cap: a soft cone flopping over to the back side, a rolled cuff, one pompom"""
    def draw(cx, hcy, W, H, s, f, hp):
        base = hcy - H*0.26; sx = cx
        cone = [(sx - W*0.47, base), (sx - W*0.36, base - H*0.30), (sx - W*0.05, base - H*0.48), (sx - f*W*0.40, base - H*0.62),
                (sx - f*W*0.72, base - H*0.42), (sx - f*W*0.62, base - H*0.36), (sx + W*0.20, base - H*0.36), (sx + W*0.45, base - H*0.20), (sx + W*0.47, base)]
        if f < 0: cone = [(2*sx - x, y) for x, y in cone][::-1]
        cone = M.catmull(cone, 10)
        out = f'<path d="{poly(cone)}" fill="{color}"/>' + ink_ring(cone, 7*s, 0.45)
        cu = M.catmull([(sx - W*0.50, base + H*0.02), (sx, base + H*0.05), (sx + W*0.50, base + H*0.02), (sx + W*0.49, base - H*0.08), (sx, base - H*0.06), (sx - W*0.49, base - H*0.08)], 8)
        out += f'<path d="{poly(cu)}" fill="{cuff}"/>' + ink_ring(cu, 6*s, 0.4)
        px, py = sx - f*W*0.70, base - H*0.40
        out += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{W*0.10:.1f}" fill="{pom}" stroke="{INK}" stroke-width="{6*s:.1f}"/>'
        return out
    return draw

def _his(svg, base):
    """his inner lines: pocket outlines, flaps, collars and plackets in the garment's own dark shade, never black
    (0.010-0.015 W)"""
    return svg.replace(f'stroke="{INK}"', f'stroke="{C.shade_line(base)}"')

def flannel(base, f, check="#2a1a1e"):
    """a flannel work jacket: wide dark check bands (a few broad stripes, no dots), a collar, button line, two flap pockets"""
    def draw(cx, t, w, h, s):
        out = ""
        for k in range(-3, 4):
            out += f'<rect x="{cx + k*w*0.30 - w*0.06:.1f}" y="{t - 20*s:.1f}" width="{w*0.12:.1f}" height="{h*1.3:.1f}" fill="{check}" opacity="0.28"/>'
        for k in range(0, 5):
            out += f'<rect x="{cx - w:.1f}" y="{t + k*h*0.26 - 4*s:.1f}" width="{w*2:.1f}" height="{h*0.08:.1f}" fill="{check}" opacity="0.22"/>'
        for side in (-1, 1):
            out += f'<path d="M {cx+side*3*s:.1f} {t+4*s:.1f} L {cx+side*w*0.22:.1f} {t-4*s:.1f} L {cx+side*w*0.14:.1f} {t+h*0.16:.1f} Z" fill="{mix(base, INK, 0.25)}" {C._ol(s, 2.2)}/>'
            out += C.pocket(cx + side*w*0.30 - w*0.09, t + h*0.30, w*0.18, h*0.14, base, s, True, mix(base, INK, 0.5))
        out += C._line(f"M {cx+f*w*0.02:.1f} {t+h*0.14:.1f} L {cx+f*w*0.02:.1f} {t+h*1.05:.1f}", s, mix(base, INK, 0.45), 2.4, 0.7)
        for i in range(3): out += C.button(cx + f*w*0.02, t + h*(0.30 + 0.2*i), 5.5*s, "#e8dcc4", s, holes=False)
        # detail: the yoke seam across the chest,        # a white undershirt showing in the open collar, a stitch line on each pocket flap
        out += C._line(f"M {cx-w*0.5:.1f} {t+h*0.22:.1f} Q {cx:.1f} {t+h*0.25:.1f} {cx+w*0.5:.1f} {t+h*0.22:.1f}", s, mix(base, INK, 0.45), 1.6, 0.55)
        out += f'<path d="M {cx-w*0.10:.1f} {t-2*s:.1f} L {cx+w*0.10:.1f} {t-2*s:.1f} L {cx:.1f} {t+h*0.13:.1f} Z" fill="#efe9dd"/>'
        for side in (-1, 1):
            x0 = cx + side*w*0.30 - w*0.09
            out += C._line(f"M {x0+3*s:.1f} {t+h*0.30+3*s:.1f} L {x0+w*0.18-3*s:.1f} {t+h*0.30+3*s:.1f}", s, mix(base, INK, 0.5), 1.2, 0.7)
        return _his(out, base)
    return draw

def denim(base, f):
    """a denim jacket: collar, two chest flap pockets, seams with orange stitching, brass buttons"""
    stitch = "#e09a3e"
    def draw(cx, t, w, h, s):
        out = ""
        for side in (-1, 1):
            out += f'<path d="M {cx+side*3*s:.1f} {t+4*s:.1f} L {cx+side*w*0.24:.1f} {t-4*s:.1f} L {cx+side*w*0.15:.1f} {t+h*0.18:.1f} Z" fill="{mix(base, INK, 0.2)}" {C._ol(s, 2.2)}/>'
            out += C.pocket(cx + side*w*0.32 - w*0.09, t + h*0.26, w*0.18, h*0.13, base, s, True, C.GOLD)
            out += C._line(f"M {cx+side*w*0.14:.1f} {t+h*0.20:.1f} L {cx+side*w*0.18:.1f} {t+h*1.05:.1f}", s, stitch, 1.6, 0.7)
        out += C._line(f"M {cx-w:.1f} {t+h*0.80:.1f} L {cx+w:.1f} {t+h*0.80:.1f}", s, stitch, 1.6, 0.7)
        for i in range(3): out += C.button(cx + f*w*0.02, t + h*(0.30 + 0.2*i), 5.5*s, C.GOLD, s, holes=False)
        # detail: the yoke seam above the pockets (two stitch rows), the waistband seam and a checked shirt collar
        out += C._line(f"M {cx-w*0.55:.1f} {t+h*0.21:.1f} Q {cx:.1f} {t+h*0.17:.1f} {cx+w*0.55:.1f} {t+h*0.21:.1f}", s, mix(base, INK, 0.45), 1.8, 0.6)
        out += C._line(f"M {cx-w*0.55:.1f} {t+h*0.235:.1f} Q {cx:.1f} {t+h*0.195:.1f} {cx+w*0.55:.1f} {t+h*0.235:.1f}", s, stitch, 1.3, 0.65)
        out += C._line(f"M {cx-w:.1f} {t+h*0.84:.1f} L {cx+w:.1f} {t+h*0.84:.1f}", s, stitch, 1.3, 0.6)
        for side in (-1, 1):
            out += f'<path d="M {cx+side*1*s:.1f} {t+2*s:.1f} L {cx+side*w*0.13:.1f} {t-2*s:.1f} L {cx+side*w*0.07:.1f} {t+h*0.10:.1f} Z" fill="#e9e2d2" stroke="#b9ae98" stroke-width="{1.4*s:.1f}"/>'
        return _his(out, base)
    return draw

def pajamas(base, f, stripe="#f4f1ea"):
    """striped pajamas: broad soft vertical stripes, a piped collar, three buttons"""
    def draw(cx, t, w, h, s):
        out = ""
        for k in range(-4, 5):
            out += f'<rect x="{cx + k*w*0.22 - w*0.04:.1f}" y="{t - 20*s:.1f}" width="{w*0.08:.1f}" height="{h*1.3:.1f}" fill="{stripe}" opacity="0.55"/>'
        for side in (-1, 1):
            out += f'<path d="M {cx+side*3*s:.1f} {t+4*s:.1f} L {cx+side*w*0.20:.1f} {t-4*s:.1f} L {cx+side*w*0.12:.1f} {t+h*0.16:.1f} Z" fill="{base}" stroke="{stripe}" stroke-width="{4*s:.1f}"/>'
        for i in range(3): out += C.button(cx + f*w*0.02, t + h*(0.30 + 0.2*i), 5.0*s, stripe, s, holes=False)
        # detail: a breast pocket with piped top, piping along the hem
        px = cx - f*w*0.30 - w*0.08
        out += f'<path d="M {px:.1f} {t+h*0.28:.1f} L {px+w*0.17:.1f} {t+h*0.28:.1f} L {px+w*0.17:.1f} {t+h*0.43:.1f} Q {px+w*0.085:.1f} {t+h*0.47:.1f} {px:.1f} {t+h*0.43:.1f} Z" fill="{base}" stroke="{mix(base, INK, 0.35)}" stroke-width="{1.6*s:.1f}"/>'
        out += f'<path d="M {px-1*s:.1f} {t+h*0.28:.1f} L {px+w*0.17+1*s:.1f} {t+h*0.28:.1f}" stroke="{stripe}" stroke-width="{3.2*s:.1f}" stroke-linecap="round"/>'
        out += f'<path d="M {cx-w:.1f} {t+h*0.95:.1f} L {cx+w:.1f} {t+h*0.95:.1f}" stroke="{stripe}" stroke-width="{3*s:.1f}" opacity="0.9"/>'
        return _his(out, base)
    return draw

def puffer(base, f):
    """a puffer jacket: wide horizontal quilted bands and a stand-up collar with a zip"""
    def draw(cx, t, w, h, s):
        out = ""
        hi, lo = mix(base, "#fff1d8", 0.28), mix(base, INK, 0.30)
        for k in range(0, 6):                               # each quilted band puffs: light on top, shade at its seam
            y0 = t + k*h*0.19
            out += f'<path d="M {cx-w:.1f} {y0+h*0.03:.1f} Q {cx:.1f} {y0+h*0.03+8*s:.1f} {cx+w:.1f} {y0+h*0.03:.1f}" stroke="{hi}" stroke-width="{h*0.05:.1f}" fill="none" opacity="0.35"/>'
            out += f'<path d="M {cx-w:.1f} {y0+h*0.16:.1f} Q {cx:.1f} {y0+h*0.16+8*s:.1f} {cx+w:.1f} {y0+h*0.16:.1f}" stroke="{lo}" stroke-width="{h*0.04:.1f}" fill="none" opacity="0.30"/>'
        for side in (-1, 1):                                # slanted zip hand pockets
            x0 = cx + side*w*0.24
            out += C._line(f"M {x0 - side*w*0.05:.1f} {t+h*0.58:.1f} L {x0 + side*w*0.06:.1f} {t+h*0.76:.1f}", s, mix(base, INK, 0.5), 2.6, 0.8)
            out += f'<rect x="{x0 - side*w*0.05 - 2.5*s:.1f}" y="{t+h*0.58 - 1*s:.1f}" width="{5*s:.1f}" height="{9*s:.1f}" rx="{1.5*s:.1f}" fill="#c9ced6" stroke="{INK}" stroke-width="{1.2*s:.1f}"/>'
        out += f'<path d="M {cx-w:.1f} {t+h*0.95:.1f} L {cx+w:.1f} {t+h*0.95:.1f}" stroke="{mix(base, INK, 0.35)}" stroke-width="{h*0.06:.1f}" opacity="0.5"/>'
        out += f'<rect x="{cx+f*w*0.02 - 3.5*s:.1f}" y="{t+h*0.10:.1f}" width="{7*s:.1f}" height="{14*s:.1f}" rx="{2*s:.1f}" fill="#c9ced6" stroke="{INK}" stroke-width="{1.4*s:.1f}"/>'
        for k in range(1, 6):
            out += C._line(f"M {cx-w:.1f} {t+k*h*0.19:.1f} Q {cx:.1f} {t+k*h*0.19+8*s:.1f} {cx+w:.1f} {t+k*h*0.19:.1f}", s, mix(base, INK, 0.35), 3.0, 0.7)
        out += f'<path d="M {cx-w*0.30:.1f} {t-8*s:.1f} L {cx+w*0.30:.1f} {t-8*s:.1f} L {cx+w*0.26:.1f} {t+h*0.10:.1f} L {cx-w*0.26:.1f} {t+h*0.10:.1f} Z" fill="{mix(base, INK, 0.12)}" {C._ol(s, 2.2)}/>'
        out += C._line(f"M {cx+f*w*0.02:.1f} {t-6*s:.1f} L {cx+f*w*0.02:.1f} {t+h*1.05:.1f}", s, "#c9ced6", 3.2, 0.9)
        return _his(out, base)
    return draw

def parka(base, f, scarf="#d8423a"):
    """a winter parka with a thick knitted scarf: a soft round band wrapped under the chin, a knot at the front and two
    short tails hanging down the chest (rib lines run ALONG the tails, a short fringe of strokes at the ends)"""
    def draw(cx, t, w, h, s):
        dk, lt = mix(scarf, INK, 0.38), mix(scarf, "#ffffff", 0.28)
        ol = mix(scarf, INK, 0.72)
        out = C._line(f"M {cx+f*w*0.02:.1f} {t+h*0.30:.1f} L {cx+f*w*0.02:.1f} {t+h*1.05:.1f}", s, mix(base, INK, 0.45), 2.4, 0.7)
        # detail: a covered placket strip with four wooden toggles, two flap pockets, a hem drawcord with cord ends
        pxl = cx + f*w*0.02
        out += f'<rect x="{pxl - w*0.045:.1f}" y="{t+h*0.30:.1f}" width="{w*0.09:.1f}" height="{h*0.75:.1f}" fill="{mix(base, INK, 0.10)}" stroke="{mix(base, INK, 0.40)}" stroke-width="{1.4*s:.1f}"/>'
        for i in range(4):
            ty = t + h*(0.42 + 0.15*i)
            out += f'<rect x="{pxl - w*0.035:.1f}" y="{ty - 3*s:.1f}" width="{w*0.07:.1f}" height="{6*s:.1f}" rx="{3*s:.1f}" fill="#b98a55" stroke="{INK}" stroke-width="{1.3*s:.1f}"/>'
        for sx in (-1, 1):
            out += _his(C.pocket(cx + sx*w*0.30 - w*0.10, t + h*0.62, w*0.20, h*0.16, base, s, True, None), base)
        out += C._line(f"M {cx-w:.1f} {t+h*0.93:.1f} L {cx+w:.1f} {t+h*0.93:.1f}", s, mix(base, INK, 0.45), 1.6, 0.6)
        for sx in (-1, 1):
            out += f'<path d="M {cx + sx*w*0.12:.1f} {t+h*0.93:.1f} L {cx + sx*w*0.15:.1f} {t+h*1.02:.1f}" stroke="#e9e2d2" stroke-width="{2.4*s:.1f}" stroke-linecap="round"/>' 
        kx, ky = cx + f*w*0.14, t + h*0.22                        # the knot, a little toward the facing side
        # the two tails: they hang from the knot, the front one longer and swung toward the facing side
        def tail(dx0, ang, ln, w0, w1, sway):
            top = (kx + dx0, ky)
            ca, sa = math.sin(ang), math.cos(ang)
            mid = (top[0] + ca*ln*0.5 + sway, top[1] + sa*ln*0.5)
            end = (top[0] + ca*ln, top[1] + sa*ln)
            side = lambda p, q, k: (p[0] + (q[1] - p[1])*0 - k, p[1])
            l = [(top[0] - w0/2, top[1]), (mid[0] - (w0 + w1)/4, mid[1]), (end[0] - w1/2, end[1])]
            r = [(end[0] + w1/2, end[1] + 2*s), (mid[0] + (w0 + w1)/4, mid[1]), (top[0] + w0/2, top[1])]
            return catmull(l + r, 6), l, r, end
        T1 = tail(-f*w*0.03, f*0.10, h*0.50, w*0.17, w*0.20, f*w*0.03)
        T2 = tail(f*w*0.06, f*0.32, h*0.38, w*0.15, w*0.18, f*w*0.02)
        for T in (T2, T1):
            pts, l, r, end = T
            out += f'<path d="{poly([(x + 3*s, y + 5*s) for x, y in pts])}" fill="#1b1030" opacity="0.18"/>'   # soft shadow on the coat
        for T in (T2, T1):
            pts, l, r, end = T
            out += f'<path d="{poly(pts)}" fill="{scarf}" stroke="{ol}" stroke-width="{2.6*s:.1f}" stroke-linejoin="round"/>'
            # shade on the far edge, two rib lines along the tail
            out += f'<path d="M {l[0][0]+3*s:.1f} {l[0][1]:.1f} Q {l[1][0]+3*s:.1f} {l[1][1]:.1f} {l[2][0]+3*s:.1f} {l[2][1]-4*s:.1f}" stroke="{dk}" stroke-width="{5*s:.1f}" fill="none" opacity="0.55" stroke-linecap="round"/>'
            for k in (0.36, 0.64):
                a = [(l[n][0]*(1-k) + r[2-n][0]*k, l[n][1]*(1-k) + r[2-n][1]*k) for n in range(3)]
                out += f'<path d="M {a[0][0]:.1f} {a[0][1]+6*s:.1f} Q {a[1][0]:.1f} {a[1][1]:.1f} {a[2][0]:.1f} {a[2][1]-6*s:.1f}" stroke="{dk}" stroke-width="{1.8*s:.1f}" fill="none" opacity="0.6"/>'
            # the fringe: five short straight strokes below the end
            ex, ey = end; wd = abs(r[0][0] - l[2][0])
            for n in range(5):
                fx = l[2][0] + wd*(0.1 + 0.2*n)
                out += f'<path d="M {fx:.1f} {ey+1*s:.1f} L {fx + f*1.5*s:.1f} {ey+9*s:.1f}" stroke="{ol}" stroke-width="{2.4*s:.1f}" stroke-linecap="round"/>'
        # the neck wrap: a thick soft band right under the chin, rounded where it turns behind the neck
        band = catmull([(cx - w*0.56, t - 14*s), (cx, t - 2*s), (cx + w*0.56, t - 14*s), (cx + w*0.54, t + h*0.12),
                        (cx + w*0.30, t + h*0.24), (cx, t + h*0.29), (cx - w*0.30, t + h*0.24), (cx - w*0.54, t + h*0.12)], 8)
        out += f'<path d="{poly(band)}" fill="{scarf}"/>'
        out += (f'<path d="M {cx - w*0.52:.1f} {t + h*0.13:.1f} Q {cx:.1f} {t + h*0.36:.1f} {cx + w*0.52:.1f} {t + h*0.13:.1f}" '
                f'stroke="{dk}" stroke-width="{7*s:.1f}" fill="none" opacity="0.55"/>')            # shade along the lower edge
        out += (f'<path d="M {cx - w*0.40:.1f} {t + h*0.10:.1f} Q {cx:.1f} {t + h*0.22:.1f} {cx + w*0.40:.1f} {t + h*0.10:.1f}" '
                f'stroke="{lt}" stroke-width="{4*s:.1f}" fill="none" opacity="0.45"/>')            # soft light on the roll
        out += f'<path d="{poly(band)}" fill="none" stroke="{ol}" stroke-width="{3*s:.1f}" stroke-linejoin="round"/>'
        # the knot on top
        knot = catmull([(kx - w*0.09, ky - h*0.05), (kx, ky - h*0.08), (kx + w*0.09, ky - h*0.04), (kx + w*0.08, ky + h*0.06),
                        (kx, ky + h*0.09), (kx - w*0.08, ky + h*0.05)], 6)
        out += f'<path d="{poly(knot)}" fill="{scarf}" stroke="{ol}" stroke-width="{2.6*s:.1f}" stroke-linejoin="round"/>'
        out += f'<ellipse cx="{kx - f*w*0.02:.1f}" cy="{ky - h*0.02:.1f}" rx="{w*0.04:.1f}" ry="{h*0.025:.1f}" fill="{lt}" opacity="0.55"/>'
        return out
    return draw

# extra arm poses for this story ((left side), (right side)); each (elbow, hand) in head widths / torso heights
POSE.update({
    "valve":  (((0.50, 0.46), (0.40, 0.40)), ((0.52, 0.46), (0.66, 0.36))),     # both hands forward on a hand wheel
    "warm":   (((0.52, 0.58), (0.66, 0.52)), ((0.52, 0.58), (0.66, 0.52))),     # both palms out to a fire, low
    "torch":  (DOWN, ((0.62, 0.40), (0.90, 0.28))),                             # a lit torch held out
    "crack":  (DOWN, ((0.66, 0.22), (0.96, 0.10))),                             # reaching up to an orange on a branch
    "chips":  (DOWN, ((0.48, 0.60), (0.30, 0.46))),                             # a bag of crisps held at the chest
    "warmer": (((0.46, 0.60), (0.10, 0.50)), ((0.46, 0.60), (0.14, 0.50))),     # a hand warmer held in both hands
    "crank":  (((0.52, 0.62), (0.62, 0.80)), ((0.52, 0.62), (0.62, 0.80))),     # both hands down on the pump
})

def torch_svg(x, y, s, f):
    """a long-handled drip torch: a short pole and a steady flame at its tip"""
    tip = (x + f*70*s, y - 50*s)
    out = f'<path d="M {x-f*20*s:.1f} {y+20*s:.1f} L {tip[0]:.1f} {tip[1]:.1f}" stroke="{INK}" stroke-width="{13*s:.1f}" stroke-linecap="round"/>'
    out += f'<path d="M {x-f*20*s:.1f} {y+20*s:.1f} L {tip[0]:.1f} {tip[1]:.1f}" stroke="#8a8f96" stroke-width="{8*s:.1f}" stroke-linecap="round"/>'
    fx, fy = tip
    fl = [(fx - 16*s, fy), (fx - 12*s, fy - 26*s), (fx + f*2*s, fy - 58*s), (fx + 10*s, fy - 30*s), (fx + 16*s, fy)]
    fl = M.catmull(fl + [(fx, fy + 8*s)], 8)
    out += f'<path d="{poly(fl)}" fill="#ff8a1e" stroke="#d2430e" stroke-width="{4*s:.1f}"/>'
    fl2 = [(fx - 8*s, fy), (fx - 5*s, fy - 16*s), (fx + f*1*s, fy - 34*s), (fx + 6*s, fy - 16*s), (fx + 8*s, fy)]
    out += f'<path d="{poly(M.catmull(fl2 + [(fx, fy + 4*s)], 8))}" fill="#ffe27a"/>'
    return out

def chips_svg(x, y, s):
    """a crumpled foil bag of crisps (no snacks showing): a pillow bag with a crimped top"""
    pts = [(x - 34*s, y - 46*s), (x + 30*s, y - 50*s), (x + 36*s, y + 6*s), (x + 30*s, y + 46*s), (x - 32*s, y + 44*s), (x - 38*s, y)]
    out = f'<path d="{poly(M.catmull(pts, 6))}" fill="#e8b22c" stroke="{INK}" stroke-width="{5*s:.1f}"/>'
    out += f'<rect x="{x-36*s:.1f}" y="{y-56*s:.1f}" width="{70*s:.1f}" height="{12*s:.1f}" rx="{3*s:.1f}" fill="#d0961c" stroke="{INK}" stroke-width="{4*s:.1f}"/>'
    out += f'<rect x="{x-22*s:.1f}" y="{y-14*s:.1f}" width="{44*s:.1f}" height="{24*s:.1f}" rx="{8*s:.1f}" fill="#d8423a" stroke="{INK}" stroke-width="{3*s:.1f}"/>'
    out += C._line(f"M {x-20*s:.1f} {y+26*s:.1f} Q {x:.1f} {y+18*s:.1f} {x+22*s:.1f} {y+30*s:.1f}", s, "#b07a10", 2.6, 0.8)
    return out

def warmer_svg(x, y, s):
    """a squishy gel hand-warmer pillow (never a phone): a puffy rounded pouch of clear orange gel bulging between
    two sealed seams, one round metal click-disc floating in the gel, a soft light on the bulge"""
    pts = catmull([(x-38*s, y-14*s), (x-18*s, y-26*s), (x+6*s, y-22*s), (x+30*s, y-27*s), (x+42*s, y-8*s), (x+36*s, y+16*s),
                   (x+10*s, y+24*s), (x-16*s, y+20*s), (x-40*s, y+14*s)], 8)
    pts = pts + pts[:1]
    out = f'<path d="{poly(pts)}" fill="#ffb347"/>'
    out += f'<path d="M {x-26*s:.1f} {y-12*s:.1f} Q {x-6*s:.1f} {y-20*s:.1f} {x+18*s:.1f} {y-14*s:.1f}" stroke="#fff1cf" stroke-width="{6*s:.1f}" fill="none" stroke-linecap="round" opacity="0.8"/>'
    out += f'<path d="M {x-30*s:.1f} {y+10*s:.1f} Q {x:.1f} {y+18*s:.1f} {x+30*s:.1f} {y+8*s:.1f}" stroke="#e0861f" stroke-width="{5*s:.1f}" fill="none" stroke-linecap="round" opacity="0.7"/>'
    out += f'<circle cx="{x+2*s:.1f}" cy="{y-8*s:.1f}" r="{9*s:.1f}" fill="#d9dde3" stroke="{INK}" stroke-width="{2.5*s:.1f}"/>'
    out += f'<path d="M {x-3*s:.1f} {y-11*s:.1f} Q {x+2*s:.1f} {y-15*s:.1f} {x+7*s:.1f} {y-11*s:.1f}" stroke="#ffffff" stroke-width="{2*s:.1f}" fill="none" stroke-linecap="round"/>'
    out += ink_ring(pts[:-1], 5*s, 0.3)
    return out

def phone_svg(x, y, s, f, case="#2d3b63"):
    """a phone held up to film, seen from the BACK (the side we see when someone films): a rounded case with a
    lighter back panel, the camera bump in the top corner with ONE big lens and a small flash, two side buttons, a thin
    rim of screen light leaking round the far edge, a soft light on the near edge"""
    w, h = 66*s, 124*s; x0, y0 = x - w/2, y - h/2
    out = f'<rect x="{x0 - f*3*s:.1f}" y="{y0 - 3*s:.1f}" width="{w:.1f}" height="{h + 6*s:.1f}" rx="{15*s:.1f}" fill="#bfe3ff" opacity="0.55"/>'   # screen glow
    out += f'<rect x="{x0 + (w if f > 0 else -4*s) - (0 if f > 0 else 0):.1f}" y="{y0 + 26*s:.1f}" width="{4*s:.1f}" height="{30*s:.1f}" rx="{2*s:.1f}" fill="{mix(case, INK, 0.3)}" stroke="{INK}" stroke-width="{2*s:.1f}"/>'
    out += f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{14*s:.1f}" fill="{case}" stroke="{INK}" stroke-width="{5*s:.1f}"/>'
    out += f'<rect x="{x0 + 6*s:.1f}" y="{y0 + 6*s:.1f}" width="{w - 12*s:.1f}" height="{h - 12*s:.1f}" rx="{10*s:.1f}" fill="{mix(case, "#ffffff", 0.12)}"/>'
    out += f'<path d="M {x0 + (w - 9*s if f < 0 else 9*s):.1f} {y0 + 22*s:.1f} L {x0 + (w - 9*s if f < 0 else 9*s):.1f} {y0 + h - 24*s:.1f}" stroke="#ffffff" stroke-width="{3*s:.1f}" stroke-linecap="round" opacity="0.35"/>'
    bx = x0 + w/2 - 15*s; by = y0 + 7*s      # top centre: the hands grip the sides and never cover the lens
    out += f'<rect x="{bx:.1f}" y="{by:.1f}" width="{30*s:.1f}" height="{34*s:.1f}" rx="{8*s:.1f}" fill="{mix(case, INK, 0.45)}" stroke="{INK}" stroke-width="{2.5*s:.1f}"/>'
    out += f'<circle cx="{bx + 15*s:.1f}" cy="{by + 14*s:.1f}" r="{9.5*s:.1f}" fill="#11131a" stroke="#9aa3b5" stroke-width="{2.6*s:.1f}"/>'
    out += f'<path d="M {bx + 10*s:.1f} {by + 11*s:.1f} Q {bx + 14*s:.1f} {by + 7*s:.1f} {bx + 19*s:.1f} {by + 10*s:.1f}" stroke="#ffffff" stroke-width="{2*s:.1f}" fill="none" stroke-linecap="round" opacity="0.8"/>'
    out += f'<rect x="{bx + 10*s:.1f}" y="{by + 27*s:.1f}" width="{10*s:.1f}" height="{4*s:.1f}" rx="{2*s:.1f}" fill="#fff3c4"/>'   # flash strip
    return out

# ---------------- the cast ----------------
GREY, BLACK, BROWN, DBROWN, GINGER = "#a39fae", "#2a2430", "#6b4a32", "#3e2c24", "#b0582a"
POSES_FARMER = ["rest", "valve", "point", "cross", "hips", "present", "crack", "shrug", "both_up", "wave"] + WALK
CAST = [
    dict(id="farmer", rest=(0.30, 0.0), mouth="flat", look="unimpressed", seed=301, face_dir=1, torso="#c0392b", pants="#3a3f55", build="stocky", scale=S,
         hat=HT.farmer_hair(), torso_extra=flannel("#c0392b", 1), gloves=False, eyes=eyes_plain,
         show="hips", poses=POSES_FARMER, faces=ALL_FACES, talk=False),
    dict(id="farmpj", rest=(0.30, 0.0), mouth="flat", look="alarmed", seed=302, face_dir=1, torso="#8fb4e6", pants="#8fb4e6", build="stocky", scale=S,
         hat=HT.farmer_hair(), torso_extra=pajamas("#8fb4e6", 1), gloves=False, eyes=eyes_plain,
         show="crank", poses=["rest", "crank", "both_up", "shrug", "point", "cross"] + WALK, faces=ALL_FACES, talk=False),
    dict(id="neigh", rest=(0.0, 0.0), mouth="smirk", look="smirk", acc=grey_moustache, seed=303, face_dir=-1, torso="#4a78b8", pants="#2c3550", build="slim", scale=S,
         hat=HT.grey_hair(), torso_extra=denim("#4a78b8", -1), gloves=False, eyes=eyes_stern,
         show="cross", poses=["rest", "hips", "point", "shrug", "warm", "torch", "both_up", "cross", "wave", "present", "seat_rest", "seat_warm"] + WALK, faces=ALL_FACES, talk=True),
    dict(id="fr1", rest=(0.0, 0.0), mouth="flat", look="suspicious", show="both_up", seed=304, face_dir=-1, torso="#e0702e", pants="#3a3a48", build="chubby", scale=S,
         hat=HT.honey_bowl(), torso_extra=puffer("#e0702e", -1), gloves=False, eyes=eyes_plain,
         poses=["rest", "chips", "seat_rest", "seat_chips", "seat_both_up", "seat_warmer"] + WALK, faces=ALL_FACES, talk=False),
    dict(id="fr2", rest=(0.0, 0.0), mouth="flat", look="look_up", show="phone", seed=305, face_dir=-1, torso="#3f8f6a", pants="#4a3b33", build="regular", scale=S,
         hat=HT.quiff_hair("#b5572a"), torso_extra=parka("#3f8f6a", -1), gloves=False, eyes=M.teacher_eyes,
         poses=["rest", "warmer", "phone", "seat_rest", "seat_warmer", "seat_both_up", "seat_chips"] + WALK, faces=ALL_FACES, talk=False),
    dict(id="fr3", rest=(0.0, 0.0), mouth="smirk", look="one_brow", show="wave", seed=306, face_dir=-1, torso="#7b4fc2", pants="#2f4c8a", build="slim", scale=S,
         hat=HT.dad_hair(), torso_extra=C.hood_jacket("#7b4fc2", "#e3a83b", -1), gloves=False, eyes=eyes_plain,
         poses=["rest", "seat_rest", "seat_both_up", "seat_chips", "seat_warmer"] + WALK, faces=ALL_FACES, talk=False),
]
for _c in CAST: _c.update(LEGS)
def make_crowd(n=0, seed=0): return []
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
            s = cc["scale"]; hl = hands(cc, arm, cx, oy)[0][2]; px, py = (hl[0] + hd[0])/2, max(hl[1], hd[1]) + 14*s     # low enough that it never covers the chin
            extra += f'<g transform="rotate({-5*cc.get("face_dir", 1)} {px:.1f} {py:.1f})">' + f'<g transform="translate({px:.1f} {py:.1f}) scale(0.68) translate({-px:.1f} {-py:.1f})">' + phone_svg(px, py, s, cc.get("face_dir", 1)) + '</g></g>'
            extra += f'<circle cx="{hl[0]:.1f}" cy="{hl[1]:.1f}" r="{M.HAND_R*s:.1f}" fill="{INK}"/><circle cx="{hd[0]:.1f}" cy="{hd[1]:.1f}" r="{M.HAND_R*s:.1f}" fill="{INK}"/>'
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
            extra += f'<circle cx="{hd[0]:.1f}" cy="{hd[1]:.1f}" r="{M.HAND_R*s:.1f}" fill="{INK}"/>'
        s_ = cc["scale"]; f_ = cc.get("face_dir", 1); near = 1 if f_ > 0 else -1
        if arm == "torch" and side == near: extra += torch_svg(hd[0], hd[1], s_, f_) + f'<circle cx="{hd[0]:.1f}" cy="{hd[1]:.1f}" r="{M.HAND_R*s_:.1f}" fill="{INK}"/>'
        if arm == "chips" and side == near: extra += chips_svg(hd[0] - f_*14*s_, hd[1] - 6*s_, s_) + f'<circle cx="{hd[0]:.1f}" cy="{hd[1]:.1f}" r="{M.HAND_R*s_:.1f}" fill="{INK}"/>'
        if arm == "warmer" and side == 1:
            hl = hands(cc, arm, cx, oy)[0][2]; extra += warmer_svg((hl[0] + hd[0])/2, hd[1] - 4*s_, s_)
            extra += f'<circle cx="{hl[0]:.1f}" cy="{hl[1]:.1f}" r="{M.HAND_R*s_:.1f}" fill="{INK}"/><circle cx="{hd[0]:.1f}" cy="{hd[1]:.1f}" r="{M.HAND_R*s_:.1f}" fill="{INK}"/>'
    return body + extra, geom(cc, oy, cx)

def head_box(c):
    g = geom(c); W, H = g["W"], g["H"]
    return dict(w=round(1.9*W), h=round(1.8*H), hx=round(0.95*W), hy=round(1.0*H))   # head-local canvas, head centre at (hx, hy)

def face_svg(c, fn):
    hb = head_box(c); g = geom(c); W, H, s, f = g["W"], g["H"], g["s"], c.get("face_dir", 1)
    return M.svg_doc(fn(hb["hx"] + f*W*M.FACE_DX, hb["hy"] + H*0.08, W, H, s, f), hb["w"], hb["h"])

def hat_svg(c):
    hb = head_box(c); g = geom(c); W, H, s, f = g["W"], g["H"], g["s"], c.get("face_dir", 1)
    hp = M.head_shape(hb["hx"], hb["hy"], W, f, c["seed"])
    keep = M.INK_DIR; M.INK_DIR = M.rim_dir(f, c.get("rim_side"))     # the hat's ink follows the body's (thick at the back)
    try:
        return M.svg_doc(c["hat"](hb["hx"], hb["hy"], W, H, s, f, hp), hb["w"], hb["h"])
    finally:
        M.INK_DIR = keep

_ROOM = {}
HAIR_GAP = 0.02     # the bare forehead Rick leaves between the brow tops and the hairline's ink: 0.02-0.08 W
def brow_room(c, margin=HAIR_GAP):
    """how far over the eye line the hair (or a hat's brim) leaves room for the brows, on the screen-left and
    screen-right halves of the face (head widths), measured on the hat layer itself; None without a hat. A face whose
    brows would come within HAIR_GAP of the hair has them fitted under it (fit_face); the rest keep them as drawn."""
    if not c.get("hat"): return None
    key = (c["id"], c.get("seed"))
    if key in _ROOM: return _ROOM[key]
    import cairosvg, io, numpy as np
    from PIL import Image
    hb = head_box(c); g = geom(c); W, H, f = g["W"], g["H"], c.get("face_dir", 1)
    a = np.asarray(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=hat_svg(c).encode()))).getchannel("A")) > 60
    fx, ey = hb["hx"] + f*W*M.FACE_DX, hb["hy"] + H*0.08 + H*R.EYE_Y
    out = []
    for side in (-1, 1):
        lo = 9.0
        for u in np.linspace(0.0, 0.27, 28):
            x = int(round(fx + side*u*W))
            if not 0 <= x < a.shape[1]: continue
            col = np.nonzero(a[:int(ey), x])[0]
            if len(col): lo = min(lo, (ey - col.max())/W)
        out.append(round(lo - margin, 4))
    _ROOM[key] = tuple(float(v) for v in out)
    return _ROOM[key]

_FLOOR = {}
def _alpha(svg):
    import cairosvg, io, numpy as np
    from PIL import Image
    return np.asarray(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode()))).getchannel("A")) > 60

def hair_floor(c, gap=HAIR_GAP):
    """per column of the head box, the lowest row of the hat layer's ink (px; -1 where it has none), widened sideways
    by `gap` head widths so a brow beside a lock keeps its distance too"""
    key = (c["id"], c.get("seed"))
    if key not in _FLOOR:
        import numpy as np
        a = _alpha(hat_svg(c)); W = geom(c)["W"]
        low = np.where(a.any(0), a.shape[0] - 1 - np.argmax(a[::-1], 0), -1)
        k = int(round(gap*W))
        _FLOOR[key] = np.array([low[max(0, x - k):x + k + 1].max() for x in range(len(low))])
    return _FLOOR[key]

def brows_clear(c, fn, gap=HAIR_GAP):
    """True when every bit of this face's ink stays at least `gap` head widths under the hair, column by column"""
    import numpy as np
    a = _alpha(face_svg(c, fn)); floor = hair_floor(c, gap)
    top = np.where(a.any(0), np.argmax(a, 0), 10**6)
    return bool(np.all(top > floor + gap*geom(c)["W"]))

def fit_face(c, make, room):
    """make(ceil) -> a face drawing. The face as drawn (ceil None) when its brows keep clear of the hair: the hair is cut
    high over the brows, so nearly every face keeps its brows exactly; otherwise its brows fitted under the room"""
    fn = make(None)
    return fn if room is None or brows_clear(c, fn) else make(room)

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
    room = brow_room(c)
    # every face is tested as drawn against the hair (fit_face); a blink or talk frame has its held face's brows, so it
    # is fitted the same way (Rick's blinks never move the brows)
    fit = lambda make: fit_face(c, make, room)
    faces = {k: fit(lambda r, k=k: R.face(k, lid, tilt, mouth, r)) for k in c["faces"]}
    # blinks: the closed line and the half blink (a 0.03 W slit) keeping the held face's brows and mouth;
    # "blink"/"blink_half" are the generic ones with the resting mouth
    faces["blink"] = fit(lambda r: R.face("blink", lid, tilt, mouth, r))
    faces["blink_half"] = fit(lambda r: R.face("blink_half", lid, tilt, mouth, r))
    for k in R.BLINK_KINDS:
        if k in c["faces"]:
            faces[f"blink_{k}"] = fit(lambda r, k=k: R.face(f"blink_{k}", lid, tilt, mouth, r))
            faces[f"blink_half_{k}"] = fit(lambda r, k=k: R.face(f"blink_half_{k}", lid, tilt, mouth, r))
    if c.get("talk"):
        for st in (0, 1, 2): faces[f"talk_{st}"] = fit(lambda r, st=st: R.talk_face(R.talk_eyes(lid, tilt, r), st, mouth))
        # a talker keeps his expression through the line: talk_<kind>_<state> = that face's eyes and brows + the same
        # three talk mouths
        for k in R.TALK_KINDS:
            for st in (0, 1, 2):
                faces[f"talk_{k}_{st}"] = fit(lambda r, k=k, st=st: R.talk_face(R.expr_eyes(k, lid, tilt, r), st, mouth))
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
        lineup(os.environ.get("LINEUP", "/tmp/oranges_lineup.png"), CAST)
        lineup(os.environ.get("LINEUP2", "/tmp/oranges_crowd.png"), crowd[:8])
    print("done")
