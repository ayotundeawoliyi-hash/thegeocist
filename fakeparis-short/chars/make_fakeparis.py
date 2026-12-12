"""Cast for "The Fake Paris of World War I" (fakeparis-short), in the approved Ricks-Clips character style
(the drive-short builder: white bean heads, thick plum ink, ball hands, thick legs, softly shaded clothes).
Run:  python3 make_fakeparis.py [only_prefix]  ->  iceland-short/public/fakeparis/chars/<name>.png
People are 600x1000 with the soles at y=955.
"""
import os, sys, math
DC = "/home/user/thegeocist/drive-short/chars"; sys.path.insert(0, DC)
ARGS = sys.argv[1:]; sys.argv = [sys.argv[0]]
import make_drive as D
import make_characters as M
import drive_parts as P
from make_characters import INK, mix, poly, catmull, ink_ring, stroke

OUT = "/home/user/thegeocist/iceland-short/public/fakeparis/chars"
S = D.S

# ---------------- WWI kit ----------------
def adrian_helmet(col="#6f7f99"):
    """French WWI steel helmet: low dome that sits down to the brows, a crest ridge along the top, a front + back peak."""
    def draw(cx, hcy, W, H, s, f, hp):
        Dk = mix(col, INK, 0.38); L = mix(col, "#ffffff", 0.42)
        base = hcy - H * 0.21
        dcx = cx + f * W * 0.02
        # brim first (behind the dome): long front peak on the facing side, shorter back peak
        brim = [(dcx - f * W * 0.70, base + 2 * s), (dcx - f * W * 0.40, base - 7 * s), (dcx + f * W * 0.40, base - 7 * s),
                (dcx + f * W * 0.80, base + 6 * s), (dcx + f * W * 0.72, base + 15 * s), (dcx + f * W * 0.20, base + 12 * s),
                (dcx - f * W * 0.30, base + 12 * s), (dcx - f * W * 0.66, base + 11 * s)]
        brim = catmull(brim if f > 0 else brim[::-1], 8)
        out = f'<path d="{poly(brim)}" fill="{mix(col, INK, 0.18)}"/>' + ink_ring(brim, 7 * s, 0.4)
        dome = [(dcx + math.cos(a) * W * 0.50, base + math.sin(a) * H * 0.42) for a in [math.pi + i * math.pi / 32 for i in range(33)]]
        dome += [(dcx + W * 0.50, base + 4 * s), (dcx - W * 0.50, base + 4 * s)]
        cid = f"ad{int(cx)}{int(hcy)}"
        out += f'<path d="{poly(dome)}" fill="{col}"/><clipPath id="{cid}"><path d="{poly(dome)}"/></clipPath><g clip-path="url(#{cid})">'
        out += f'<ellipse cx="{dcx + f * W * 0.30:.1f}" cy="{base:.1f}" rx="{W * 0.42:.1f}" ry="{H * 0.36:.1f}" fill="{Dk}" opacity="0.5"/>'
        out += f'<ellipse cx="{dcx - f * W * 0.20:.1f}" cy="{base - H * 0.25:.1f}" rx="{W * 0.12:.1f}" ry="{H * 0.10:.1f}" fill="{L}" opacity="0.75"/>'
        # rim band
        out += f'<path d="M {dcx - W * 0.6:.1f} {base - 1 * s:.1f} Q {dcx:.1f} {base + 8 * s:.1f} {dcx + W * 0.6:.1f} {base - 1 * s:.1f}" stroke="{Dk}" stroke-width="{9 * s:.1f}" fill="none" opacity="0.8"/>'
        out += '</g>' + ink_ring(dome, 8 * s, 0.5)
        # crest along the top (seen 3/4: a raised ridge leaning to the facing side)
        cr = [(dcx - f * W * 0.34, base - H * 0.30), (dcx - f * W * 0.12, base - H * 0.46), (dcx + f * W * 0.12, base - H * 0.47), (dcx + f * W * 0.34, base - H * 0.34)]
        cr = catmull(cr if f > 0 else cr[::-1], 10)
        out += f'<path d="{poly(cr)}" stroke="{INK}" stroke-width="{15 * s:.1f}" fill="none" stroke-linecap="round"/>'
        out += f'<path d="{poly(cr)}" stroke="{mix(col, "#ffffff", 0.18)}" stroke-width="{8 * s:.1f}" fill="none" stroke-linecap="round"/>'
        # small grenade badge on the front
        bx, by = dcx + f * W * 0.26, base - H * 0.14
        out += f'<circle cx="{bx:.1f}" cy="{by:.1f}" r="{9 * s:.1f}" fill="{mix(col, "#e8e2c8", 0.35)}" stroke="{INK}" stroke-width="{3 * s:.1f}"/>'
        out += stroke(f"M {bx:.1f} {by - 9 * s:.1f} L {bx + f * 3 * s:.1f} {by - 18 * s:.1f}", s, 3.5, INK)
        return out
    return draw

