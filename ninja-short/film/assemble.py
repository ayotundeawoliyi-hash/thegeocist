# The ninja short's assembly: 8-frame action joins between shots (whips, zoom punches, a flash; the old shot's tail frames),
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

# the join INTO shot j: whip pans (L/R/D: the old shot flies out, the new one flies in behind it, smeared with motion
# blur at the fastest point), zoom punches (the camera rams through into the next shot), a white flash into the morning,
# and plain dissolves only where the clock jumps or next to the locked opening shot.
TRANS = {j: "dis" for j in range(1, 26)}   # the user prefers plain 8-frame dissolves at every join (fly/zoom/whip kept below, unused)
# fly-throughs between places: over ~1 s the camera glides (accelerating) into a point of the old shot (P, fractions of
# the frame: a door, a window, a face), passes through, and glides out (decelerating) of a point of the new shot (Q).
FLY = {6: ((0.5, 0.42), (0.5, 0.55)), 7: ((0.62, 0.5), (0.36, 0.36)), 10: ((0.5, 0.33), (0.5, 0.62)), 14: ((0.5, 0.88), (0.5, 0.45)),
       18: ((0.58, 0.52), (0.42, 0.22)), 19: ((0.84, 0.3), (0.5, 0.42)), 20: ((0.5, 0.16), (0.5, 0.36)), 22: ((0.84, 0.36), (0.5, 0.45)),
       23: ((0.5, 0.42), (0.5, 0.4))}
KA, KB, ZA, ZB = 12, 12, 3.2, 2.4
def zoom_at(im, z, cx, cy):
    W, H = im.size; w, h = W / z, H / z; x = min(max(cx * W - w / 2, 0), W - w); y = min(max(cy * H - h / 2, 0), H - h)
    return im.resize((W, H), Image.BILINEAR, box=(x, y, x + w, y + h))
def fly_a(im, j, u, tl):   # u frames from the cut (negative before it)
    s = (u + KA) / (KA + tl); z = 1 + (ZA - 1) * s ** 2.2; e = s * s * (3 - 2 * s); (px, py) = FLY[j][0]
    out = zoom_at(im, z, 0.5 + (px - 0.5) * e, 0.5 + (py - 0.5) * e)
    pk = float(np.exp(-((u - tl / 2) / 5) ** 2)); return Image.blend(out, zoom_at(out, 1.05, 0.5, 0.5), 0.45 * pk) if pk > 0.05 else out
def fly_b(im, j, u, tl):
    s = u / (tl + KB); z = 1 + (ZB - 1) * (1 - s) ** 2.2; e = s * s * (3 - 2 * s); (qx, qy) = FLY[j][1]
    out = zoom_at(im, z, qx + (0.5 - qx) * e, qy + (0.5 - qy) * e)
    pk = float(np.exp(-((u - tl / 2) / 5) ** 2)); return Image.blend(out, zoom_at(out, 1.05, 0.5, 0.5), 0.45 * pk) if pk > 0.05 else out
