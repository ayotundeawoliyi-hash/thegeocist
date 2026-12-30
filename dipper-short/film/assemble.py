# The dipper short's assembly: dissolves between shots (the tail frames), a zoom-blur dive from the war-room map into the
# real enemy radar (shots 4 -> 5), Rick-style captions (one or two words at a time), voice + Sneaky Snitch bed (ducked
# under the voice) + cartoon SFX on the story actions (jet passes, missiles, paint splats, radar blips, the beam,
# the dive whoosh), -14 LUFS master, 1080p and 4K encodes.  usage: python3 assemble.py [frames_dir]
import json, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SP = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/"
V = sys.argv[1] if len(sys.argv) > 1 else SP + "dp/full/"
OUT = V + "final/"; os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
shots = json.load(open(SP + "dp/shots.json")); N = shots[-1]["f1"]
caps = [(c["s"], c["e"], c["t"]) for c in json.load(open(os.path.join(HERE, "../voice/captions.json")))["caps"]]
FONT = "/home/user/thegeocist/iceland-short/public/fonts/montserrat-latin-800-normal.woff2"
DIVE = next(s["f0"] for s in shots if s["i"] == 5)          # the first frame of the real radar shot
fonts = {}


def caption(im, t):
    c = next((c for c in caps if c[0] - 0.06 <= t < c[1] - 0.06), None)
    if not c: return im
    age = (t - c[0] + 0.06) * 30; sc = 0.88 + 0.12 * (age / 3) + 0.04 * np.sin(age / 3 * np.pi) if age < 3 else 1.0
    size = int(round(78 * sc)); f = fonts.setdefault(size, ImageFont.truetype(FONT, size))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    bb = d.textbbox((0, 0), c[2], font=f, stroke_width=8); x = (1080 - (bb[2] - bb[0])) / 2 - bb[0]; y = 1350 - (bb[3] - bb[1]) / 2 - bb[1]
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).text((x + 4, y + 6), c[2], font=f, fill=(0, 0, 0, 115), stroke_width=8, stroke_fill=(0, 0, 0, 115))
    lay = Image.alpha_composite(sh.filter(ImageFilter.GaussianBlur(4)), lay); d = ImageDraw.Draw(lay)
    d.text((x, y), c[2], font=f, fill=(255, 255, 255, 255), stroke_width=8, stroke_fill=(0, 0, 0, 255))
    return Image.alpha_composite(im.convert("RGBA"), lay).convert("RGB")


def zoom_blur(im, amt, cx=0.5, cy=0.5, n=7):
    """radial zoom blur toward (cx, cy): the average of the frame scaled up in small steps"""
    if amt <= 0.002: return im
    W, H = im.size; acc = np.asarray(im, np.float32).copy()
    for k in range(1, n):
        s = 1 + amt * k / (n - 1); w, h = W / s, H / s; x0, y0 = cx * W - w * cx, cy * H - h * cy
        acc += np.asarray(im.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + w, y0 + h)), np.float32)
    return Image.fromarray((acc / n).clip(0, 255).astype(np.uint8))


# ---- the grade (style gauge: the renders were too bright and flat, with lifted shadows and soft detail):
# a gentle S curve that sinks the shadows, a little less saturation to pay for the added contrast, a light unsharp mask
from scipy.interpolate import PchipInterpolator
def _lut(pts):
    xs, ys = zip(*pts); return list((np.clip(PchipInterpolator(xs, ys)(np.arange(256) / 255), 0, 1) * 255).round().astype(np.uint8)) * 3
DAY = _lut([(0, 0), (0.15, 0.06), (0.5, 0.43), (0.85, 0.85), (1, 1)])
NIGHT = _lut([(0, 0), (0.15, 0.10), (0.5, 0.47), (0.85, 0.86), (1, 1)])
def grade(im, night):
    a = np.asarray(im, np.float32); l = (a @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
    if night:   # moonlight: less colour, darker mids, a blue cast, so the ground never reads as daytime
        a = l + (a - l) * 0.62
        a = a * np.array([0.64, 0.72, 0.98], np.float32) + np.array([2, 5, 16], np.float32)
        a = 255 * (np.clip(a, 0, 255) / 255) ** 1.12
        l = (a @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
    im = Image.fromarray(np.clip(l + (a - l) * 0.84, 0, 255).astype(np.uint8)).point(NIGHT if night else DAY)
    return im.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))


