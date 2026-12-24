import math
# v2 assembly: dissolves between shots (one hard cut), Rick-style captions, voice + Funkorama bed + small SFX, 1080p and 4K.
import json, os, re, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SP = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/"
V2, OUT = SP + "film/v2/", SP + "film/v2/final/"; os.makedirs(OUT, exist_ok=True)
shots = json.load(open(SP + "film/shots2.json")); N = shots[-1]["f1"]
# ---- captions: one word at a time (a short function word rides with the next), Montserrat 800, white, black outline, just below the middle
W = json.load(open(SP + "steam/voice/words.json")); W = W.get("words", W) if isinstance(W, dict) else W
words = [(x.get("start", x.get("s")), x.get("end", x.get("e")), x.get("word", x.get("w"))) for x in W]
SMALL = {"a", "an", "the", "to", "of", "in", "on", "his", "my", "its", "it's", "and", "but", "for", "with", "he", "it", "is", "at", "your", "how", "the", "all", "no", "it", "are"}
caps, i = [], 0
while i < len(words):
    s, e, t = words[i]
    if re.sub(r"[^a-z']", "", t.lower()) in SMALL and not re.search(r"[.?!,]$", t) and i + 1 < len(words):
        e, t = words[i + 1][1], t + " " + words[i + 1][2]; i += 1
    caps.append([s, e, t]); i += 1
for k in range(len(caps) - 1): caps[k][1] = caps[k + 1][0] if caps[k + 1][0] - caps[k][1] < 0.35 else caps[k][1] + 0.12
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
# ---- pictures: dissolve the first TAIL frames of each shot over the previous shot's tail (not on a hard cut)
start = {s["f0"]: s for s in shots}
def frame(n):
    s = next(s for s in shots if s["f0"] <= n < s["f1"]); im = Image.open(V2 + f"main/f{n:05d}.jpg").convert("RGB")
    d = n - s["f0"]
    if s["i"] > 0 and not s["hard"] and d < s["tail"]:
        tp = V2 + f"tail/f{n:05d}.jpg"
        if os.path.exists(tp): im = Image.blend(Image.open(tp).convert("RGB"), im, (d + 1) / (s["tail"] + 1))
    return im
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paper import page, overlay
_ph = Image.open(V2 + "main/f00930.jpg"); PAPER = page(_ph.crop((0, int(_ph.height * 0.18), _ph.width, int(_ph.height * 0.62))))
def boom_fx(im, n, f0=1992):
    """the Queen's boiler blows (66.4 s): a white flash and a hard camera shake dying away, Rick-style"""
    d = n - f0
    if not 0 <= d < 26: return im
    A = 30 * math.exp(-d / 7); dx, dy = int(A * math.sin(d * 2.7)), int(A * math.cos(d * 3.9))
    im = im.resize((1134, 2016)).crop((27 + dx, 48 + dy, 27 + dx + 1080, 48 + dy + 1920))
    # a real billowing fireball (fireball.py) swallows the frame, with a white flash in the first frames
    im = fireball(im, d)
    if d < 3: im = Image.blend(im, Image.new("RGB", im.size, (255, 252, 238)), [0.75, 0.45, 0.2][d])
    return im
from fireball import fireball
for n in range(N):
    fn = OUT + f"f{n:05d}.jpg"
    caption(boom_fx(frame(n), n), n / 30).save(fn, quality=94)
print("frames", N)
# ---- sound: voice, Funkorama bed under it, small SFX at the story beats
SR = 48000; T = N / 30 + 0.3; L = int(SR * T)
def load(path, ch=1):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    return x if ch == 1 else x.reshape(-1, ch).T.copy()
rng = np.random.default_rng(7)
def env(n, a, r): e = np.ones(n); A = int(a * SR); Rr = int(r * SR); e[:A] = np.linspace(0, 1, A) if A else 1; e[n - Rr:] *= np.linspace(1, 0, Rr); return e
def lp(x, k): return np.convolve(x, np.ones(k) / k, mode="same")
def hiss(d): n = int(d * SR); x = rng.standard_normal(n); x = x - lp(x, 6); return x * env(n, 0.04, d * 0.6) * 0.25
def boom(d): n = int(d * SR); tt = np.arange(n) / SR; x = lp(rng.standard_normal(n), 60) * 3 + np.sin(2 * np.pi * 48 * tt) * 0.8; return x * np.exp(-tt * 2.6) * env(n, 0.005, 0.3) * 0.6
def whistle(d): n = int(d * SR); tt = np.arange(n) / SR; x = np.sin(2 * np.pi * 740 * tt) + 0.7 * np.sin(2 * np.pi * 932 * tt) + 0.05 * rng.standard_normal(n); return x * env(n, 0.05, 0.25) * 0.12
def drill(d): n = int(d * SR); tt = np.arange(n) / SR; ph = 2 * np.pi * (170 + 25 * np.sin(2 * np.pi * 3 * tt)) * tt; x = np.sign(np.sin(ph)) * 0.3 + 0.2 * lp(rng.standard_normal(n), 3); return lp(x, 8) * env(n, 0.05, 0.2) * 0.18
def clink(d): n = int(d * SR); tt = np.arange(n) / SR; x = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) for f, k in [(2350, 9), (3120, 12), (4410, 16)]); return x * 0.08
def whoosh(d): n = int(d * SR); x = lp(rng.standard_normal(n), 14); return x * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.35
sfx = np.zeros(L)
def put(x, t):
    a = int(t * SR); b = min(L, a + len(x)); sfx[a:b] += x[:b - a]