def smear(a, k, axis):
    """box motion blur of k pixels along axis (0 = vertical, 1 = horizontal)"""
    k = int(k)
    if k < 2: return a
    c = np.cumsum(np.pad(a, [(k // 2 + 1, k - k // 2 - 1) if ax == axis else (0, 0) for ax in range(3)], mode="edge"), axis=axis, dtype=np.float32)
    hi = np.take(c, range(k, c.shape[axis]), axis=axis); lo = np.take(c, range(0, c.shape[axis] - k), axis=axis)
    return (hi - lo) / k
def zoomed(im, z):
    W, H = im.size; w, h = int(W / z), int(H / z)
    return im.crop(((W - w) // 2, (H - h) // 2, (W - w) // 2 + w, (H - h) // 2 + h)).resize((W, H), Image.BILINEAR)
def join(A, B, p, kind):
    e = p * p * (3 - 2 * p); sp = np.sin(np.pi * p)
    if kind in ("L", "R", "D"):
        ax = 1 if kind != "D" else 0; size = 1080 if ax else 1920; sgn = -1 if kind in ("L", "D") else 1
        off = int(round(e * size)) * sgn   # A moves by off, B follows one frame-width behind
        a = np.asarray(A, np.float32); b = np.asarray(B, np.float32)
        both = np.concatenate([a, b] if sgn < 0 else [b, a], axis=ax)
        start = (-off) if sgn < 0 else (size - off)
        win = np.take(both, range(start, start + size), axis=ax)
        win = smear(win, 6 + 150 * sp, ax)
        return Image.fromarray(np.clip(win, 0, 255).astype(np.uint8))
    if kind == "zoom":
        a = zoomed(A, 1 + 0.9 * e); b = zoomed(B, 1.5 - 0.5 * e)
        ga = Image.blend(Image.blend(a, zoomed(a, 1.05), 0.5 * sp), zoomed(a, 1.1), 0.33 * sp); gb = Image.blend(Image.blend(b, zoomed(b, 1.05), 0.5 * sp), zoomed(b, 1.1), 0.33 * sp)
        return Image.blend(ga, gb, min(1, max(0, (p - 0.38) / 0.24)))
    if kind == "zoomout":
        a = zoomed(A, 1 - 0.0 * e) if False else A
        a = a.resize((int(1080 / (1 + 0.6 * e)), int(1920 / (1 + 0.6 * e))), Image.BILINEAR); ca = Image.new("RGB", (1080, 1920)); ca.paste(a, ((1080 - a.width) // 2, (1920 - a.height) // 2))
        b = zoomed(B, 1.35 - 0.35 * e)
        return Image.blend(Image.blend(ca, B, 0.0), b, min(1, max(0, (p - 0.15) / 0.55)))
    if kind == "flash":
        mid = Image.blend(A, B, e); w = Image.new("RGB", A.size, (255, 250, 240))
        return Image.blend(mid, w, 0.9 * float(np.exp(-((p - 0.45) / 0.17) ** 2)))
    return Image.blend(A, B, p)

def frame(n):
    j = next(j for j, s in enumerate(shots) if s["f0"] <= n < s["f1"]); s = shots[j]
    im = Image.open(V + f"main/f{n:05d}.jpg").convert("RGB"); d = n - s["f0"]
    if j > 0:
        tl = shots[j - 1].get("tail", 0)
        if TRANS.get(j) == "fly" and d < tl + KB:
            if d < tl:
                A = fly_a(Image.open(V + f"tail/f{n:05d}.jpg").convert("RGB"), j, d, tl); B = fly_b(im, j, d, tl)
                a = min(1.0, max(0.0, (d - 1) / (tl - 3))); a = a * a * (3 - 2 * a); im = Image.blend(A, B, a)
                if j == 23: im = Image.blend(im, Image.new("RGB", im.size, (255, 248, 232)), 0.75 * float(np.exp(-((d - tl / 2) / 2.2) ** 2)))   # the door opens onto morning light
            else: im = fly_b(im, j, d, tl)
        elif d < tl and os.path.exists(V + f"tail/f{n:05d}.jpg"):
            im = join(Image.open(V + f"tail/f{n:05d}.jpg").convert("RGB"), im, (d + 1) / (tl + 1), TRANS.get(j, "dis"))
    if j + 1 < len(shots) and TRANS.get(j + 1) == "fly" and n >= s["f1"] - KA:
        im = fly_a(im, j + 1, n - s["f1"], shots[j].get("tail", 8))
    return im.filter(ImageFilter.UnsharpMask(radius=2, percent=50, threshold=2))

if os.environ.get("PREVIEW"):   # PREVIEW=j1,j2: contact strips of those joins only
    for j in map(int, os.environ["PREVIEW"].split(",")):
        f0 = shots[j]["f0"]; ims = [frame(n).resize((216, 384)) for n in range(f0 - 12, f0 + 21, 3)]
        W = Image.new("RGB", (216 * len(ims), 384)); [W.paste(x, (i * 216, 0)) for i, x in enumerate(ims)]; W.save(SP + f"prO/join{j:02d}.jpg")
    sys.exit()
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
