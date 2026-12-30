# A realistic billowing fireball for the Queen's blast (frames from 66.4 s): turbulent fractal noise shaped into an
# expanding ball that rolls upward, coloured by temperature (white-hot core, yellow, orange, deep red, dark smoke rim),
# with billow shading from the noise slope. Composited over the rendered frame.
import numpy as np
from PIL import Image, ImageFilter

W, H = 1080, 1920
_rng = np.random.default_rng(31)
PAD = 900   # the noise sheet is taller than the frame so it can roll upward


def _octave(cell):
    gw, gh = W // cell + 3, (H + PAD) // cell + 3
    g = Image.fromarray((_rng.random((gh, gw)) * 255).astype(np.uint8))
    return np.asarray(g.resize((gw * cell, gh * cell), Image.BICUBIC)).astype(np.float32)[: H + PAD, :W] / 255.0 * 2 - 1


OCT = [(_octave(c), a, sp) for c, a, sp in [(260, 1.0, 9), (130, 0.5, 14), (64, 0.27, 20), (32, 0.14, 28), (16, 0.07, 36)]]
RAMP_X = [0.0, 0.12, 0.3, 0.5, 0.7, 0.86, 1.0]
RAMP_C = np.array([(40, 30, 28), (95, 45, 30), (170, 55, 18), (240, 110, 25), (255, 185, 60), (255, 232, 150), (255, 252, 238)], np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)


def fireball(im, d, cx=540, cy=930):
    """d = frames since the blast"""
    t = d / 30
    n = np.zeros((H, W), np.float32)
    for o, a, sp in OCT:   # turbulence, each octave rolling upward at its own speed
        off = int(PAD - min(PAD - 1, d * sp))
        n += a * np.abs(o[off:off + H])
    n /= 1.98
    R = 1650 * (1 - np.exp(-d / 6.0)) + 60
    rx, ry = (xx - cx) / R, (yy - cy) / (R * 1.05)
    ry = np.where(ry > 0, ry * 2.6, ry)                      # flat on the water, billowing up and out
    r = np.sqrt(rx * rx + ry * ry)
    v = 1.0 - r + 0.55 * (n - 0.35)                          # ragged billowing edge
    alpha = np.clip(v / 0.12, 0, 1)
    cool = min(1.0, t / 1.1)                                 # burns white-hot, then cools toward orange and smoke
    temp = np.clip((0.22 + 0.7 * np.clip(v, 0, 0.6) + 1.7 * (n - 0.33)) * (1.0 - 0.38 * cool), 0, 1)   # rolling billows of yellow and orange, white only where the fire is thickest
    col = np.stack([np.interp(temp, RAMP_X, RAMP_C[:, c]) for c in range(3)], -1)
    gy, gx = np.gradient(n)                                  # billows lit from above
    shade = np.clip(1.0 - 14.0 * gy + 4.0 * gx, 0.6, 1.3)[..., None]
    shade = 1 + (shade - 1) * (1 - 0.8 * np.clip((temp[..., None] - 0.7) / 0.3, 0, 1))   # hot cores glow flat, no relief
    col = np.clip(col * shade, 0, 255)
    glow = np.clip(1.0 - r * 0.55, 0, 1)[..., None] * (1 - 0.6 * cool) * 90   # heat glow lifting the whole frame
    a = np.asarray(im).astype(np.float32) + glow
    col = np.asarray(Image.fromarray(col.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32)   # soft like real flame
    out = a * (1 - alpha[..., None]) + col * alpha[..., None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
