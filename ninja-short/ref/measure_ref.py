"""Measure Rick's Clips reference frames by shot type (and our own frames for comparison).

Definitions follow the ricks-clips-check gauge: Rec.709 luma on the coded R'G'B' values (0-255),
HSV saturation, Hasler-Susstrunk colourfulness, and the caption band left out (found per video
from white-text-with-dark-outline rows).  Extra shadow measures: the mean of the darkest 10 % of
pixels, its colour, and the share of near-black pixels.

usage: python3 measure_ref.py FRAMES_ROOT PICKS_JSON OUT_JSON
  PICKS_JSON: {"category": {"video": [frame numbers]}}, frames at FRAMES_ROOT/video/tNNN.jpg
"""
import json, sys, colorsys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

def luma(f): return 0.2126 * f[..., 0] + 0.7152 * f[..., 1] + 0.0722 * f[..., 2]

def caption_rows(paths):
    prof = None
    for p in paths:
        fr = np.asarray(Image.open(p).convert("RGB")).astype(np.int16)
        mn, mx = fr.min(2), fr.max(2)
        m = ((mn >= 215) & ((mx - mn) <= 30)) & ndi.binary_dilation(luma(fr) <= 70, iterations=3)
        pr = m[:, fr.shape[1] // 6: -fr.shape[1] // 6].mean(1)
        prof = pr if prof is None else prof + pr
    H = len(prof); sm = ndi.uniform_filter1d(prof, 9); pk = int(np.argmax(sm)); thr = 0.3 * sm[pk]
    y0 = y1 = pk
    while y0 > 0 and sm[y0 - 1] >= thr: y0 -= 1
    while y1 < H - 1 and sm[y1 + 1] >= thr: y1 += 1
    pad = int(round(0.02 * H)); return max(0, y0 - pad), min(H, y1 + 1 + pad)

def hexc(c): return "#%02x%02x%02x" % tuple(int(round(v)) for v in np.clip(c, 0, 255))

def measure(p, band):
    f = np.asarray(Image.open(p).convert("RGB")).astype(np.float32)
    keep = np.ones(f.shape[0], bool); keep[band[0]:band[1]] = False
    f = f[keep]; px = f.reshape(-1, 3); y = luma(px)
    mx, mn = px.max(1), px.min(1); s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    rg = px[:, 0] - px[:, 1]; yb = 0.5 * (px[:, 0] + px[:, 1]) - px[:, 2]
    o = dict(luma_mean=y.mean(), luma_p50=np.percentile(y, 50), luma_p95=np.percentile(y, 95), luma_p05=np.percentile(y, 5),
             sat_mean=s.mean(), colourfulness=np.hypot(rg.std(), yb.std()) + 0.3 * np.hypot(rg.mean(), yb.mean()),
             contrast_p95_p05=np.percentile(y, 95) - np.percentile(y, 5), near_black_pct=100 * (y <= 16).mean(), clipped_white_pct=100 * (y >= 250).mean())
    order = np.argsort(y); n = len(y)
    dark = px[order[: n // 10]]; mid = px[order[int(n * 0.45): int(n * 0.55)]]; hi = px[order[-n // 10:]]; ink = px[order[: n // 100]]
    o["shadow_luma"] = luma(dark).mean(); o["shadow_rgb"] = dark.mean(0).tolist(); o["mid_rgb"] = mid.mean(0).tolist(); o["hi_rgb"] = hi.mean(0).tolist(); o["ink_rgb"] = ink.mean(0).tolist()
    return o

def summarise(rows):
    out = {}
    for k in rows[0]:
        if k.endswith("_rgb"):
            c = np.median(np.array([r[k] for r in rows]), 0); h, l, s = colorsys.rgb_to_hls(*(c / 255))
            out[k] = dict(hex=hexc(c), hue_deg=round(h * 360), sat=round(s, 2))
        else:
            v = np.array([r[k] for r in rows]); out[k] = dict(median=round(float(np.median(v)), 3), p10=round(float(np.percentile(v, 10)), 3), p90=round(float(np.percentile(v, 90)), 3))
    out["n_frames"] = len(rows); return out

if __name__ == "__main__":
    root, picks, outp = sys.argv[1:4]
    P = json.load(open(picks)); bands = {}; res = {}
    import glob, os
    for cat, vids in P.items():
        rows = []
        for v, nums in vids.items():
            if v not in bands: bands[v] = caption_rows(sorted(glob.glob(f"{root}/{v}/*.jpg")))
            for n in nums:
                p = f"{root}/{v}/t{n:03d}.jpg" if isinstance(n, int) else f"{root}/{v}/{n}"
                if os.path.exists(p): rows.append(measure(p, bands[v]))
        res[cat] = summarise(rows)
    res["_caption_bands"] = {k: list(map(int, b)) for k, b in bands.items()}
    json.dump(res, open(outp, "w"), indent=1); print(json.dumps({c: {k: (v["median"] if "median" in v else v.get("hex")) for k, v in d.items() if isinstance(v, dict)} for c, d in res.items() if not c.startswith("_")}, indent=0))