def wwi_coat(col, pants, belt="#4a3424", pouch="#7a5636"):
    """greatcoat: collar, two button rows, chest pockets, a dark belt with three ammo pouches each side + buckle"""
    Dk = mix(col, INK, 0.40)
    tb = P.trousers_top(pants, belt, P.plain_buckle, y0=0.70)
    def draw(cx, t, w, h, s):
        out = tb(cx, t, w, h, s)
        y = t + h * 0.70
        for side in (-1, 1):
            for k in range(4):     # Ricks-style row of ammo pouches right across the belt
                px = cx + side * w * (0.13 + 0.115 * k)
                out += (f'<rect x="{px - 13 * s:.1f}" y="{y - 17 * s:.1f}" width="{26 * s:.1f}" height="{30 * s:.1f}" rx="{4 * s:.1f}" '
                        f'fill="{pouch}" stroke="{INK}" stroke-width="{3 * s:.1f}"/>')
                out += f'<path d="M {px - 12 * s:.1f} {y - 7 * s:.1f} L {px + 12 * s:.1f} {y - 7 * s:.1f}" stroke="{INK}" stroke-width="{2.2 * s:.1f}"/>'
                out += f'<circle cx="{px:.1f}" cy="{y - 1 * s:.1f}" r="{2.8 * s:.1f}" fill="#c9b47a"/>'
            # lower skirt pocket with a flap
            lx = cx + side * w * 0.3; ly = t + h * 0.8
            out += f'<rect x="{lx - 20 * s:.1f}" y="{ly:.1f}" width="{40 * s:.1f}" height="{30 * s:.1f}" rx="{3 * s:.1f}" fill="none" stroke="{Dk}" stroke-width="{3 * s:.1f}"/>'
            out += f'<path d="M {lx - 21 * s:.1f} {ly:.1f} L {lx + 21 * s:.1f} {ly:.1f} L {lx + 20 * s:.1f} {ly + 11 * s:.1f} L {lx - 20 * s:.1f} {ly + 11 * s:.1f} Z" fill="{mix(col, INK, 0.12)}" stroke="{Dk}" stroke-width="{2.5 * s:.1f}"/>'
            out += f'<circle cx="{lx:.1f}" cy="{ly + 7 * s:.1f}" r="{3 * s:.1f}" fill="#c9b47a"/>'
            # chest pocket
            qx = cx + side * w * 0.40
            out += f'<rect x="{qx - 18 * s:.1f}" y="{t + h * 0.22:.1f}" width="{36 * s:.1f}" height="{30 * s:.1f}" rx="{3 * s:.1f}" fill="none" stroke="{Dk}" stroke-width="{3 * s:.1f}"/>'
            out += f'<path d="M {qx - 17 * s:.1f} {t + h * 0.22:.1f} L {qx + 17 * s:.1f} {t + h * 0.22:.1f}" stroke="{Dk}" stroke-width="{5 * s:.1f}"/>'
            for j in range(3):
                out += f'<circle cx="{cx + side * w * 0.12:.1f}" cy="{t + h * (0.18 + 0.16 * j):.1f}" r="{3.4 * s:.1f}" fill="#c9b47a" stroke="{Dk}" stroke-width="{1.5 * s:.1f}"/>'
        out += P.collar(mix(col, "#ffffff", 0.06), cx, t, w, h, s, spread=0.26, depth=0.14)
        return out
    return draw

