"""Rich late-afternoon sky, painted like make_dusk.py: deep blue above, warm cream at the horizon, long streaks high up, banks of cloud with sunlit tops and lavender undersides.
python3 make_day.py OUT.jpg [seed]   covers 90 degrees across, 0..66 degrees up; bottom row = horizon"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from make_dusk import fbm
H3 = lambda x: np.array([int(x[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
def main(out, seed=11):
    r = np.random.default_rng(seed); W, H = 3072, 2252; el = np.linspace(66, 0, H)[:, None]
    K = [(0, "#f8dcb4"), (3, "#f4dcc2"), (8, "#cfdbe2"), (15, "#9cc6e6"), (26, "#629fd8"), (42, "#3a78bf"), (66, "#23569c")]; c = np.stack([H3(k[1]) for k in K])
    sky = np.stack([np.interp(el[:, 0], [k[0] for k in K], c[:, i]) for i in range(3)], -1)[:, None].repeat(W, 1).astype(np.float32); warp = (fbm(r, H, W, 3, 5) - .5) * 90; ix = np.arange(W)[None]; bill = 1 - np.abs(2 * fbm(r, H, W, 9, 13, 5, .5) - 1) * 3
    def layer(e0, e1, sx, sy, th, soft, lit, shd, op, up=16, blur=(7, 12), g=.52, slope=1.5, puff=0.0):
        nonlocal sky; yy = np.clip(np.arange(H)[:, None] + warp, 0, H - 1).astype(int); n = fbm(r, H, W, sx, sy, 8, g)[yy, ix]; b = np.exp(-((el - (e0 + e1) / 2) / ((e1 - e0) / 2)) ** 4); d = np.clip((n * (.55 + .45 * b) - th) / soft, 0, 1) * b; d = d * d * (3 - 2 * d)
        # billows: the thicker the cloud the higher it stands; the low sun on the left lights every bulge, the thick underside stays in lavender shade
        hgt = np.clip((n * (.55 + .45 * b) - th) / (soft * 2.6), 0, 1) ** .6 + bill * puff; hgt = gaussian_filter(hgt, 3.6); gy, gx = np.gradient(hgt); lam = (gx * .55 + gy * .9) * 74; rim = np.clip((d - np.roll(gaussian_filter(d, blur), up, 0)) * slope, -.5, 1); s = np.clip(.46 + lam * (puff > 0) + rim * .75, 0, 1)[..., None]; col = H3(shd) * (1 - s) + H3(lit) * s; a = (d * op)[..., None]; sky = sky * (1 - a) + col * a
    layer(28, 60, 2.2, 12, .47, .26, "#eef4fb", "#a9c6e8", .5)                                        # high streaks
    layer(13, 34, 5, 11, .5, .10, "#fffaf0", "#aeb9e0", .95, 34, (20, 26), .56, 1.2, .30)                  # the great banks
    layer(5, 15, 6, 24, .47, .10, "#fff0da", "#c2b8d6", .92, 20, (12, 20), .55, 1.3, .16)                  # farther banks
    layer(.8, 6, 5, 60, .46, .11, "#ffe6c4", "#c9aebc", .8)                                           # last thin ones over the sea
    Image.fromarray((np.clip(sky + (r.random((H, W, 1)) - .5) * .008, 0, 1) * 255).astype("uint8")).save(out, quality=95)
if __name__ == "__main__": main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 11)
