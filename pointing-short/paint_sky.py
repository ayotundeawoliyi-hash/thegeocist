# Paint a Poly Haven pure-sky panorama toward the Rick's Clips sky: rich azure, soft white clouds with blue-grey
# bellies, fine photo grain removed (a median "brush" pass), a pale warm band at the horizon.
# usage: python3 -I paint_sky.py in.jpg out.jpg width rows_frac
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS = None
src, out, W, keep = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
im = Image.open(src).convert("RGB")
im = im.resize((W, W // 2), Image.LANCZOS)
H = int(W // 2 * keep); im = im.crop((0, 0, W, H))
a = np.asarray(im).astype(np.float32) / 255.0
# the "brush": a median pass kills photo grain and leaves soft painted shapes
k = max(3, int(W / 1400) | 1)
a = np.stack([nd.median_filter(a[..., c], size=k) for c in range(3)], -1)
mx, mn = a.max(-1), a.min(-1); lum = a @ np.array([0.3, 0.55, 0.15], np.float32)
sat = (mx - mn) / np.maximum(mx, 1e-3)
# clear-sky saturation per row (the 85th percentile) vs a white cloud (0): how cloudy each pixel is
rows = np.percentile(sat, 85, axis=1)[:, None]
cloud = np.clip(1 - sat / np.maximum(rows, 0.05), 0, 1)
cloud = nd.gaussian_filter(cloud, W / 2400)
cloud = np.clip((cloud - 0.18) / 0.62, 0, 1); cloud = cloud * cloud * (3 - 2 * cloud)
# a sideways brush: part of each cloud is smeared along the horizon into soft streaks (Rick's wispy painted clouds)
BR = float(__import__("os").environ.get("BRUSH", "0.45"))
smear = nd.gaussian_filter(cloud, (W / 3000, W / 260))
cloud = np.clip(cloud * (1 - BR) + np.maximum(cloud, smear * 1.25) * BR, 0, 1)
cloud *= float(__import__("os").environ.get("CMAX", "0.94"))
# elevation of each row: 90 at the top, 0 at the horizon (row H_full/2)
el = 90 - np.arange(H)[:, None] / (W / 2) * 180
e = np.clip(el / 90, -0.2, 1)
def ramp(stops, x):
    xs = [s[0] for s in stops]; cs = np.array([s[1] for s in stops], np.float32) / 255
    return np.stack([np.interp(x, xs, cs[:, c]) for c in range(3)], -1)
# sky: deep azure up high, Rick's mid blue, pale and a touch warm at the horizon
sky = ramp([(-0.2, (196, 214, 232)), (0.0, (176, 208, 240)), (0.06, (128, 180, 236)), (0.2, (78, 146, 228)), (0.45, (50, 116, 214)), (1.0, (36, 90, 196))], e[:, 0])[:, None, :]
sky = np.broadcast_to(sky, a.shape).copy()
# keep some of the photo's own variation in the blue (it is what reads "real")
dev = lum - nd.gaussian_filter(lum, W / 300)
sky *= (1 + 0.6 * dev)[..., None]
# clouds: white where lit, blue-grey in the bellies; shading follows the photo's own light
lit = np.clip((lum - np.percentile(lum, 40)) / (np.percentile(lum, 99.7) - np.percentile(lum, 40)), 0, 1)
lit = nd.gaussian_filter(lit, (W / 3000, W / 700)) ** 0.8
shade = ramp([(0, (150, 170, 205)), (0.45, (206, 218, 238)), (0.8, (246, 248, 252)), (1, (255, 255, 255))], lit)
outp = sky * (1 - cloud[..., None]) + shade * cloud[..., None]
# soft edges, painted
outp = np.stack([nd.gaussian_filter(outp[..., c], W / 5000) for c in range(3)], -1)
Image.fromarray((np.clip(outp, 0, 1) * 255).astype(np.uint8)).save(out, quality=92)
print("ok", outp.shape)
