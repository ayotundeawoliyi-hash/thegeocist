# The packages short's assembly: dissolves between shots, Rick-style captions (one word at a time, a short function word
# riding with the next), voice + Sneaky Snitch bed (ducked under the voice) + small SFX on the actions, -14 LUFS master,
# 1080p and 4K encodes.  usage: python3 assemble.py [frames_dir]
import json, os, re, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SP = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/"
V = sys.argv[1] if len(sys.argv) > 1 else SP + "pk/v1/"
OUT = V + "final/"; os.makedirs(OUT, exist_ok=True)
shots = json.load(open(SP + "pk/shots.json")); N = shots[-1]["f1"]
caps = [(c["s"], c["e"], c["t"]) for c in json.load(open("/home/user/thegeocist/brushing-short/voice/captions.json"))["caps"]]
FONT = "/home/user/thegeocist/iceland-short/public/fonts/montserrat-latin-800-normal.woff2"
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
def frame(n):
    s = next(s for s in shots if s["f0"] <= n < s["f1"]); im = Image.open(V + f"main/f{n:05d}.jpg").convert("RGB")
    d = n - s["f0"]
    if s["i"] > 0 and not s["hard"] and d < s["tail"]:
        tp = V + f"tail/f{n:05d}.jpg"
        if os.path.exists(tp): im = Image.blend(Image.open(tp).convert("RGB"), im, (d + 1) / (s["tail"] + 1))
    return im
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
def env(n, a, r): e = np.ones(n); A = int(a * SR); R = int(r * SR); e[:A] = np.linspace(0, 1, A) if A else 1; e[n - R:] *= np.linspace(1, 0, R); return e
def lp(x, k): return np.convolve(x, np.ones(k) / k, mode="same")
def step(d=0.09): n = int(d * SR); tt = np.arange(n) / SR; x = lp(rng.standard_normal(n), 30) * 2 + np.sin(2 * np.pi * 95 * tt); return x * np.exp(-tt * 45) * 0.05
def thud(d=0.35): n = int(d * SR); tt = np.arange(n) / SR; x = lp(rng.standard_normal(n), 40) * 3 + np.sin(2 * np.pi * 70 * tt) * 1.2 + (rng.standard_normal(n) - lp(rng.standard_normal(n), 3)) * 0.4 * np.exp(-tt * 60); return x * np.exp(-tt * 14) * 0.22
def click(d=0.06): n = int(d * SR); tt = np.arange(n) / SR; return (np.sin(2 * np.pi * 2400 * tt) + rng.standard_normal(n) * 0.3) * np.exp(-tt * 120) * 0.07
def ding(d=0.9): n = int(d * SR); tt = np.arange(n) / SR; return (np.sin(2 * np.pi * 1318 * tt) + 0.5 * np.sin(2 * np.pi * 1976 * tt)) * np.exp(-tt * 4.5) * env(n, 0.005, 0.1) * 0.09
def keys(a, b):   # typing: keys at an uneven 8-14 per second
    t = a
    while t < b: put(click(0.04) * (0.6 + 0.6 * rng.random()), t); t += 0.07 + 0.05 * rng.random()
sfx = np.zeros(L)
def put(x, t):
    a = int(t * SR); b = min(L, a + len(x))
    if 0 <= a < L: sfx[a:b] += x[:b - a]
SND = {"step": step, "thud": thud, "click": click, "ding": ding}
for t, k in json.load(open(SP + "pk/events.json")):
    if k in SND: put(SND[k](), t)
keys(45.3, 46.3); keys(47.0, 49.2)
voice = load(SP + "pk_voice.wav"); vo = np.zeros(L); vo[:min(L, len(voice))] = voice[:L]
music = load("/var/lib/claude-uploads/a86a24fa78c51323.disk/474dd784-Kevin_MacLeod_Sneaky_Snitch_1.mp3", 2)
if music.shape[1] < L: music = np.tile(music, (1, L // music.shape[1] + 1))
music = music[:, :L] * env(L, 0.03, 0.6)
rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2)) if np.any(np.abs(x) > 1e-4) else 1
vo /= rms(vo); music *= 0.17 / rms(music); sfx *= 0.24 / max(rms(sfx), 1e-6)
duck = np.convolve((np.abs(vo) > 0.05).astype(float), np.ones(SR // 5) / (SR // 5), mode="same").clip(0, 1)
mix = (vo + sfx)[None, :] + music * (1 - 0.45 * duck)[None, :]
mix = mix / np.max(np.abs(mix)) * 0.89
with wave.open(V + "mix_raw.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", V + "mix_raw.wav", "-af", "acompressor=threshold=0.08:ratio=4:attack=4:release=120:makeup=2", V + "mix_c.wav"], check=True)
mi = subprocess.run(["ffmpeg", "-hide_banner", "-i", V + "mix_c.wav", "-af", "loudnorm=I=-14:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
gain = -14 - float(json.loads(mi[mi.rindex("{"):])["input_i"])
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", V + "mix_c.wav", "-af", f"volume={gain:.2f}dB,alimiter=limit=0.85:level=disabled", V + "mix.wav"], check=True)
O1, O4 = SP + "packages_1080.mp4", SP + "packages_4k.mp4"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", OUT + "f%05d.jpg", "-i", V + "mix.wav",
  "-shortest", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", O1], check=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", O1, "-vf", "scale=2160:3840:flags=lanczos", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
  "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", O4], check=True)
print("done", O1, O4)
