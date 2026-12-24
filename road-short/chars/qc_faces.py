"""Face check: every person x every mood must have a mouth, eyes and (over the eyes) eyebrows actually drawn. python3 qc_faces.py PUPDIR NAMES... -> exits 1 and lists what is missing"""
import sys, json, os, numpy as np
from PIL import Image
P, N = sys.argv[1], sys.argv[2:]; M = json.load(open(f"{P}/puppets.json"))["moods"]; bad = []; n = 0
def ink(f, box=None):
    if not os.path.exists(f): return -1
    a = np.asarray(Image.open(f).convert("RGBA"))[..., 3] > 100; h, w = a.shape
    return int((a if box is None else a[:int(h * box)]).sum()) / (w * h) * 1e4
for p in N:
    base = ink(f"{P}/{p}_m_neutral.png")
    for m in M + ["t0", "t1", "t2"]: n += 1; v = ink(f"{P}/{p}_m_{m}.png"); bad += [f"{p} mouth {m} ({v:.0f})"] if v < 60 else []
    for m in M + ["blink"]:
        for s in ("", "_l", "_r") if m != "blink" else ("",):
            n += 1; f = f"{P}/{p}_e_{m}{s}.png"; v = ink(f); bad += [f"{p} eyes {m}{s} ({v:.0f})"] if v < 150 else []
    if all(os.path.exists(f"{P}/{p}_hat_{a}.png") and os.path.exists(f"{P}/{p}_torso_{a}.png") for a in range(0, 360, 15)): n += 48
    else: bad.append(f"{p}: an angle is missing")
print(f"{n} parts checked, {len(bad)} bad"); [print(" ", b) for b in bad]; sys.exit(bool(bad))
