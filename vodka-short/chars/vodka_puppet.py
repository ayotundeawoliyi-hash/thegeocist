"""Puppet layers for the 3D sets: per character a torso, skull, hat, one face layer per expression (+ a blink twin, + talking mouths) and a boot, all lit like the
approved line-up (warm key left, violet right). usage: python3 vodka_puppet.py OUTDIR ; coordinates are the drawing's own units."""
import sys, os, json, subprocess
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vodka_poses as V
M = V.M
FACES = {"planner": "smug shock grit laugh strain stern deadpan", "partner": "strain shock laugh grit deadpan smug", "guard": "stern shock deadpan grit smug laugh",
         "brother": "deadpan laugh smug shock", "customer": "yuck deadpan smug shock", "guard2": "deadpan stern shock", "oldman": "deadpan shock smug stern"}
def lit(path, box):
    a = np.asarray(Image.open(path).convert("RGBA")).astype(float); H, W = a.shape[:2]; x0, y0, w, h = box
    x = ((x0 + np.linspace(0, 1, W) * w) + 310) / 620; y = ((y0 + np.linspace(0, 1, H) * h) + 235) / 815
    t = np.clip((x[None, :] - .24) / .5 * .62 + y[:, None] * .42, 0, 1)[..., None]
    L = np.array([1.10, 1.03, .92]) * (1 - t) + np.array([.62, .57, .78]) * t
    a[..., :3] = np.clip(a[..., :3] * L + np.array([8, 3, 8]), 0, 255); Image.fromarray(a.astype("uint8")).save(path)
if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); jobs = []; meta = {}
    TB, HB, BB = (-160, 60, 320, 330), (-165, -250, 330, 375), (-45, -45, 90, 135)
    for n, q in {**V.P, **V.EXTRA}.items():
        d = V.draw(n, torso=True); d.vb = TB; jobs.append((f"{n}_torso", d, TB))
        fs = FACES[n].split() + [f"t_{e}_{m}" for e in ("smug", "stern", "shock") for m in range(3)]
        for k in ("skull", "hat"): d = V.draw(n, "smug", True, part=k); d.vb = HB; jobs.append((f"{n}_{k}", d, HB))
        for f in fs:
            for b in (False, True):
                V.BLINK[0] = b; d = V.draw(n, f, True, part="face"); d.vb = HB; jobs.append((f"{n}_{f}{'_b' if b else ''}", d, HB))
        V.BLINK[0] = False; d = M.Doc(n + "boot", seed=9); d.vb = BB; d.clean = False; V.boot(d, 0, 0, q["boots"], 1, 0, False); jobs.append((f"{n}_boot", d, BB))
        wt, wb = q["w"]; hx, hy, rot = q["head"]
        meta[n] = dict(faces=fs, bot=90 + (q["bot"] - 90) * V.S, wt=wt * V.S, wb=wb * V.S, head=[hx, hy + 16, rot], legs=[[l[0][0] * .68, l[1][0] * .86, l[1][1]] for l in q["legs"]])
    tmp = os.path.join(out, "_svg"); os.makedirs(tmp, exist_ok=True); args = []
    for k, d, _ in jobs: open(f"{tmp}/{k}.svg", "w").write(d.svg()); args += [f"{tmp}/{k}.svg", f"{out}/{k}.png"]
    ps = [subprocess.Popen(["node", V.REND, "3"] + [x for q in list(zip(args[::2], args[1::2]))[k::4] for x in q]) for k in range(6)]; assert not any(p.wait() for p in ps)
    with ProcessPoolExecutor(6) as ex: list(ex.map(lit, [f"{out}/{k}.png" for k, _, _ in jobs], [(b[0], b[1] + (75 if b is HB else 440 if b is BB else 0), b[2], b[3]) for _, _, b in jobs]))
    json.dump(dict(boxes=dict(torso=TB, head=HB, boot=BB), who=meta), open(f"{out}/puppets.json", "w")); print(len(jobs), "layers")
