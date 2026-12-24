# Sprite sets for the 3D gravity-hill short: each main character in a few arm poses x the reactions the script needs,
# plus the 23-kid bus crowd. Uses make_characters.py (the skill's character code) unchanged.
import os, sys
sys.argv = ["x"]
import make_characters as M

OUT = sys.argv[1] if len(sys.argv) > 1 else "../../iceland-short/public/gravity/chars"
OUT = "../../iceland-short/public/gravity/chars"
os.makedirs(OUT, exist_ok=True)
POSES = {
    "rest": ((0.45, 0.55), (0.46, 0.96)),
    "front": ((0.45, 0.64), (0.09, 0.60)),
    "up": ((0.62, 0.02), (0.76, -0.42)),
    "half": ((0.60, 0.40), (0.72, 0.10)),
}
PLAN = {
    "farmer": (["rest", "front", "up", "half"], ["bored", "suspicious", "oh", "smirk", "unimpressed", "content", "stunned", "big_laugh", "wow", "grin"]),
    "teacher": (["front", "rest", "up", "half"], ["smirk", "oh", "stunned", "suspicious", "nervous", "unimpressed", "content", "wow"]),
    "kid": (["up", "rest"], ["scream", "wow", "big_laugh", "oh", "lol"]),
}
n = 0
for c in M.CHARS:
    poses, faces = PLAN[c["id"]]
    acc = M.ACCESSORY.get(c["id"])
    for p in poses:
        for k in faces:
            cc = dict(c); cc["arms"] = {"both": POSES[p]}; cc["face"] = M.with_overlay(M.face_lib2(k), acc) if acc else M.face_lib2(k)
            fn = f"{OUT}/{c['id']}_{p}_{k}.svg"
            open(fn, "w").write(M.svg_doc(M.character(cc, 300, 950), 600, 1000))
            M.to_png(fn, fn[:-4] + ".png", 600); os.remove(fn); n += 1
os.makedirs(OUT + "/kids", exist_ok=True)
for i, k in enumerate(M.make_kids()):
    fn = f"{OUT}/kids/k{i}.svg"; open(fn, "w").write(M.svg_doc(M.character(k, 300, 950), 600, 1000)); M.to_png(fn, fn[:-4] + ".png", 400); os.remove(fn); n += 1
print("sprites", n)
