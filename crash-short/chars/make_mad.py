# Extra gravity-hill sprites: the teacher driving the bus, furious, face gone purple (same skill character code, recoloured head).
import os, sys
sys.argv = ["x"]
import make_characters as M
OUT = "../../iceland-short/public/gravity/chars"
PURPLE, PURPLE_L = "#a45bd1", "#c79ae6"
def mad(x, y, W, H, s, f):
    ex = W * 0.13; y = y - 6 * s; my = y + H * 0.24
    out = M.eyes_dot(x, y + 6 * s, s, ex)
    out += M.tapered((x - ex - 24 * s, y - 36 * s), (x - ex, y - 28 * s), (x - ex + 22 * s, y - 14 * s), 13, 1)   # angry V brows
    out += M.tapered((x + ex - 22 * s, y - 14 * s), (x + ex, y - 28 * s), (x + ex + 24 * s, y - 36 * s), 13, 1)
    out += M.mouth_gritted(x, my + 6 * s, s)
    vx, vy = x + ex + 34 * s, y - 62 * s   # throbbing anger vein
    for a, b in (((-1, -1), (-0.3, -0.3)), ((1, -1), (0.3, -0.3)), ((-1, 1), (-0.3, 0.3)), ((1, 1), (0.3, 0.3))):
        out += M.stroke(f"M {vx + a[0] * 13 * s:.1f} {vy + a[1] * 13 * s:.1f} Q {vx + b[0] * 4 * s:.1f} {vy + b[1] * 4 * s:.1f} {vx + a[0] * 2 * s + b[0] * 14 * s:.1f} {vy + a[1] * 2 * s - b[1] * 14 * s:.1f}", s, 5.5, "#d0213a")
    return out
POSES = {"front": ((0.45, 0.64), (0.09, 0.60)), "up": ((0.62, 0.02), (0.76, -0.42))}
M.HEAD = PURPLE
c = [c for c in M.CHARS if c["id"] == "teacher"][0]; acc = M.ACCESSORY.get("teacher")
for p, arms in POSES.items():
    cc = dict(c); cc["arms"] = {"both": arms}; cc["face"] = M.with_overlay(mad, acc) if acc else mad
    fn = f"{OUT}/teacher_{p}_mad.svg"
    open(fn, "w").write(M.svg_doc(M.character(cc, 300, 950), 600, 1000).replace("#fffdf8", PURPLE_L))
    M.to_png(fn, fn[:-4] + ".png", 600); os.remove(fn)
print("ok")
