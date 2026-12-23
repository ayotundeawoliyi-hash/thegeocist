"""Real cumulus for the harbour sky: every cloud is a 3D block of vapour. Billows on billows, light that dies on its way through, silver edges, ragged wisps, flat grey-blue bases.
python3 make_clouds.py OUT.jpg [seed]   (8192 x 2048 panorama, 360 x 66 degrees, horizon at the bottom)"""
import sys, numpy as np
from multiprocessing import Pool
from scipy.ndimage import gaussian_filter as G, map_coordinates as mapc, zoom
from PIL import Image
from make_sky import ramp, noise, hexc
W, H = 8192, 2048
def fbm3(shape, base, seed, octs=5, ridged=True):
    r = np.random.default_rng(seed); n = np.zeros(shape, np.float32); a, s = 1.0, 0
    for k in range(octs):
        c = base * 2 ** k; m = max(shape); g = r.random([int(np.ceil(c * d / m)) + 3 for d in shape]).astype(np.float32); co = [np.linspace(1, 1 + c * d / m, d, dtype=np.float32) for d in shape]
        g2 = g
        for ax in range(3):   # linear along each axis with a smooth step
            i = np.floor(co[ax]).astype(int); f = co[ax] - i; f = f * f * (3 - 2 * f); sh = [1, 1, 1]; sh[ax] = -1; f = f.reshape(sh); g2 = np.take(g2, i, ax) * (1 - f) + np.take(g2, i + 1, ax) * f
        n += a * (1 - np.abs(g2 * 2 - 1) if ridged else g2); s += a; a *= .52
    return n / s
def cloud(job):
    s, seed, az, wide, tall = job; r = np.random.default_rng(seed); q = min(1, max(.45, s / 260)); X, Y, Z = int(330 * q), int(190 * q), int(190 * q)
    yy, xx, zz = np.meshgrid(np.linspace(0, 1.15, Y, dtype=np.float32), np.linspace(-1, 1, X, dtype=np.float32), np.linspace(-.58, .58, Z, dtype=np.float32), indexing="ij"); f = np.full(xx.shape, -9., np.float32)
    # a few towers of different height, each a stack of billows, leaning with the wind
    T = [(r.uniform(-.62, .62) * wide, r.uniform(-.2, .2), r.uniform(.3, 1.) * tall) for _ in range(int(3 + r.integers(0, 3)))]; T[0] = (r.uniform(-.25, .25), 0, tall)
    B = [(u + r.normal() * .03, .11 + .03 * r.random(), r.normal() * .1, .10 + .09 * r.random() * (1 - abs(u))) for u in np.linspace(-.82, .82, 13) * wide]
    for x, z, h in T:
        n = int(4 + 7 * h)
        for i in range(n): u = i / max(1, n - 1); k = (1 - .62 * u); B += [(x + .10 * u + r.normal() * .11 * k, .13 + .60 * h * u, z + r.normal() * .09 * k, (.21 + .06 * r.random()) * k * (.6 + .4 * h)) for _ in range(2)]
    for x, y, z, R in B: f = np.maximum(f, 1 - np.sqrt((xx - x) ** 2 + ((yy - y) * 1.05) ** 2 + (zz - z) ** 2) / R)
    big = fbm3(xx.shape, 7, seed + 1, 3); fine = fbm3(xx.shape, 17, seed + 2, 4); d = f + (big - .5) * 1.05 + (fine - .5) * .62
    d -= .5 * np.clip((.085 + .035 * (big - .5) - yy) / .05, 0, 1) * 2                                # the flat base, a little uneven
    d -= 2.5 * np.clip((np.abs(xx) - .9) / .1, 0, 1) + 2.5 * np.clip((np.abs(zz) - .5) / .08, 0, 1)
    soft = .05 + .20 * np.clip(1 - (yy - .05) / .5, 0, 1); rho = np.clip(d / soft, 0, 1) * (.35 + .65 * np.clip(d * 2.2, 0, 1)); del d, f, big, fine
    # light on its way down through the cloud, from the sun's side; a second, wider pass stands for light that has bounced inside
    dy = 1.15 / Y; sx, sz = np.sin(az) * .95 * X / 2 * dy, -np.cos(az) * .95 * Z / 1.16 * dy; OD = np.zeros_like(rho); od = np.zeros(rho.shape[1:], np.float32); ix, iz = np.mgrid[0:X, 0:Z].astype(np.float32); path = dy * 1.38
    for y in range(Y - 1, -1, -1): od = mapc(od, [ix + sx, iz + sz], order=1, mode="constant") + rho[y] * path; OD[y] = od
    sun = .80 * np.exp(-OD * 15) + .34 * np.exp(-OD * 3.2); amb = .40 + .60 * np.clip(yy / .75, 0, 1); del OD
    dz = 1.16 / Z; tr = np.exp(-np.cumsum(rho, 2) * dz * 34); tr0 = np.concatenate([np.ones(tr.shape[:2] + (1,), np.float32), tr[..., :-1]], 2); w = tr0 - tr; a = w.sum(2); S = (w * sun).sum(2) / np.maximum(a, 1e-4); A = (w * amb).sum(2) / np.maximum(a, 1e-4)
    return S[::-1], A[::-1], a[::-1]
