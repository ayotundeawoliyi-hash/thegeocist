"""Paints the ground textures for grove.py (run with a python that has PIL + numpy, isolated: python3 -I; not needed
at render time). The set's ground x -80..80, y -40..80 (metres) is baked into textures so the ground shader needs
only three lookups:
  ground_mask.png    2048 x 1536 RGBA: R = bare soil strips under the tree rows, G = the dirt lane and the driveways
                     (the grassy hump between the ruts left out), B = the wheel ruts, A = soft variation (about 1 m)
  ground_col.jpg     4096 x 3072 colour: the Poly Haven soil / grass / lane textures tinted and blended by the masks
  ground_detail.jpg  1024 x 1024 tile (2.5 m): the fine detail the colour bake is too coarse for (high-passed
                     brightness: R grass, G soil, B lane; 0.5 = no change)
Edges wander with smooth noise; nothing dotted or porous (trypophobia rule)."""
from PIL import ImageFilter
import os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from layout import ROWS_F, ROWS_N, TREES_Y, LANE_Y, HOUSE_F, HOUSE_N  # noqa: E402

X0, X1, Y0, Y1 = -80.0, 80.0, -40.0, 80.0
W, H = 2048, 1536
rng = np.random.default_rng(5)


def value_noise(x, y, cell, seed, period=None):
    """smooth value noise in [-1, 1] at points (x, y) with features about `cell` metres; periodic if period given"""
    r = np.random.default_rng(seed)
    n = int(np.ceil((period or 400.0) / cell)) + 2
    g = r.uniform(-1, 1, (n, n))
    u, v = x / cell, y / cell
    i0, j0 = np.floor(u).astype(int), np.floor(v).astype(int)
    fu, fv = u - i0, v - j0
    fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
    m = (n - 2) if period else n
    i0m, j0m, i1m, j1m = i0 % m, j0 % m, (i0 + 1) % m, (j0 + 1) % m
    a, b = g[j0m, i0m], g[j0m, i1m]
    c, d = g[j1m, i0m], g[j1m, i1m]
    return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv


def fbm(x, y, cell, seed, octaves=3, period=None):
    s, a, tot = 0.0, 1.0, 0.0
    for o in range(octaves):
        s = s + a * value_noise(x, y, cell / 2 ** o, seed + o, period)
        tot += a
        a *= 0.5
    return s / tot


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


xs = X0 + (np.arange(W) + 0.5) / W * (X1 - X0)
ys = Y0 + (np.arange(H) + 0.5) / H * (Y1 - Y0)
X, Y = np.meshgrid(xs, ys)
eN = 0.42 * fbm(X + 300, Y + 300, 6.0, 11) + 0.12 * fbm(X, Y, 0.9, 21)
ax = np.abs(X)
# soil strips under the rows
rows = np.array(sorted(abs(v) for v in ROWS_F + ROWS_N))
d_row = np.min(np.abs(ax[..., None] - rows[None, None, :]), axis=-1)
y_lo, y_hi = min(TREES_Y) - 2.3, max(TREES_Y) + 3.6
soil = (1 - sstep(1.2, 1.75, d_row + eN * 0.5))
soil *= sstep(y_lo - 0.5, y_lo + 0.4, Y + eN) * (1 - sstep(y_hi - 0.6, y_hi + 0.6, Y + eN))
soil *= sstep(rows.min() - 2.6, rows.min() - 1.8, ax + eN * 0.3) * (1 - sstep(rows.max() + 2.4, rows.max() + 3.4, ax + eN * 0.3))
# the lane, ruts, the grassy hump between them, driveways
la, lb = LANE_Y
yl = Y + eN * 0.5
lane = sstep(la - 0.2, la + 0.3, yl) * (1 - sstep(lb - 0.3, lb + 0.2, yl))
yr = Y - 0.09 * np.sin(X * 0.11)
mid = (la + lb) / 2
ruts = np.exp(-((yr - (mid - 0.8)) ** 2) / 0.028) + np.exp(-((yr - (mid + 0.8)) ** 2) / 0.028)
ruts *= sstep(la + 0.3, la + 0.8, Y) * (1 - sstep(lb - 0.8, lb - 0.3, Y))
hump = (1 - sstep(0.2, 0.5, np.abs(yr - mid))) * (0.55 + 0.45 * fbm(X, Y, 1.5, 31)) * (1 - np.clip(ruts, 0, 1))
lane = lane * (1 - 0.85 * np.clip(hump, 0, 1))
for hx, hy in (HOUSE_F[:2], HOUSE_N[:2]):
    y1 = hy + 5.2
    dw = (1 - sstep(1.2, 1.7, np.abs(X - hx) + eN * 0.4)) * sstep(y1 - 0.8, y1, Y) * (1 - sstep(la + 0.5, la + 1.0, Y))
    lane = np.maximum(lane, dw)