put(drill(2.6), 0.15); put(whistle(0.9), 4.45); put(whistle(1.1), 34.85); put(clink(0.6), 9.9); put(clink(0.6), 11.3)
for t, d in [(29.3, 2.8), (38.2, 1.6), (59.0, 3.2)]: put(hiss(d), t)
put(boom(2.4), 66.4)
# Rick puts a sound on every action: footsteps on the walks, coal hitting the fire, the quill, the paper
def step(d=0.09): n = int(d * SR); tt = np.arange(n) / SR; x = lp(rng.standard_normal(n), 30) * 2 + np.sin(2 * np.pi * 95 * tt); return x * np.exp(-tt * 45) * 0.05
def coal(d=0.35): n = int(d * SR); tt = np.arange(n) / SR; return (rng.standard_normal(n) - lp(rng.standard_normal(n), 4)) * np.exp(-tt * 12) * 0.1
def scratch(d=1.0): n = int(d * SR); tt = np.arange(n) / SR; x = rng.standard_normal(n); x = x - lp(x, 3); return x * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 7 * tt))) * env(n, 0.03, 0.15) * 0.05
def rustle(d=0.5): n = int(d * SR); x = rng.standard_normal(n); x = lp(x - lp(x, 12), 2); return x * env(n, 0.02, 0.3) * 0.12
SND = {"step": step, "coal": coal, "quill": scratch, "paper": rustle}
for t, k in json.load(open(SP + "film/events.json")) if os.path.exists(SP + "film/events.json") else []:
    if k in SND: put(SND[k](), t)
# no sound at the joins: Rick's shot changes carry no accent (P157)
voice = load(SP + "steam/voice/voice_raw.wav"); vo = np.zeros(L); vo[:min(L, len(voice))] = voice[:L]
# the bed is stereo (the only width in the mix), at full level from the first frame to the last: never a silent pause
music = load("/var/lib/claude-uploads/a86a24fa78c51323.disk/341edd12-Kevin_MacLeod_Funkorama_2.mp3", 2)
if music.shape[1] < L: music = np.tile(music, (1, L // music.shape[1] + 1))
music = music[:, :L] * env(L, 0.03, 0.12)
rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2)) if np.any(np.abs(x) > 1e-4) else 1
vo /= rms(vo); music *= 0.16 / rms(music); sfx *= 0.22 / max(rms(sfx), 1e-6)
duck = np.convolve((np.abs(vo) > 0.05).astype(float), np.ones(SR // 5) / (SR // 5), mode="same").clip(0, 1)
# the blast as a stereo-wide burst (P135): two independent noise bursts, about 0.8 s
wide = np.zeros((2, L)); a = int(66.4 * SR); n = int(0.8 * SR); tt = np.arange(n) / SR
for ch in (0, 1): wide[ch, a:a + n] = lp(rng.standard_normal(n), 20) * 4 * np.exp(-tt * 4) * env(n, 0.004, 0.25)
wide *= 0.22 / max(rms(sfx), 1e-6) * 0.9
mix = (vo + sfx)[None, :] + music * (1 - 0.45 * duck)[None, :] + wide
mix = mix / np.max(np.abs(mix)) * 0.89
with wave.open(SP + "film/v2/mix_raw.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
# Rick's master: about -14 LUFS with a narrow loudness range (1.6-3.5 LU): compress, then measure and set the level exactly
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", SP + "film/v2/mix_raw.wav", "-af", "acompressor=threshold=0.08:ratio=4:attack=4:release=120:makeup=2", SP + "film/v2/mix_c.wav"], check=True)
mi = subprocess.run(["ffmpeg", "-hide_banner", "-i", SP + "film/v2/mix_c.wav", "-af", "loudnorm=I=-14:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
gain = -14 - float(json.loads(mi[mi.rindex("{"):])["input_i"])
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", SP + "film/v2/mix_c.wav", "-af", f"volume={gain:.2f}dB,alimiter=limit=0.85:level=disabled", SP + "film/v2/mix.wav"], check=True)
V = SP + "film/steamboat_v2_1080.mp4"; V4 = SP + "film/steamboat_v2_4k.mp4"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", OUT + "f%05d.jpg", "-i", SP + "film/v2/mix.wav",
  "-shortest", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", V], check=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", V, "-vf", "scale=2160:3840:flags=lanczos", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
  "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", V4], check=True)
print("done", V, V4)
