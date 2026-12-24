"""Paints the skies of the stolen-road short: deep blue with big soft cream clouds (day), moonlit navy (night).
python3 make_sky.py OUTDIR -> sky_day.jpg, sky_night.jpg (360 x 90 degree panoramas, horizon at the bottom edge), sky_day_tall.jpg (a 1080x1920 look)"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, zoom
W, H = 4096, 1024
def noise(w, h, c, seed, wrap=True):
    r = np.random.default_rng(seed); n = np.zeros((h, w)); a = 1
    for k in range(5):
        gw, gh = max(2, int(c * 2**k)), max(2, int(c * 2**k * h / w)) + 1; g = r.random((gh, gw)); g = np.concatenate([g, g[:, :1]], 1) if wrap else g
        z = zoom(g, (h / g.shape[0], w / g.shape[1]), order=3)[:h, :w]; n += a * np.pad(z, ((0, h - z.shape[0]), (0, w - z.shape[1])), "edge"); a *= .5
    return (n - n.min()) / (n.max() - n.min())
hexc = lambda s: np.array([int(s[i:i+2], 16) for i in (1, 3, 5)]) / 255
def ramp(y, K):
    out = np.zeros(y.shape + (3,)); 
    for i in range(3): out[..., i] = np.interp(y, [k[0] for k in K], [hexc(k[1])[i] for k in K])
    return out
def paint(w, h, clouds, night, seed, wrap=True, K=None, cc=None):
    y = np.linspace(1, 0, h)[:, None] * np.ones((1, w))          # 0 = horizon
    sky = ramp(y, K) if K else ramp(y, [(0, "#3A4276"), (.18, "#2B3670"), (.5, "#18235A"), (1, "#0C1440")] if night else [(0, "#FFC890"), (.07, "#FBB08E"), (.16, "#DD9AA8"), (.28, "#A488C0"), (.42, "#6C74BE"), (.62, "#4458A6"), (1, "#28408C")])
    sky += (noise(w, h, 7, seed, wrap)[..., None] - .5) * (.03 if night else .05)
    if night:
        r = np.random.default_rng(5)
        for _ in range(420): a, b = r.integers(0, w), r.integers(0, int(h * .86)); s = r.random() ** 3; sky[b:b+1+(s > .6), a:a+1+(s > .6)] += .25 + s * .7
    lit, mid, shd = map(hexc, cc or ("#8C9AD0", "#5C69A8", "#343F7C") if night or cc else ("#FFE6C0", "#F6B69C", "#9A82B8"))
    N, N2 = noise(w, h, 40, seed + 3, wrap), noise(w, h, 16, seed + 9, wrap); YY, XX = np.mgrid[0:h, 0:w]
    for cx, cy, s, sd in sorted(clouds, key=lambda c: c[2]):      # small far ones first
        r = np.random.default_rng(sd); n = r.integers(8, 12); x0, x1, y0, y1 = int(cx - s * 1.8), int(cx + s * 1.8), max(0, int(cy - s * 1.35)), min(h, int(cy + s * .5)); X = np.arange(x0, x1); xi = X % w if wrap else np.clip(X, 0, w - 1)
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(float); hgt = np.zeros(yy.shape); wob = (N[y0:y1][:, xi] - .5) * s * .05 + (N2[y0:y1][:, xi] - .5) * s * .10
        puffs = [(cx + (u - .5) * s * 2.0, cy - np.sin(np.pi * u) * s * (.12 + .3 * r.random()), s * (.16 + .3 * np.sin(np.pi * u) * (.65 + .5 * r.random()))) for u in np.linspace(.06, .94, n)] + [(cx + r.normal() * s * .3, cy - s * (.3 + .3 * r.random()), s * (.2 + .13 * r.random())) for _ in range(4)]
        for px, py, pr in puffs: d = np.hypot(xx - px, (yy - py) * 1.06) + wob; hgt = np.maximum(hgt, np.sqrt(np.clip(pr**2 - d**2, 0, None)))
        flat = np.clip((cy + s * .13 + wob * .6 - yy) / (s * .10), 0, 1); hgt *= flat ** .5; hg = G(hgt, s * .018); al = G((hgt > s * .012).astype(float), s * .010 + .7)[..., None]
        gy, gx = np.gradient(G(hgt, s * .035)); nz = 1 / np.sqrt(gx**2 + gy**2 + 1); L = np.clip((gx * .55 + gy * .72 + .55) * nz * 1.25, 0, 1); v = np.clip((cy + s * .1 - yy) / (s * .62), 0, 1); q = np.clip(L * .62 + v * .5 + (N[y0:y1][:, xi] - .5) * .10, 0, 1)[..., None]
        col = np.where(q < .5, shd + (mid - shd) * q * 2, mid + (lit - mid) * (q * 2 - 1)); far = np.clip(1 - s / (h * .2), 0, .34); col = col * (1 - far) + sky[y0:y1][:, xi] * far
        sky[y0:y1, xi] = sky[y0:y1][:, xi] * (1 - al) + col * al
    return Image.fromarray((np.clip(sky + (np.random.default_rng(1).random((h, w, 1)) - .5) * .008, 0, 1) * 255).astype("uint8"))
if __name__ == "__main__":
    o = sys.argv[1]
    if len(sys.argv) > 2:   # a bright winter afternoon over the sea (Santa Claus Ship): python3 make_sky.py OUT harbor
        W, H = 8192, 2048; r = np.random.default_rng(5); C = [((k + .2 + r.random() * .5) * W / 24, H * [.52, .76, .34, .66, .84, .45, .72][k % 7], [250, 130, 290, 190, 90, 220, 150][k % 7] * (.85 + .3 * r.random()), 70 + k) for k in range(24)]
        paint(W, H, C, False, 3, K=[(0, "#FDEAD0"), (.06, "#F3E6E2"), (.15, "#CFE0F2"), (.3, "#9CCBF2"), (.55, "#5FA2E4"), (1, "#2C6CC6")], cc=("#FFF7E8", "#F5E3DA", "#A3B3DA")).save(f"{o}/sky_harbor.jpg", quality=95); sys.exit()
    r = np.random.default_rng(12); C = []
    for k in range(11): s = [300, 170, 235, 130][k % 4] * (.9 + .25 * r.random()); C.append(((k + .3 + r.random() * .3) * W / 11, H * [.52, .74, .40, .80][k % 4], s, 40 + k))   # big round ones, low enough to show over the roofs
    paint(W, H, C, False, 3).save(f"{o}/sky_day.jpg", quality=95); paint(W, H, [(x, y, s * .8, d) for x, y, s, d in C if d % 2], True, 3).save(f"{o}/sky_night.jpg", quality=95)
    paint(1080, 1920, [(760, 560, 330, 7), (210, 950, 210, 21), (900, 1240, 170, 33), (330, 1420, 110, 14), (780, 1560, 80, 9), (150, 250, 190, 27)], False, 8, False).save(f"{o}/sky_day_tall.jpg", quality=95)
