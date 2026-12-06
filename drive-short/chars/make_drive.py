"""Cast for "Why some countries drive on the left" (drive-short), in the Ricks-Clips style:
white bean heads with thick plum ink, THICK dark legs with a soft knee and forward-turned shoes, thick arms with
sleeves and round ball hands, softly shaded clothes, expressive brows.
Run:  python3 make_drive.py [only_prefix]   ->  iceland-short/public/drive/chars/<name>.png + src/videos/drive/sprites.ts
People are 600x1000 with the soles at y=955; riders and animals (animals.py) are 1500x1000, hooves at y=955, facing right.
"""
import os, sys, math, random, io
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
ARGS = sys.argv[1:]; sys.argv = [sys.argv[0]]
import make_characters as M
import drive_parts as P
from make_characters import INK, mix

ROOT = "/home/user/thegeocist/iceland-short"
OUT = f"{ROOT}/public/drive/chars"
FOOT = 955
S = 1.30                       # adult scale: a regular build is ~860 px tall (2.2 m on a 2.6 m card)

# ---------------- arm poses (elbow, hand) in (head widths, torso heights) ----------------
REST = ((0.45, 0.55), (0.46, 0.96))
ARMS = {
    "rest":  {"both": REST},
    "walk1": {"near": ((0.47, 0.55), (0.36, 0.95)), "far": ((0.46, 0.52), (0.24, 0.84))},
    "walk2": {"near": ((0.56, 0.52), (0.66, 0.80)), "far": ((0.50, 0.55), (0.62, 0.92))},
    "reach": {"near": ((0.64, 0.40), (0.95, 0.46)), "far": REST},
    "shrug": {"both": ((0.66, 0.62), (0.90, 0.34))},
    "point": {"near": ((0.68, 0.30), (1.00, 0.16)), "far": REST},
    "drive": {"near": ((0.60, 0.58), (0.34, 0.42)), "far": ((0.56, 0.60), (0.08, 0.44))},
    "fist":  {"near": ((0.68, 0.06), (0.72, -0.42)), "far": ((0.60, 0.40), (0.36, 0.62))},
    "carry": {"both": ((0.80, -0.30), (0.50, -1.02))},
    "wrench": {"near": ((0.64, 0.52), (0.64, 0.30)), "far": REST},
    "jump":  {"both": ((0.70, 0.02), (0.84, -0.40))},
    "wave":  {"near": ((0.70, 0.06), (0.80, -0.44)), "far": REST},
    "push":  {"near": ((0.70, 0.40), (1.02, 0.34)), "far": ((-0.20, 0.50), (-0.88, 0.44))},
    "tuck":  {"near": ((0.56, 0.58), (0.16, 0.42)), "far": REST},
    "hips":  {"both": ((0.72, 0.42), (0.40, 0.74))},
}
LEGS = {"walk1": "walk1", "walk2": "walk2", "jump": "jump", "drive": "sit"}

def pose_cfg(c, pose):
    """apply an arm/leg pose to a character dict (returns a copy)"""
    cc = dict(c)
    cc["arms"] = ARMS[pose]
    cc["legs_pose"] = LEGS.get(pose, "stand")
    if pose == "shrug": cc["palms_up"] = True
    if pose == "point": cc["point"] = "near"
    if pose == "fist": cc["fist"] = "near"
    if pose == "jump": cc["lean"] = -7
    if pose in ("walk1", "walk2"): cc["lean"] = 3
    return cc

# ---------------- render helpers ----------------
def svg_for(c, w=600, h=1000, ox=None):
    return M.svg_doc(M.character(c, ox if ox is not None else w/2, FOOT), w, h)

def write_png(svg, path, w=600):
    import cairosvg
    cairosvg.svg2png(bytestring=svg.encode(), write_to=path, output_width=w)

JOBS = []           # (name, svg, width)
def add(name, svg, w=600):
    JOBS.append((name, svg, w))

def person(c, name, pose, face, extra_face=None):
    cc = pose_cfg(c, pose)
    cc["face"] = P.face(face, extra_face or c.get("face_extra"))
    if c.get("pose_hook"): cc = c["pose_hook"](cc, pose, face)
    add(name, svg_for(cc))

# =====================================================================================
# THE HERO: the Texan tourist
# =====================================================================================
JEANS = "#3d5f96"
TOURIST = dict(id="tourist", seed=501, face_dir=1, build="stocky", scale=S, torso="#8cc3ea", pants=JEANS,
               torso_extra=P.western_shirt("#8cc3ea", "#f6f3ee", JEANS), sleeve="#8cc3ea", sleeve_len=0.55,
               hat=P.brim_hat("#9a6234", "#3a2418", "pinch"), behind=M.make_behind("cap", "#7a4a2a", 501),
               shoes="#7a4526", shoe_kind="boot", face_extra=None)

if __name__ == "__main__" and (not ARGS or ARGS[0] == "test"):
    os.makedirs(OUT, exist_ok=True)
    for pose in ["rest", "walk1", "walk2", "reach", "shrug", "point", "drive"]:
        person(TOURIST, f"tourist_{pose}_content", pose, "content")
    for fc in P.FACE_NAMES:
        person(TOURIST, f"tourist_rest_{fc}", "rest", fc)

def _render(job):
    name, svg, w, out_dir = job
    write_png(svg, f"{out_dir}/{name}.png", w)
    return name

def run(out_dir):
    from multiprocessing import Pool
    os.makedirs(out_dir, exist_ok=True)
    with Pool(min(16, os.cpu_count() or 4)) as pool:
        done = pool.map(_render, [(n, s, w, out_dir) for n, s, w in JOBS], chunksize=2)
    print("rendered", len(done), "->", out_dir)
    return done

if __name__ == "__main__" and ARGS and ARGS[0] == "test":
    run(ARGS[1] if len(ARGS) > 1 else "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/drv/chars/t1")