HB = "#7f95b8"     # horizon blue
# Ricks Clips limbs (the user's call: keep this face + body, change only hands and legs): no sleeves, thin dark stick
# arms with round ball hands, thin dark stick legs with a small toe kink and no shoes
LIMB = "#2b2028"
STICK = dict(sleeve_len=0.0, arm_w=10, leg_w=11, hand_r=12.5, leg_col=LIMB, arm_col=LIMB, stick_feet=True)
POILU1 = dict(id="poilu1", seed=801, face_dir=1, build="ricks", scale=S, torso=HB, pants=mix(HB, "#3a4a66", 0.25),
              torso_extra=wwi_coat(HB, mix(HB, "#3a4a66", 0.25)), sleeve=HB,
              hat=adrian_helmet(), behind=M.make_behind("cap", "#3a2a20", 801), shoes="#3a2a20", **STICK)
POILU2 = dict(id="poilu2", seed=809, face_dir=-1, build="ricks_stocky", scale=S, torso=HB, pants=mix(HB, "#3a4a66", 0.25),
              torso_extra=wwi_coat(HB, mix(HB, "#3a4a66", 0.25)), sleeve=HB,
              hat=adrian_helmet("#66768f"), behind=M.make_behind("cap", "#2a2224", 809), face_extra=P.moustache("#2a2024", 1.0), shoes="#2a2224", **STICK)

import importlib.util as _iu
_sp = _iu.spec_from_file_location("make_wwi", os.path.join(os.path.dirname(os.path.abspath(__file__)), "make_wwi.py")); W2 = _iu.module_from_spec(_sp); _sp.loader.exec_module(W2)
def dome_helmet(col="#7d8ca3"):
    def draw(cx, hcy, Wd, Hd, s, f, hp):
        h = W2.Head(cx, hcy + Hd * 0.04, Wd * 0.5, f); return W2.hat_adrian(h, col)
    return draw
def wwi_hat(fn, dy=0.04):
    def draw(cx, hcy, Wd, Hd, s, f, hp):
        return fn(W2.Head(cx, hcy + Hd * dy, Wd * 0.5, f))
    return draw
# the main two poilus wear the reference-style low dome helmet
POILU1["hat"] = dome_helmet(); POILU2["hat"] = dome_helmet("#73839b")

# ---- props (get the hand positions) ----
def bulb_prop(hands, s, f):
    x, y = hands["near"]; return W2.prop_bulb(x, y - 10 * s, True)
def plank_prop(hands, s, f):
    (x1, y1), (x2, y2) = hands["near"], hands["far"]; cx, cy = (x1 + x2) / 2, min(y1, y2) - 14 * s
    return f'<rect x="{cx - 230:.1f}" y="{cy - 16:.1f}" width="460" height="30" rx="5" fill="#c8995c" stroke="{INK}" stroke-width="6"/>' + \
           f'<path d="M {cx - 200:.1f} {cy - 2:.1f} L {cx + 180:.1f} {cy - 4:.1f}" stroke="#a5763f" stroke-width="3"/>'
def crate_prop(hands, s, f):
    (x1, y1), (x2, y2) = hands["near"], hands["far"]; cx, cy = (x1 + x2) / 2, min(y1, y2) - 10 * s
    out = f'<rect x="{cx - 95:.1f}" y="{cy - 120:.1f}" width="190" height="122" rx="6" fill="#c08a4e" stroke="{INK}" stroke-width="7"/>'
    out += f'<path d="M {cx - 95:.1f} {cy - 60:.1f} L {cx + 95:.1f} {cy - 60:.1f}" stroke="#8a5f30" stroke-width="5"/>'
    for k in range(4):   # bulbs poking out of the crate
        bx = cx - 66 + k * 44
        out += f'<circle cx="{bx:.1f}" cy="{cy - 140:.1f}" r="22" fill="#fff4b8" stroke="{INK}" stroke-width="5"/><rect x="{bx - 9:.1f}" y="{cy - 124:.1f}" width="18" height="12" fill="#b9b3a6" stroke="{INK}" stroke-width="3"/>'
    return out
def hammer_prop(hands, s, f):
    x, y = hands["near"]; return W2.prop_hammer(x, y, f)
def lever_prop(hands, s, f):
    return ""

HOLD = {"both": ((0.62, 0.50), (0.40, 0.40))}
def hook(cc, pose, face):
    if pose == "bulb": cc["arms"] = D.ARMS["wave"]; cc["prop"] = bulb_prop
    if pose == "plank": cc["arms"] = HOLD; cc["prop"] = plank_prop
    if pose == "crate": cc["arms"] = HOLD; cc["prop"] = crate_prop
    if pose == "hammer": cc["arms"] = D.ARMS["wave"]; cc["prop"] = hammer_prop
    return cc
