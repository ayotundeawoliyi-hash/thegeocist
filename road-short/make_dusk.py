"""Evening sky for the sea shot: deep blue above, lavender and a last peach glow at the horizon, long streaks of cloud lit by the moon from above and the sunk sun from below.
python3 make_dusk.py OUT.jpg [seed]   covers 90 degrees across, 0..66 degrees up; bottom row = horizon"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import zoom, gaussian_filter
def fbm(r, h, w, sx, sy, o=6, g=.52):
    out = np.zeros((h, w), np.float32); a = 1; t = 0
    for i in range(o):
        ny, nx = max(3, int(sy * 2 ** i)) + 3, max(3, int(sx * 2 ** i)) + 3; n = r.random((ny, nx)).astype(np.float32); z = zoom(n, (h / (ny - 3), w / (nx - 3)), order=3 if i < 4 else 1)[:h, :w]; out += a * z; t += a; a *= g
    return out / t
def main(out, seed=5):
    r = np.random.default_rng(seed); W, H = 3072, 2252; v = np.linspace(1, 0, H)[:, None]; el = v * 66; u = np.linspace(-45, 45, W)[None]
    K = [(0, "#e2b8a6"), (1.6, "#d8b3b4"), (4.5, "#b6a8ca"), (9, "#8f9bd0"), (16, "#6483c4"), (27, "#3d62ac"), (44, "#27488c"), (66, "#1a3370")]; c = np.array([[int(k[1][i:i + 2], 16) / 255 for i in (1, 3, 5)] for k in K]); sky = np.stack([np.interp(el[:, 0], [k[0] for k in K], c[:, i]) for i in range(3)], -1)[:, None].repeat(W, 1).astype(np.float32)
    warp = (fbm(r, H, W, 3, 5) - .5) * 90
    def layer(e0, e1, sx, sy, th, soft, lit, shd, op):
        global_n = fbm(r, H, W, sx, sy, 7); yy = np.clip(np.arange(H)[:, None] + warp, 0, H - 1).astype(int); n = global_n[yy, np.arange(W)[None]]; b = np.exp(-((el - (e0 + e1) / 2) / ((e1 - e0) / 2)) ** 4); d = np.clip((n * (.55 + .45 * b) - th) / soft, 0, 1) * b; d = d * d * (3 - 2 * d)
        up = np.roll(gaussian_filter(d, (7, 12)), 16, 0); s = np.clip((d - up) * 1.5 + .45, 0, 1)[..., None]; col = np.array(shd) * (1 - s) + np.array(lit) * s; a = (d * op)[..., None]; return col, a
    H3 = lambda x: [int(x[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    for L in [(18, 40, 2.2, 13, .47, .24, H3("#a9bce6"), H3("#5272b2"), .42), (7, 19, 2.6, 26, .455, .15, H3("#dcdff2"), H3("#7787be"), .85), (2, 9.5, 3.4, 46, .46, .11, H3("#f0c9c0"), H3("#8a86b8"), .88)]:
        col, a = layer(*L); sky = sky * (1 - a) + col * a
    s = r.random((H, W)); m = (s > .99994) & (el > 14); st = gaussian_filter(m.astype(np.float32) * r.random((H, W)), 1.1) * 9; sky += (st * np.clip((el - 14) / 14, 0, 1))[..., None] * .8
    Image.fromarray((np.clip(sky + (r.random((H, W, 1)) - .5) * .008, 0, 1) * 255).astype("uint8")).save(out, quality=95)
if __name__ == "__main__": main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 5)