def frame(n):
    s = next(s for s in shots if s["f0"] <= n < s["f1"]); im = Image.open(V + f"main/f{n:05d}.jpg").convert("RGB")
    d = n - s["f0"]
    if s["i"] > 0 and not s["hard"] and d < s["tail"]:
        tp = V + f"tail/f{n:05d}.jpg"
        if os.path.exists(tp): im = Image.blend(Image.open(tp).convert("RGB"), im, (d + 1) / (s["tail"] + 1))
    # the dive: the blur builds over the last 9 frames of the war room and dies away over the first 9 of the radar shot
    k = n - DIVE
    if -9 <= k < 9:
        amt = 0.22 * (1 - abs(k + 0.5) / 9.5) ** 1.4
        for _ in range(3): im = zoom_blur(im, amt / 3, 0.5, 0.48, 6)     # three light passes: smooth streaks, no rings
        if -2 <= k <= 1: im = Image.blend(im, Image.new("RGB", im.size, (255, 255, 255)), 0.18 * (1 - abs(k + 0.5) / 2.5))
    return grade(im, "night=1" in s["scene"])


for n in range(N):
    fn = OUT + f"f{n:05d}.jpg"
    if not os.path.exists(fn): caption(frame(n), n / 30).save(fn, quality=94)
print("frames", N)

# ---- sound
SR = 48000; T = N / 30 + 0.3; L = int(SR * T)
def load(path, ch=1):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy(); return x if ch == 1 else x.reshape(-1, ch).T.copy()
rng = np.random.default_rng(7)
def env(n, a, r):
    e = np.ones(n); A = int(a * SR); R = int(r * SR)
    if A: e[:A] = np.linspace(0, 1, A)
    if R: e[n - R:] *= np.linspace(1, 0, R)
    return e
def lp(x, k): return np.convolve(x, np.ones(k) / k, mode="same")
def sweep_noise(d, k0, k1):
    """noise through a moving low-pass (k = smoothing length; small = bright)"""
    n = int(d * SR); x = rng.standard_normal(n); a = 1 / np.linspace(k0, k1, n); y = np.empty(n); acc = 0.0
    for i in range(n): acc += a[i] * (x[i] - acc); y[i] = acc
    return y / np.sqrt(a / (2 - a))
def jet(d=2.6):   # a jet passing: roar swells, brightens at the pass, then falls away
    n = int(d * SR); tt = np.arange(n) / SR; x = sweep_noise(d, 26, 6) * 2.4
    sh = np.exp(-((tt - d * 0.45) / (d * 0.22)) ** 2); whine = np.sin(2 * np.pi * np.cumsum(1500 - 500 * tt / d) / SR) * 0.08
    return (x + whine) * sh * env(n, 0.05, 0.4) * 0.16
def missile(d=0.85):
    n = int(d * SR); tt = np.arange(n) / SR; hiss = sweep_noise(d, 12, 3) * 1.5; whistle = np.sin(2 * np.pi * np.cumsum(900 + 1400 * tt / d) / SR) * 0.35
    return (hiss + whistle) * env(n, 0.02, 0.25) * np.minimum(1, tt / 0.15 + 0.2) * 0.12
def splat(d=0.5):
    n = int(d * SR); tt = np.arange(n) / SR; body = np.sin(2 * np.pi * (140 - 80 * tt / d) * tt) * np.exp(-tt * 16) * 1.2
    wet = lp(rng.standard_normal(n), 6) * np.exp(-tt * 22) * 1.6 + lp(rng.standard_normal(n), 2) * np.exp(-((tt - 0.07) / 0.03) ** 2) * 0.8
    return (body + wet) * env(n, 0.002, 0.1) * 0.26