for k in ("bulb", "plank", "crate", "hammer"):
    D.ARMS.setdefault(k, D.ARMS["wave"])
for c in (POILU1, POILU2): c["pose_hook"] = hook

GENERAL = dict(id="general", seed=861, face_dir=-1, build="ricks_stocky", scale=S * 1.04, torso="#2b3758", pants="#a3262b",
               torso_extra=P.general_coat("#2b3758", "#e2be52", "#f4f1ea"), shoulder_over=P.epaulettes("#e2be52"),
               hat=wwi_hat(W2.hat_kepi, 0.06), behind=M.make_behind("cap", "#6a6a6a", 861), face_extra=P.moustache("#3a3034", 1.25),
               **dict(STICK, leg_col="#a3262b"))
ENGINEER = dict(id="engineer", seed=873, face_dir=1, build="ricks", scale=S, torso="#6b4c34", pants="#4a3a2e",
                torso_extra=P.suit("#6b4c34", "#b5242c", "#f4f0e6", "#4a3a2e"), hat=P.bowler(),
                behind=M.make_behind("cap", "#3a2a20", 873), face_extra=P.moustache("#2a1d1f", 1.1), **STICK)
ENGINEER["pose_hook"] = hook
PILOT = dict(id="pilot", seed=881, face_dir=1, build="ricks", scale=S, torso="#7a4b2c", pants="#4e3a2a",
             torso_extra=wwi_coat("#7a4b2c", "#4e3a2a"), hat=wwi_hat(W2.hat_aviator, 0.02), behind=M.make_behind("none", "#3a2a20", 881), **STICK)
CIV1 = dict(id="civ1", seed=891, face_dir=1, build="ricks", scale=S, torso="#6a5a48", pants="#3a3430",
            torso_extra=P.suit("#6a5a48", "#c8343a", "#efe8da", "#3a3430"), hat=wwi_hat(W2.hat_flatcap, 0.03), behind=M.make_behind("cap", "#3a2a20", 891), **STICK)
CIV2 = dict(id="civ2", seed=897, face_dir=-1, build="ricks", scale=S * 0.96, torso="#4f6aa0", pants="#2f3a52",
            torso_extra=P.suit("#4f6aa0", "#e8d8c0", "#f4ecdc", "#2f3a52"), hat=wwi_hat(W2.hat_cloche, 0.0), behind=M.make_behind("bob", "#3a2422", 897) if False else M.make_behind("cap", "#3a2422", 897), **STICK)

FACES = ("stunned", "suspicious", "nervous", "oh", "unimpressed", "content", "grin", "wow", "smirk", "yell", "big_laugh", "angry",
         "content_b", "grin_b", "oh_b", "smirk_b")   # _b = the same face mid-blink
def plan():
    for c, poses in ((POILU1, ("rest", "point", "shrug", "jump", "walk1", "walk2", "wave", "fist", "hips", "reach", "plank", "hammer")),
                     (POILU2, ("rest", "point", "shrug", "jump", "walk1", "walk2", "wave", "fist", "hips", "reach", "plank", "hammer")),
                     (GENERAL, ("rest", "point", "hips", "fist", "shrug", "jump")),
                     (ENGINEER, ("rest", "point", "shrug", "jump", "walk1", "walk2", "bulb", "crate", "reach", "hips", "wave")),
                     (PILOT, ("rest", "point", "shrug", "drive", "reach", "wave")),
                     (CIV1, ("rest", "point", "shrug", "jump", "wave")), (CIV2, ("rest", "point", "shrug", "jump", "wave"))):
        for pose in poses:
            for fc in FACES:
                D.person(c, f"{c['id']}_{pose}_{fc}", pose, fc)

if __name__ == "__main__":
    plan()
    D.JOBS[:] = [(n, sv, 900 if w == 600 else w) for n, sv, w in D.JOBS]
    if ARGS == ["blinks"]:      # only the blink frames
        D.JOBS[:] = [j for j in D.JOBS if j[0].endswith("_b")]; ARGS = []
    D.run(OUT, ARGS or None)
