"""More children for the crowd: the drawings of alfie and ruth in other clothes, hair and caps. python3 puppy_kids.py DIR   (after road_puppet.py DIR puppy_cast)
Each rule moves one colour family: (hue from, hue to, new hue, saturation x, value x), hue 0..360. Skin, ink, eyes and whites stay."""
import sys, os, json, glob, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
G, Y, B = (100, 190), (36, 60), (16, 35)                      # alfie: green wool, yellow scarf, brown cap
P, H = (325, 361), (30, 50)                                   # ruth: rose gown, golden hair
KIDS = {"alfien": ("nightb", [(*P, 215, 1.0, 1.0)]), "tom": ("alfie", [(*G, 215, 1.0, .95), (*Y, 6, 1.0, .85), (*B, 215, .45, .8)]), "ben": ("alfie", [(*G, 38, 1.05, 1.3), (*Y, 150, .8, .7), (*B, 350, .9, .8)]),
        "ruthc": ("ruth", [(*P, 356, 2.9, .84)]), "may": ("ruth", [(*P, 160, 1.9, .68), (*H, 20, .8, .5)]), "ivy": ("ruth", [(*P, 262, 1.6, .74), (*H, 14, 1.0, .78)])}
def one(a):
    src, dst, rules = a; im = Image.open(src).convert("RGBA"); A = np.asarray(im)[..., 3]; X = np.asarray(im.convert("RGB").convert("HSV")).astype(np.float32); h, s, v = X[..., 0] * 360 / 255, X[..., 1], X[..., 2]; h2, s2, v2 = h.copy(), s.copy(), v.copy()
    top = np.arange(A.shape[0])[:, None] < A.shape[0] * (.585 if '_hat' in src and 'alfie' in src else 2)      # below the cap: hair and freckles keep their colour
    for lo, hi, to, ks, kv in rules:
        m = (h >= lo) & (h < hi) | ((hi > 360) & (h < 8)); w = np.clip((s - 14) / 40, 0, 1) * np.clip((v - 60) / 50, 0, 1) * m * top; h2 = np.where(w > .02, to + (h - (lo + hi) / 2) * .35, h2); s2 += (s * ks - s) * w; v2 += (v * kv - v) * w
    O = Image.fromarray(np.stack([(h2 % 360) * 255 / 360, np.clip(s2, 0, 255), np.clip(v2, 0, 255)], -1).astype(np.uint8), "HSV").convert("RGB"); O.putalpha(Image.fromarray(A)); O.save(dst, compress_level=1)
if __name__ == "__main__":
    D = sys.argv[1]; J = json.load(open(f"{D}/puppets.json")); jobs = []
    for k, (b, r) in KIDS.items():
        J["who"][k] = J["who"][b]
        for f in glob.glob(f"{D}/{b}_*.png"): n = os.path.basename(f)[len(b):]; jobs.append((f, f"{D}/{k}{n}", r if any(t in n for t in ("_torso", "_hat", "_h_", "_skull")) and not (n.startswith("_skull") and b == "alfie") else []))
    with ProcessPoolExecutor(3) as ex: list(ex.map(one, jobs, chunksize=8))
    json.dump(J, open(f"{D}/puppets.json", "w")); print(len(jobs), "layers")
