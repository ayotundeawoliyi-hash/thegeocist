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
REST = ((0.54, 0.55), (0.60, 0.97))
ARMS = {
    "rest":  {"both": REST},
    "walk1": {"near": ((0.47, 0.55), (0.36, 0.95)), "far": ((0.46, 0.52), (0.24, 0.84))},
    "walk2": {"near": ((0.56, 0.52), (0.66, 0.80)), "far": ((0.50, 0.55), (0.62, 0.92))},
    "reach": {"near": ((0.64, 0.40), (0.95, 0.46)), "far": REST},
    "shrug": {"both": ((0.66, 0.62), (0.90, 0.34))},
    "point": {"near": ((0.68, 0.30), (1.00, 0.16)), "far": REST},
    "drive": {"near": ((0.60, 0.58), (0.34, 0.42)), "far": ((0.56, 0.60), (0.08, 0.44))},
    "fist":  {"near": ((0.68, 0.06), (0.72, -0.42)), "far": ((0.60, 0.40), (0.36, 0.62))},
    "carry": {"both": ((0.84, -0.30), (0.52, -0.98))},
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
# THE CAST
# =====================================================================================
JEANS = "#3d5f96"
PURPLE = "#9a4fd0"
def purple(c):
    """same character, face gone purple with rage + steam puffs"""
    cc = dict(c)
    cc.update(skin=PURPLE, skin_dark=mix(PURPLE, "#2a0a40", 0.38), skin_shade=mix(PURPLE, "#3a1050", 0.32), steam=True)
    return cc

TOURIST = dict(id="tourist", seed=501, face_dir=1, build="stocky", scale=S, torso="#8cc3ea", pants=JEANS,
               torso_extra=P.western_shirt("#8cc3ea", "#f6f3ee", JEANS), sleeve="#8cc3ea", sleeve_len=0.72,
               hat=P.brim_hat("#9a6234", "#3a2418", "pinch"), behind=M.make_behind("cap", "#7a4a2a", 501),
               shoes="#7a4526", shoe_kind="boot")

DRIVER2 = dict(id="driver2", seed=517, face_dir=-1, build="regular", scale=S, torso="#3f8a4a", pants=JEANS,
               torso_extra=P.plaid_shirt("#3f8a4a", JEANS), sleeve="#3f8a4a", sleeve_len=0.72,
               hat=P.cap("#d8322e", mesh="#f1ede4"), behind=M.make_behind("cap", "#6a4a32", 517),
               face_extra=P.stubble, shoes="#4a3428")

LONDONER = dict(id="londoner", seed=533, face_dir=1, build="thin", scale=1.12, torso="#6f7480", pants="#4a4e58",
                torso_extra=P.suit("#6f7480", "#1e1b22", "#f4f3ef", "#4a4e58", "#c4262e"), sleeve="#6f7480", sleeve_len=0.80,
                hat=P.bowler(), behind=M.make_behind("cap", "#4a3a2e", 533), face_extra=P.moustache("#3a2e2a", 0.8), shoes="#1e1b22")

def londoner_hook(cc, pose, face):
    if pose == "jump": cc["hold"] = {"far": P.umbrella_held(ang=12)}
    elif pose == "point": cc["hold"] = {"far": P.umbrella_cane(ground=FOOT)}
    else: cc["hold"] = {"near": P.umbrella_cane(ground=FOOT)}
    return cc
LONDONER["pose_hook"] = londoner_hook

WORKERS = [
    dict(id="worker1", seed=541, face_dir=1, build="regular", scale=1.10, torso="#ff7a1a", pants="#2f3a52",
         torso_extra=P.hivis("#2f5fb0", "#ff7a1a", "#dfe4ea", "#2f3a52"), sleeve="#2f5fb0", sleeve_len=0.72,
         hat=P.hard_hat(), behind=M.make_behind("cap", "#5a3b24", 541), shoes="#3a2a20", sign="keep"),
    dict(id="worker2", seed=547, face_dir=-1, build="chubby", scale=1.12, torso="#ff7a1a", pants="#3a3a48",
         torso_extra=P.hivis("#8d939c", "#ff8a1f", "#dfe4ea", "#3a3a48"), sleeve="#8d939c", sleeve_len=0.42,
         hat=P.hard_hat(), behind=M.make_behind("cap", "#2a2224", 547), face_extra=P.stubble, shoes="#2a2224", sign="diamond"),
    dict(id="worker3", seed=553, face_dir=1, build="thin", scale=0.98, torso="#ff7a1a", pants="#2c3a2e",
         torso_extra=P.hivis("#2a3550", "#ff7a1a", "#dfe4ea", "#2c3a2e"), sleeve="#2a3550", sleeve_len=0.72,
         hat=P.hard_hat("#f2f0e8"), behind=M.make_behind("cap", "#c7772f", 553), face_extra=P.glasses, shoes="#3a2a20", sign="arrow"),
]
def worker_hook(cc, pose, face):
    if pose == "carry": cc["prop"] = P.sign_board(cc["sign"]); cc["no_hand"] = {"near": True, "far": True}
    if pose == "wrench": cc["hold"] = {"near": P.spanner()}
    return cc
for w in WORKERS: w["pose_hook"] = worker_hook

RICKSHAW = dict(id="rickshaw", seed=561, face_dir=1, build="regular", scale=S, torso="#c8ad74", pants="#4a4234",
                torso_extra=P.work_shirt("#c8ad74", "#4a4234", 2, False), sleeve="#c8ad74", sleeve_len=0.45,
                hat=M.make_hair("messy", "#1f1a1c", 561), behind=M.make_behind("none", "#1f1a1c", 561),
                face_extra=P.moustache("#1f1a1c", 1.0), shoes="#5a3b24")
SALARY = dict(id="salary", seed=569, face_dir=1, build="regular", scale=S, torso="#f4f5f8", pants="#2f3340",
              torso_extra=P.shirt_tie("#f4f5f8", "#1f2f5a", "#2f3340"), sleeve="#f4f5f8", sleeve_len=0.72,
              hat=P.side_part("#1f1a1c"), shoes="#1e1b22")
AUSSIE = dict(id="aussie", seed=577, face_dir=1, build="stocky", scale=S, torso="#b89a5e", pants="#6a5a3e",
              torso_extra=P.work_shirt("#b89a5e", "#6a5a3e", 2, True), sleeve="#b89a5e", sleeve_len=0.45,
              hat=P.brim_hat("#9a8250", "#4a3a26", "round", curl=0.30, rx_k=0.90, ry_k=0.18, lift=0.44, ch=0.40, cord="#d9c79a"),
              behind=M.make_behind("cap", "#8a5a34", 577), face_extra=P.stubble, shoes="#6a4428")
SAMOAN = dict(id="samoan", seed=585, face_dir=1, build="chubby", scale=S, torso="#1fa59a", pants="#2f3a52",
              torso_extra=P.floral_shirt("#1fa59a", "#e2384a", "#2f8a3a", "#2f3a52", 585), sleeve="#1fa59a", sleeve_len=0.45,
              hat=M.make_hair("curly", "#1f1a1c", 585), behind=M.make_behind("none", "#1f1a1c", 585), shoes="#3a2a20")
def samoan_hook(cc, pose, face):
    if pose == "wave": cc["prop"] = P.wave_marks
    return cc
SAMOAN["pose_hook"] = samoan_hook

GENERAL = dict(id="general", seed=593, face_dir=1, build="stocky", scale=1.14, torso="#1f2f66", pants="#ece6d6",
               torso_extra=P.general_coat(), sleeve="#1f2f66", sleeve_len=0.80, leg_col="#e4dece",
               leg_extra=P.tall_boots(), shoulder_over=P.epaulettes(), shoes="#1e1b22",
               hat=P.bicorne(), behind=M.make_behind("cap", "#3a2a20", 593))
def general_hook(cc, pose, face):
    if pose == "rest": cc["arms"] = ARMS["tuck"]; cc["no_hand"] = {"near": True}
    return cc
GENERAL["pose_hook"] = general_hook

# ---------------- crowd: mixed builds, clothes, hats; faces baked in ----------------
def make_crowd(n=24, seed=2031):
    rnd = random.Random(seed)
    HAIR = ["#1f1a1c", "#3b2a20", "#5a3b24", "#8a4f2a", "#c7772f", "#e0b54f", "#2a2224", "#9a948c"]
    SH = ["#ef8a2e", "#3f8fd6", "#e04b4b", "#43a86b", "#8e5bd0", "#f2c230", "#2fb3b0", "#ea6fa4", "#6c7a89", "#f08c5a", "#e9edf2", "#9fd0b4", "#c84a7a", "#4a6fd0"]
    PANTS = ["#2f4c8a", "#3a3a48", "#4a3b33", "#2c5d4a", "#2a2a30", JEANS, "#5a4a3a"]
    FACES = ["content", "oh", "smirk", "unimpressed", "grin", "suspicious", "wow", "stunned", "nervous", "content", "oh", "grin"]
    BUILDS = ["regular", "thin", "chubby", "stocky", "regular"]
    out = []
    for i in range(n):
        girl = i % 3 == 1
        b = BUILDS[i % len(BUILDS)] if i < 10 else rnd.choice(BUILDS)
        sc = {"thin": 1.12, "regular": S, "chubby": S, "stocky": S}[b] * rnd.uniform(0.94, 1.02)
        shirt = SH[(i*5) % len(SH)]; pants = rnd.choice(PANTS); hair = rnd.choice(HAIR)
        c = dict(id=f"crowd{i}", seed=700 + i*13, face_dir=rnd.choice([-1, 1]), build=b, scale=sc, torso=shirt, pants=pants,
                 sleeve=shirt, sleeve_len=rnd.choice([0.42, 0.45, 0.72]), shoes=rnd.choice(["#2b2230", "#5a3b24", "#3a2a20", "#e8e2d4", "#c4262e"]),
                 face_name=FACES[i % len(FACES)])
        kind = i % 6
        if kind == 0: c["torso_extra"] = P.plaid_shirt(shirt, pants)
        elif kind == 1: c["torso_extra"] = P.tee(shirt, pants, stripe=mix(shirt, "#ffffff", 0.45))
        elif kind == 2: c["torso_extra"] = P.jacket(shirt, rnd.choice(["#f4f1ea", "#2a2a30", "#e8d7b4"]), pants)
        elif kind == 3: c["torso_extra"] = P.work_shirt(shirt, pants, rnd.choice([1, 2]), False)
        elif kind == 4: c["torso_extra"] = P.pattern(rnd.choice(["stripes", "dots", "collar"]), shirt, pants)
        else: c["torso_extra"] = P.shirt_tie(mix(shirt, "#ffffff", 0.55), rnd.choice(["#c4262e", "#1f2f5a", "#2a2a30", "#3f8a4a"]), pants, badge=rnd.random() < 0.5)
        if girl:
            st = rnd.choice(["long", "ponytail", "bob", "long"])
            c["hat"] = M.hair_front(st, hair, c["seed"]); c["behind"] = M.hair_back(st, hair, c["seed"])
            if rnd.random() < 0.5: c["tails"] = P.skirt(rnd.choice(["#2f4c8a", "#3a3a48", "#b23c5a", "#e8e2d4", "#5b3a6b"]))
        else:
            st = rnd.choice(["bowl", "spiky", "curly", "messy", "bald", "cap", "beanie", "hat", "bowler", "part"])
            if st == "cap": c["hat"] = P.cap(rnd.choice(["#d8423a", "#3f8fd6", "#43a86b", "#f2c230", "#2a2a30"])); c["behind"] = M.make_behind("cap", hair, c["seed"])
            elif st == "hat": c["hat"] = P.brim_hat(rnd.choice(["#c9a86a", "#6a5a4a", "#e8dcc0"]), "#3a2418", "round", curl=0.2, rx_k=0.74, ry_k=0.15, lift=0.44, ch=0.36); c["behind"] = M.make_behind("cap", hair, c["seed"])
            elif st == "bowler": c["hat"] = P.bowler(rnd.choice(["#1e1b22", "#4a3a2e"])); c["behind"] = M.make_behind("cap", hair, c["seed"])
            elif st == "part": c["hat"] = P.side_part(hair)
            else: c["hat"] = M.make_hair(st, rnd.choice(["#d8423a", "#3f8fd6", "#43a86b"]) if st == "beanie" else hair, c["seed"]); c["behind"] = M.make_behind(st, hair, c["seed"])
            if rnd.random() < 0.3: c["face_extra"] = rnd.choice([P.stubble, P.moustache(hair), P.glasses])
        if girl and rnd.random() < 0.3: c["face_extra"] = P.glasses
        out.append(c)
    return out
CROWD = make_crowd()

# =====================================================================================
# the sprite list (names follow drive-short/SPRITES.md exactly)
# =====================================================================================
def plan():
    T_FACES = ["content", "oh", "nervous", "suspicious", "stunned", "smirk", "yell", "angry", "grin", "wow"]
    for pose in ["rest", "walk1", "walk2", "reach", "shrug", "point", "drive"]:
        for fc in T_FACES: person(TOURIST, f"tourist_{pose}_{fc}", pose, fc)
    for pose in ["rest", "shrug", "drive", "fist"]:
        for fc in ["angry", "yell"]:
            person(purple(TOURIST), f"tourist_purple_{pose}_{fc}", pose, fc)
            person(purple(DRIVER2), f"driver2_purple_{pose}_{fc}", pose, fc)
    for pose in ["drive", "rest"]:
        for fc in ["content", "oh", "stunned"]: person(DRIVER2, f"driver2_{pose}_{fc}", pose, fc)
    for pose in ["rest", "jump", "point"]:
        for fc in ["stunned", "unimpressed", "oh", "suspicious"]: person(LONDONER, f"londoner_{pose}_{fc}", pose, fc)
    for w in WORKERS:
        for pose in ["rest", "carry", "wrench"]:
            for fc in ["nervous", "stunned", "oh"]: person(w, f"{w['id']}_{pose}_{fc}", pose, fc)
    for pose in ["drive", "rest"]:
        for fc in ["big_laugh", "content"]: person(RICKSHAW, f"rickshaw_{pose}_{fc}", pose, fc)
        for fc in ["content", "oh"]: person(SALARY, f"salary_{pose}_{fc}", pose, fc)
        for fc in ["content", "grin"]: person(AUSSIE, f"aussie_{pose}_{fc}", pose, fc)
    for pose in ["rest", "drive", "wave"]:
        for fc in ["big_laugh", "wow", "grin", "content"]: person(SAMOAN, f"samoan_{pose}_{fc}", pose, fc)
    for pose in ["rest", "push", "point"]:
        for fc in ["smirk", "grin", "suspicious"]: person(GENERAL, f"general_{pose}_{fc}", pose, fc)
    for i, c in enumerate(CROWD):
        person(c, f"crowd_{i:02d}", "rest", c["face_name"])
        if i < 12: person(c, f"crowd_{i:02d}_drive", "drive", c["face_name"])

def _render(job):
    name, svg, w, out_dir = job
    write_png(svg, f"{out_dir}/{name}.png", w)
    return name

def run(out_dir, only=None):
    from multiprocessing import Pool
    os.makedirs(out_dir, exist_ok=True)
    jobs = [(n, s, w, out_dir) for n, s, w in JOBS if not only or any(n.startswith(o) for o in only)]
    with Pool(min(16, os.cpu_count() or 4)) as pool:
        done = pool.map(_render, jobs, chunksize=2)
    print("rendered", len(done), "->", out_dir)
    return done

def write_sprites_ts():
    names = sorted(f[:-4] for f in os.listdir(OUT) if f.endswith(".png"))
    body = ",\n  ".join(", ".join(f'"{n}"' for n in names[i:i+6]) for i in range(0, len(names), 6))
    ts = ("// Generated by drive-short/chars/make_drive.py: every PNG in public/drive/chars (names per drive-short/SPRITES.md).\n"
          "// People: 600x1000, soles at y=955. Riders/animals: 1500x1000, hooves at y=955, facing right (flip the card to face left).\n"
          "// *_drive sprites are SEATED (short bent legs, feet at y=955): the hips sit ~0.16 card-heights above the feet line,\n"
          "// so for a driver put the card's feet ~0.42 m (x Act.s) below the seat cushion, or just sink it into the car body.\n"
          f"export const SPRITES: string[] = [\n  {body},\n];\n")
    open(f"{ROOT}/src/videos/drive/sprites.ts", "w").write(ts)
    print("sprites.ts:", len(names), "names")

if __name__ == "__main__":
    plan()
    import animals
    animals.plan(add)
    if ARGS and ARGS[0] == "test":
        run(ARGS[1], ARGS[2:] or None)
    else:
        run(OUT, ARGS or None)
        write_sprites_ts()
