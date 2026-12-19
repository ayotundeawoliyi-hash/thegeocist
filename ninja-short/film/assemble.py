# The ninja short's assembly: 8-frame dissolves between shots (each shot's tail frames under the next shot's first),
# Rick-style captions (one or two words at a time), and the sound the user asked for, nothing else: the Puck voice, a
# cup clink on each teacup (20.5 s, 33.7 s) and the user's "AUGHHH" meme clip on the roof fall. -14 LUFS, 1080p + 4K.
#   python3 assemble.py [frames_dir]
import json, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SP = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/"
V = sys.argv[1] if len(sys.argv) > 1 else SP + "njfilm/full/"
HERE = os.path.dirname(os.path.abspath(__file__))
shots = json.load(open(SP + "njfilm/shots.json")); events = json.load(open(SP + "njfilm/events.json")); N = shots[-1]["f1"]
caps = [(c["s"], c["e"], c["t"]) for c in json.load(open(os.path.join(HERE, "../voice/captions.json")))["caps"]]
FONT = "/home/user/thegeocist/iceland-short/public/fonts/montserrat-latin-800-normal.woff2"
MUSIC = "/root/.claude/uploads/14c48f94-a140-56ed-b6ca-442231532eb8/474dd784-Kevin_MacLeod_Sneaky_Snitch_1.mp3"   # Kevin MacLeod, CC BY 4.0 (credit in the description)
MEME = "/root/.claude/uploads/14c48f94-a140-56ed-b6ca-442231532eb8/7a2f7347-AUGHHH_Snoring_Sound_Effect_-_Meme_Sound_Effect.mp4"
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
    j = next(j for j, s in enumerate(shots) if s["f0"] <= n < s["f1"]); s = shots[j]
    im = Image.open(V + f"main/f{n:05d}.jpg").convert("RGB"); d = n - s["f0"]
    if j > 0:
        tl = shots[j - 1].get("tail", 0)
        if d < tl and os.path.exists(V + f"tail/f{n:05d}.jpg"):
            im = Image.blend(Image.open(V + f"tail/f{n:05d}.jpg").convert("RGB"), im, (d + 1) / (tl + 1))
    return im.filter(ImageFilter.UnsharpMask(radius=2, percent=50, threshold=2))

missing = [n for n in range(N) if not os.path.exists(V + f"main/f{n:05d}.jpg")]
if missing: sys.exit(f"missing {len(missing)} frames, first {missing[:5]}")

# ---- sound: voice, two cup clinks, the meme clip on the roof fall
SR = 48000; L = int(SR * (N / 30 + 0.2))
def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def clink():
    """a porcelain cup knocking on stone: two quick bright hits, glassy partials ringing out"""
    n = int(0.6 * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for t0, g in ((0.0, 1.0), (0.055, 0.55)):
        a = int(t0 * SR); tt = t[: n - a]
        for f, k, dec in ((2350, 1.0, 9), (3870, 0.6, 12), (5610, 0.35, 16), (7900, 0.18, 22)):
            y[a:] += g * k * np.sin(2 * np.pi * f * tt) * np.exp(-tt * dec)
        y[a:a + 200] += g * np.random.default_rng(3).standard_normal(200) * np.linspace(1, 0, 200) * 0.5   # the tick of contact
    return y / np.abs(y).max()
vo = np.zeros(L); v = load(SP + "nj_voice.wav"); vo[:min(L, len(v))] = v[:L]
rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2))
vo /= rms(vo)
fx = np.zeros(L)
def put(x, t, g):
    a = int(t * SR); b = min(L, a + len(x))
    if 0 <= a < L: fx[a:b] += g * x[:b - a]
meme = load(MEME)[: int(3.0 * SR)]; meme *= np.concatenate([np.ones(len(meme) - int(0.3 * SR)), np.linspace(1, 0, int(0.3 * SR))])   # the one "AUGHHH"; meme /= rms(meme)
for t, k in events:
    if k == "clink": put(clink(), t, 0.55)
    if k == "meme": put(meme, t, 0.4)
mus = np.zeros(L); m_ = load(MUSIC); mus[:min(L, len(m_))] = m_[:L]; mus /= rms(mus); mus *= 10 ** (-9 / 20)   # the bed: 9 dB under the voice
end = int((N / 30) * SR); fo = int(1.8 * SR); mus[end - fo:end] *= np.linspace(1, 0, fo); mus[end:] = 0; mus[:int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR))
mix = vo + fx + mus; mix = mix / np.max(np.abs(mix)) * 0.89
with wave.open(V + "mix_raw.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", V + "mix_raw.wav", "-af", "acompressor=threshold=0.1:ratio=2.5:attack=6:release=150:makeup=1.6", "-ac", "2", V + "mix_c.wav"], check=True)
mi = subprocess.run(["ffmpeg", "-hide_banner", "-i", V + "mix_c.wav", "-af", "loudnorm=I=-14:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
gain = -14 - float(json.loads(mi[mi.rindex("{"):])["input_i"])
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", V + "mix_c.wav", "-af", f"volume={gain:.2f}dB,alimiter=limit=0.85:level=disabled", V + "mix.wav"], check=True)
O1, O4 = SP + "Ninja_TheGeocist_1080p.mp4", SP + "Ninja_TheGeocist_4K.mp4"
# the frames stream straight into the encoder (no finished frames on disk)
enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-framerate", "30", "-i", "-", "-i", V + "mix.wav",
  "-shortest", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", O1], stdin=subprocess.PIPE)
for n in range(N): enc.stdin.write(caption(frame(n), n / 30).tobytes())
enc.stdin.close()
if enc.wait() != 0: sys.exit("encode failed")
print("frames", N)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", O1, "-vf", "scale=2160:3840:flags=lanczos", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
  "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", O4], check=True)
print("done", O1, O4)
