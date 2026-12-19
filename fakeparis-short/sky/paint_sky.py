"""Painted Ricks-Clips skies (equirect 4096x2048) for the Fake Paris short.

The look of the reference (fakeparis-short/ref/ricks_tree_*.jpg): a deep blue zenith, a pale hazy horizon, and huge
swirled cumulus masses on a cloud deck: white sunlit tops, flat blue-grey bellies, soft painted bands between them.
Night is not navy: an overcast slate-grey sky with moonlit cloud edges.

The clouds live on a flat plane above the camera, so they shrink and flatten toward the horizon like real ones.
Density = domain-warped fBm; shading = density difference toward the light + thickness, posterised softly into
3 painted tones. Usage: python3 paint_sky.py <out_dir> [day golden dusk night]
"""
import sys, numpy as np
from PIL import Image, ImageFilter

W, H = 2048, 1024          # painted at half size, upscaled (the clouds are soft)

def hexc(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)

rs = np.random.RandomState(7)
PERM = rs.permutation(256); PERM = np.concatenate([PERM, PERM])
GRAD = rs.randn(256, 2).astype(np.float32); GRAD /= np.linalg.norm(GRAD, axis=1, keepdims=True)

def perlin(x, y):
    xi = np.floor(x).astype(np.int64); yi = np.floor(y).astype(np.int64); xf = x - xi; yf = y - yi
    xi &= 255; yi &= 255
    def g(ix, iy, dx, dy):
        gg = GRAD[PERM[PERM[ix] + iy] & 255]; return gg[..., 0] * dx + gg[..., 1] * dy
    u = xf * xf * xf * (xf * (xf * 6 - 15) + 10); v = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
    n00 = g(xi, yi, xf, yf); n10 = g((xi + 1) & 255, yi, xf - 1, yf); n01 = g(xi, (yi + 1) & 255, xf, yf - 1); n11 = g((xi + 1) & 255, (yi + 1) & 255, xf - 1, yf - 1)
    return (n00 * (1 - u) + n10 * u) * (1 - v) + (n01 * (1 - u) + n11 * u) * v

def fbm(x, y, oct=5, lac=2.03, gain=0.5):
    s = np.zeros_like(x); a = 1.0; f = 1.0; tot = 0
    for o in range(oct):
        s += a * perlin(x * f + o * 17.3, y * f - o * 9.1); tot += a; a *= gain; f *= lac
    return s / tot

# ---- view directions ----
az = (np.arange(W) + 0.5) / W * 2 * np.pi
el = (0.5 - (np.arange(H) + 0.5) / H) * np.pi
AZ, EL = np.meshgrid(az, el)
up = EL > 0.004
# cloud plane at height 1: horizontal distance = 1/tan(el)
dist = np.where(up, 1 / np.tan(np.maximum(EL, 0.004)), 0)
dist = np.minimum(dist, 14.0)
PX = np.cos(AZ) * dist; PY = np.sin(AZ) * dist

def density(px, py, scale, cover, seed):
    x = px * scale + seed; y = py * scale - seed * 0.7
    wx = fbm(x * 0.5 + 3.1, y * 0.5 + 1.7, 3); wy = fbm(x * 0.5 - 5.2, y * 0.5 + 8.3, 3)
    x2 = x + 1.6 * wx; y2 = y + 1.6 * wy                                     # domain warp: swirls
    n = fbm(x2, y2, 5) * 1.25 + 0.35 * fbm(x * 0.25 + 40, y * 0.25 - 20, 2)   # big masses + detail
    return n + cover

def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

def paint(kind, out):
    P = dict(
        day=dict(top="#1d4cc9", mid="#4a86e6", hor="#d4e6f7", lit="#ffffff", mid_c="#e3e9f4", shd="#8d9cc2", cover=0.06, scale=0.55, seed=11.0, sun=(0.6, 0.8), haze=0.55),
        golden=dict(top="#3c5cc2", mid="#9aa0de", hor="#ffd7ae", lit="#fff3e2", mid_c="#f4cdb6", shd="#9c8cba", cover=0.06, scale=0.55, seed=11.0, sun=(-0.8, 0.3), haze=0.6),
        dusk=dict(top="#2b3b8e", mid="#7a68b6", hor="#f3a888", lit="#ffdcc6", mid_c="#d8a6b4", shd="#6a5c98", cover=0.06, scale=0.55, seed=11.0, sun=(-0.8, 0.3), haze=0.6),
        night=dict(top="#1c2436", mid="#2f3a52", hor="#5b667e", lit="#97a2b8", mid_c="#5a6580", shd="#2e374c", cover=0.08, scale=0.55, seed=11.0, sun=(0.3, 0.95), haze=0.5),
    )[kind]
    sx, sy = P["sun"]; sn = np.hypot(sx, sy); sx /= sn; sy /= sn
    d = density(PX, PY, P["scale"], P["cover"], P["seed"])
    off = 0.35 / P["scale"]
    d2 = density(PX + sx * off, PY + sy * off, P["scale"], P["cover"], P["seed"])
    alpha = smooth(0.0, 0.14, d) * up * smooth(0.015, 0.1, EL)
    # light: thinner toward the light = lit edge; deep inside = shaded belly
    light = np.clip(0.55 + 2.6 * (d - d2) - 0.9 * np.clip(d - 0.15, 0, 1), 0, 1)
    # posterise softly into 3 painted tones
    t1 = smooth(0.27, 0.46, light); t2 = smooth(0.57, 0.75, light)
    lit, mc, sh = hexc(P["lit"]), hexc(P["mid_c"]), hexc(P["shd"])
    c = sh[None, None] * (1 - t1[..., None]) + mc[None, None] * t1[..., None]
    c = c * (1 - t2[..., None]) + lit[None, None] * t2[..., None]
    # sky gradient
    y = np.clip(EL / (np.pi / 2), -1, 1)[..., None]
    top, mid, hor = hexc(P["top"]), hexc(P["mid"]), hexc(P["hor"])
    k1 = np.clip(y / 0.18, 0, 1); k2 = np.clip((y - 0.18) / 0.6, 0, 1)
    sky = hor * (1 - k1) + mid * k1; sky = sky * (1 - k2) + top * k2
    sky = np.where(y < 0, hor, sky)
    out_im = sky * (1 - alpha[..., None]) + c * alpha[..., None]
    # horizon haze: clouds melt into the pale band
    hz = np.exp(-np.maximum(EL, 0) / 0.09)[..., None] * P["haze"]
    out_im = out_im * (1 - hz) + hor * hz
    out_im = np.where(y < 0, hor, out_im)
    im = Image.fromarray((np.clip(out_im, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    im = im.resize((4096, 2048), Image.LANCZOS)
    im.save(f"{out}/sky_{kind}.jpg", quality=93); print("sky", kind)

if __name__ == "__main__":
    out = sys.argv[1]
    for k in (sys.argv[2:] or ["day", "golden", "dusk", "night"]):
        paint(k, out)
