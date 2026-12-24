"""The measured half of the preset's checks (iceland-short/src/videos/drive/preset.ts, CHECKS.measured).
python3 -I qc.py FRAMES_DIR [step]   prints pass/FAIL for each rule; the seen half is done by eye in full-size crops"""
import sys, os, glob, numpy as np
from PIL import Image
F = sorted(glob.glob(os.path.join(sys.argv[1], "f_*.jpg")))[::int(sys.argv[2]) if len(sys.argv) > 2 else 1]
rows, prev, dif = [], None, []
for f in F:
    a = np.asarray(Image.open(f).convert("RGB").resize((270, 480), Image.LANCZOS), np.float32) / 255; a = np.concatenate([a[:355], a[405:]]) # without the caption line
    Y = a @ [.2126, .7152, .0722]; mx, mn = a.max(-1), a.min(-1); sat = (mx - mn) / np.maximum(mx, .02); warm = (a[..., 0] > a[..., 2] * 1.25) & (sat > .22); cool = (a[..., 2] > a[..., 0] * 1.2) & (sat > .22); far, near = a[120:200], a[330:]
    rows.append([(mn > .985).mean() * 100, np.percentile(Y, 1) * 100, warm.mean() * 100, cool.mean() * 100, np.percentile(far @ [.2126, .7152, .0722], 10) * 100 - np.percentile(near @ [.2126, .7152, .0722], 10) * 100, Y.mean() * 100, np.percentile(Y, 95) * 100 - np.percentile(Y, 5) * 100])
    if prev is not None: dif.append(np.abs(a - prev).mean() * 100)
    prev = a
r = np.array(rows); d = np.array(dif)
def say(ok, name, txt): print(("pass  " if ok else "FAIL  ") + name + ": " + txt)
say(r[:, 0].max() < 1.5, "nothing burnt out", "white at most %.2f %%" % r[:, 0].max())
say(3 <= np.median(r[:, 1]) <= 14, "deep shadows keep colour", "darkest 1 %% sits at %.1f %%" % np.median(r[:, 1]))
say(np.median(r[:, 2]) > 4 and np.median(r[:, 3]) > 4, "warm against cool", "warm %.0f %%, cool %.0f %%" % (np.median(r[:, 2]), np.median(r[:, 3])))
say(np.median(r[:, 4]) > 2, "distance paler than foreground", "+%.1f" % np.median(r[:, 4]))
say(np.median(r[:, 6]) > 35, "not evenly lit", "light to dark range %.0f %%, mean %.0f %%" % (np.median(r[:, 6]), np.median(r[:, 5])))
if len(d) > 4:
    m = np.array([np.median(d[max(0, i - 4):i + 5]) for i in range(len(d))]); bad = [os.path.basename(F[i + 1]) for i in range(len(d)) if d[i] > 2.6 * m[i] + .6]; say(not bad, "no jumps", ", ".join(bad) or "steady")