ruts = np.clip(ruts, 0, 1)
fine = np.clip(0.5 + 0.5 * fbm(X, Y, 1.6, 41, 3), 0, 1)
broad = np.clip(0.5 + 0.5 * fbm(X, Y, 16.0, 51, 3), 0, 1)
img = np.stack([soil, lane, ruts, fine], axis=-1)[::-1]  # image row 0 = top = y max
Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(os.path.join(HERE, "ground_mask.png"), optimize=True)


def lin(a):
    a = a / 255.0
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def srgb8(a):
    a = np.clip(a, 0, 1)
    return (np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055) * 255 + 0.5).astype(np.uint8)


def tiled(name, tile_px, w, h):
    """the texture shrunk to tile_px (area filtered) and tiled over w x h output pixels, linear RGB"""
    im = Image.open(os.path.join(HERE, name)).convert("RGB").resize((tile_px, tile_px), Image.LANCZOS)
    a = lin(np.asarray(im, np.float32))
    reps = (h // tile_px + 2, w // tile_px + 2, 1)
    return np.tile(a, reps)[:h, :w]


# colour bake at 160 / 4096 = 3.9 cm per pixel: grass tile 2.5 m (64 px), soil 5 m (128 px), lane 3.125 m (80 px)
CW, CH = 4096, 3072
up = lambda a: np.asarray(Image.fromarray((a * 65535).astype(np.uint16)).resize((CW, CH), Image.BILINEAR), np.float32) / 65535
m_soil, m_lane, m_rut, m_broad = up(soil[::-1]), up(lane[::-1]), up(ruts[::-1]), up(broad[::-1])
cS = tiled("dirt_aerial_03_diff.jpg", 128, CW, CH) * np.array([0.62, 0.52, 0.44])
cG = tiled("sparse_grass_diff.jpg", 64, CW, CH) * np.array([0.55, 1.3, 0.42])
cG = cG + (np.array([0.2, 0.18, 0.07]) - cG) * (m_broad * 0.45)[..., None]
cL = tiled("dirt_floor_diff.jpg", 80, CW, CH) * np.array([0.84, 0.74, 0.62])
cL = cL + (np.array([0.05, 0.035, 0.025]) - cL) * (m_rut * 0.42)[..., None]
col = cG + (cS - cG) * m_soil[..., None]
col = col + (cL - col) * m_lane[..., None]
Image.fromarray(srgb8(col), "RGB").save(os.path.join(HERE, "ground_col.jpg"), quality=90)

# detail tile: 2.5 m at 1024 px, high-passed brightness of each texture (period kept, so it tiles)
D = 1024
det = []
for name in ("sparse_grass_diff.jpg", "dirt_aerial_03_diff.jpg", "dirt_floor_diff.jpg"):
    im = Image.open(os.path.join(HERE, name)).convert("L").resize((D, D), Image.LANCZOS)
    a = np.asarray(im, np.float32)
    big = np.tile(a, (3, 3))
    blur = np.asarray(Image.fromarray(big.astype(np.uint8)).filter(ImageFilter.GaussianBlur(D * 0.039 / 2.5 * 1.2)), np.float32)[D:2 * D, D:2 * D]
    hp = (a - blur) / (blur + 12.0)
    det.append(np.clip(0.5 + hp * 0.5, 0, 1))
Image.fromarray((np.stack(det, -1) * 255 + 0.5).astype(np.uint8), "RGB").save(os.path.join(HERE, "ground_detail.jpg"), quality=92)
print("ok", soil.mean(), lane.mean())