def main(out, seed=7):
    y = np.linspace(1, 0, H)[:, None] * np.ones((1, W)); sky = ramp(y, [(0, "#FBE8D2"), (.05, "#F1E4E0"), (.13, "#CBDDEF"), (.28, "#94C4EE"), (.55, "#5A9BDD"), (1, "#2C69C0")]); r = np.random.default_rng(seed)
    sky += (noise(W, H, 5, 3)[..., None] - .5) * .025
    # high thin ice cloud, combed by the wind
    n = noise(W, H, 9, 21); m = noise(W, H, 4, 22); s2 = zoom(np.random.default_rng(8).random((70, 25)), (H / 70, W / 24), order=3)[:H, :W]; YY, XX = np.mgrid[0:H, 0:W]; st = mapc(s2, [np.clip(YY + (n - .5) * 420 + 90 * np.sin(XX / W * 6.283 * 3), 0, H - 1), XX], order=1); ci = np.clip((m - .52) * 3, 0, 1) * np.clip((st * .6 + n * .6 - .52) * 2, 0, 1) * np.clip((y - .3) / .2, 0, 1) * .17; sky = sky * (1 - ci[..., None]) + np.array([1, .985, .96]) * ci[..., None]
    jobs, at = [], []; sunU = .89   # where the sun stands in the picture
    for k in range(30):
        far = k % 5 in (1, 2, 4); e = r.uniform(.15, .27) if far else r.uniform(.38, .66); s = (r.uniform(70, 130) if far else r.uniform(210, 330)); u = (k + r.uniform(.05, .95)) / 30
        if not far and r.random() < .22: continue
        jobs.append((s, 900 + k, (sunU - u) * 6.283, r.uniform(.75, 1.05), r.uniform(.45, 1.0))); at.append((u, e, s))
    with Pool(4) as p: R = p.map(cloud, jobs, chunksize=1)
    lit, warm, shd, low = map(hexc, ("#FFFDF6", "#FBE9D6", "#8FA3C8", "#A9B4CC"))
    for (u, e, s), (S, A, a) in sorted(zip(at, R), key=lambda c: c[0][1]):
        w = int(s * 3.1); h = int(w * S.shape[0] / S.shape[1] * (.80 if s < 150 else 1)); S, A, a = [np.clip(zoom(v, (h / v.shape[0], w / v.shape[1]), order=1), 0, 1.2) for v in (S, A, a)]; S, A = S[..., None], A[..., None]; a = np.clip(a, 0, 1)[..., None]
        col = shd * (.62 + .38 * A) * 1.06 + (warm - shd) * np.clip(S * 1.45, 0, 1) + (lit - warm) * np.clip(S * 1.7 - .55, 0, 1); col = np.minimum(col, 1); y1 = int(H * (1 - e)) + h // 6; y0 = y1 - h; x0 = int(u * W - w / 2); xi = np.arange(x0, x0 + w) % W; c0 = max(0, -y0); col, a, y0 = col[c0:], a[c0:], y0 + c0
        bg = sky[y0:y1][:, xi]; haze = np.clip(.62 - e * 1.15, .04, .5); col = col * (1 - haze) + bg * haze; sky[y0:y1, xi] = bg * (1 - a) + col * a
    Image.fromarray((np.clip(sky + (np.random.default_rng(1).random((H, W, 1)) - .5) * .008, 0, 1) * 255).astype("uint8")).save(out, quality=95)
if __name__ == "__main__": main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 7)