def blip(d=0.7):
    n = int(d * SR); tt = np.arange(n) / SR; b = np.sin(2 * np.pi * 1180 * tt) * np.exp(-tt * 9)
    b[int(0.22 * SR):] += 0.35 * b[:n - int(0.22 * SR)]
    return b * env(n, 0.003, 0.1) * 0.10
def beam(d=1.6):
    n = int(d * SR); tt = np.arange(n) / SR; f = 70 + 30 * np.sin(2 * np.pi * 0.8 * tt)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(f * 3) / SR) + lp(rng.standard_normal(n), 30) * 0.6) * env(n, 0.3, 0.6) * 0.09
def whoosh(d=0.9):
    n = int(d * SR); tt = np.arange(n) / SR; return sweep_noise(d, 30, 3) * 3 * np.sin(np.pi * tt / d) ** 1.5 * 0.16
def slap(d=0.35):   # a hand slapping a sticker onto metal: a sharp crack, a dull thump and a little ring of the skin
    n = int(d * SR); tt = np.arange(n) / SR; crack = lp(rng.standard_normal(n), 2) * np.exp(-tt * 70) * 1.6
    thump = np.sin(2 * np.pi * 95 * tt) * np.exp(-tt * 28) * 0.9; ring = np.sin(2 * np.pi * 1650 * tt) * np.exp(-tt * 18) * 0.06
    return (crack + thump + ring) * env(n, 0.001, 0.08) * 0.3
GAIN = {"jet": 0.6, "missile": 0.8, "splat": 2.0, "blip": 3.0, "beam": 1.5, "whoosh": 0.5, "slap": 2.2}     # balance the effects against each other
SND = {"jet": jet, "missile": missile, "splat": splat, "blip": blip, "beam": beam, "whoosh": whoosh, "slap": slap}
sfx = np.zeros(L)
def put(x, t):
    a = int(t * SR); b = min(L, a + len(x))
    if 0 <= a < L: sfx[a:b] += x[:b - a]
for t, k in json.load(open(SP + "dp/events.json")):
    if k in SND: put(SND[k]() * GAIN[k], t - (0.35 if k == "whoosh" else 0))
voice = load(SP + "dp_voice.wav"); vo = np.zeros(L); vo[:min(L, len(voice))] = voice[:L]
music = load("/var/lib/claude-uploads/a86a24fa78c51323.disk/474dd784-Kevin_MacLeod_Sneaky_Snitch_1.mp3", 2)
if music.shape[1] < L: music = np.tile(music, (1, L // music.shape[1] + 1))
music = music[:, :L] * env(L, 0.03, 0.6)
rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2)) if np.any(np.abs(x) > 1e-4) else 1
vo /= rms(vo); music *= 0.17 / rms(music); sfx *= 0.30 / max(rms(sfx), 1e-6)
duck = np.convolve((np.abs(vo) > 0.05).astype(float), np.ones(SR // 5) / (SR // 5), mode="same").clip(0, 1)
mix = (vo + sfx)[None, :] + music * (1 - 0.45 * duck)[None, :]
mix = mix / np.max(np.abs(mix)) * 0.89
with wave.open(V + "mix_raw.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", V + "mix_raw.wav", "-af", "acompressor=threshold=0.1:ratio=2.5:attack=6:release=150:makeup=1.6", V + "mix_c.wav"], check=True)
mi = subprocess.run(["ffmpeg", "-hide_banner", "-i", V + "mix_c.wav", "-af", "loudnorm=I=-14:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
gain = -14 - float(json.loads(mi[mi.rindex("{"):])["input_i"])
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", V + "mix_c.wav", "-af", f"volume={gain:.2f}dB,alimiter=limit=0.85:level=disabled", V + "mix.wav"], check=True)
O1, O4 = SP + "dipper_1080.mp4", SP + "dipper_4k.mp4"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", OUT + "f%05d.jpg", "-i", V + "mix.wav",
  "-shortest", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", O1], check=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", O1, "-vf", "scale=2160:3840:flags=lanczos", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
  "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", O4], check=True)
print("done", O1, O4)
