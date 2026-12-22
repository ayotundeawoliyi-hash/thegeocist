# Ice-wall short sound: the voice on top, a light medieval lute bed ducked under it, soft wind, and SFX at the real
# actions (all synthesised here, nothing downloaded). usage: python3 mix.py <voice.wav> <out.wav>
import numpy as np, wave, subprocess, sys
from numpy.fft import rfft, irfft, rfftfreq
VOICE, OUT = sys.argv[1], sys.argv[2]
sr = 48000; L = 1842 / 30; N = int(sr * L); t = np.arange(N) / sr; rng = np.random.default_rng(11)
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", VOICE, "-f", "s16le", "-ac", "1", "-ar", str(sr), "-"], capture_output=True).stdout
v = np.frombuffer(raw, np.int16).astype(np.float32) / 32768; voice = np.zeros(N, np.float32); voice[:min(N, len(v))] = v[:N]
voice *= 0.5 / (np.abs(voice).max() + 1e-9)
def band(x, lo, hi):
    s = rfft(x); f = rfftfreq(len(x), 1 / sr); s[(f < lo) | (f > hi)] = 0; return irfft(s, len(x)).astype(np.float32)
def norm(x): return x / (np.abs(x).max() + 1e-9)
def seg(T): return np.arange(int(sr * T)) / sr
def noise(T, lo, hi): return norm(band(rng.standard_normal(int(sr * T)), lo, hi))
win = int(sr * 0.25); cs = np.concatenate([[0], np.cumsum(voice.astype(np.float64) ** 2)]); hi_ = np.clip(np.arange(N) + win // 2, 0, N); lo_ = np.clip(np.arange(N) - win // 2, 0, N)
env = norm(np.sqrt((cs[hi_] - cs[lo_]) / win).astype(np.float32)); duck = 1 - 0.55 * np.clip(env * 3, 0, 1)
out = voice.copy()
def place(x, t0, g):
    i = int(t0 * sr); j = min(N, i + len(x)); out[i:j] += g * x[: j - i]

# ---- sounds ----
def whoosh(T=0.35, lo=300, hi=3000):
    u = seg(T); return noise(T, lo, hi) * np.sin(np.pi * u / T) ** 2
def clang(f=1450):   # axe bouncing off hard ice: bright metallic ping + click
    u = seg(0.7); p = sum(a * np.sin(2 * np.pi * f * m * u) for a, m in ((1, 1), (0.6, 2.76), (0.35, 5.4))) * np.exp(-u * 9)
    return norm(p + 1.5 * noise(0.7, 2000, 9000) * np.exp(-u * 60))
def thud(f=90, T=0.3):
    u = seg(T); return norm(np.sin(2 * np.pi * f * u * (1 - 0.4 * u)) * np.exp(-u * 18) + 0.5 * noise(T, 100, 900) * np.exp(-u * 30))
def snap():          # wood cracking in half
    u = seg(0.45); return norm(noise(0.45, 400, 5000) * np.exp(-u * 12) * (1 + (rng.random(len(u)) > 0.85) * 2) + 0.6 * thud(70, 0.45))
def drip():
    u = seg(0.25); return norm(np.sin(2 * np.pi * (900 + 1400 * u) * u) * np.exp(-u * 30))
def creak(T=0.6, f=180):
    u = seg(T); return norm(np.sin(2 * np.pi * (f * u + 60 * u ** 2)) * (1 + 0.4 * np.sin(2 * np.pi * 27 * u)) * np.sin(np.pi * u / T))
def shatter(T=1.4):  # glass/ice pane bursting: noise burst + many random tinkles
    u = seg(T); x = noise(T, 1500, 11000) * np.exp(-u * 7) * 1.2 + 0.7 * thud(110, T)
    for k in range(70):
        t0 = rng.random() ** 1.6 * (T - 0.2); f = 2500 + 5000 * rng.random(); uu = seg(0.12); i = int(t0 * sr)
        x[i:i + len(uu)] += 0.25 * np.sin(2 * np.pi * f * uu) * np.exp(-uu * 45)
    return norm(x)
def crackrun(T):     # ice crack racing across a block: dense crackle
    u = seg(T); x = np.zeros(len(u), np.float32)
    for k in range(int(60 * T)):
        i = int(rng.random() ** 0.8 * (len(u) - 900)); uu = seg(0.018); x[i:i + len(uu)] += (rng.random() * 0.6 + 0.4) * band(rng.standard_normal(len(uu)), 800, 7000) * np.exp(-uu * 300)
    return norm(x)
def rustle(T=0.4):
    u = seg(T); return noise(T, 1500, 7000) * np.sin(np.pi * u / T) * (0.5 + 0.5 * (rng.random(len(u)) > 0.6))
def splash():
    u = seg(0.4); return norm(noise(0.4, 400, 6000) * np.exp(-u * 10) + 0.4 * np.sin(2 * np.pi * (600 - 300 * u) * u) * np.exp(-u * 14))
def step():
    u = seg(0.09); return noise(0.09, 200, 2500) * np.exp(-u * 45)
def scrape(T):
    u = seg(T); return noise(T, 200, 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * u)) * np.clip(u / 0.1, 0, 1) * np.clip((T - u) / 0.15, 0, 1)
def ding(f=1568):
    u = seg(1.0); return norm((np.sin(2 * np.pi * f * u) + 0.4 * np.sin(2 * np.pi * 2.01 * f * u)) * np.exp(-u * 4))
def boing():
    u = seg(0.5); return norm(np.sin(2 * np.pi * (220 * u + 160 * np.sin(2 * np.pi * 9 * u) * u)) * np.exp(-u * 6))

# opening throw: whoosh, the axe pings off the ice, drops on the sand
place(whoosh(0.4, 500, 4000), 0.28, 0.10); place(clang(1500), 0.7, 0.16); place(thud(120, 0.25), 1.15, 0.10)
place(norm(np.sin(2 * np.pi * 2637 * seg(1.2)) * np.exp(-seg(1.2) * 3)), 2.45, 0.025)          # a cold shimmer on "ice"
for t0, f in ((3.33, 1350), (3.78, 1500), (4.28, 1420), (4.73, 1560)): place(clang(f), t0, 0.12)   # axes bounce off
for k in range(5): place(step(), 4.95 + k * 0.16, 0.10)                                         # the ram run
place(thud(60, 0.5), 5.79, 0.22); place(snap(), 5.8, 0.18)                                      # ram hits, cracks in half
place(noise(1.5, 300, 3000) * 0.5 * (0.6 + 0.4 * rng.random(int(sr * 1.5))), 6.4, 0.03)         # torch crackle
place(drip(), 7.33, 0.12)
for w in (10.18, 17.48, 27.78, 53.98): place(whoosh(0.44, 400, 5000), w, 0.12)                   # whip pans
place(rustle(0.5), 12.95, 0.06); place(rustle(0.35), 15.05, 0.06)                               # behind the hedge
place(splash(), 18.6, 0.06); place(splash(), 19.7, 0.05); place(creak(0.8, 140), 20.9, 0.04)    # building the wall
u = seg(1.0); place(norm(np.sin(2 * np.pi * (900 + 500 * np.sin(2 * np.pi * 3 * u)) * u)) * np.sin(np.pi * u), 22.0, 0.02)   # boots squeaking on ice
place(whoosh(0.5, 600, 5000), 23.15, 0.08); place(thud(80, 0.35), 23.65, 0.2); place(thud(70, 0.35), 24.0, 0.18)   # slide off, plop
place(noise(1.1, 200, 1200) * np.sin(np.pi * seg(1.1) / 1.1), 25.0, 0.06)                        # cold night wind
place(scrape(0.75), 26.1, 0.08); place(clang(1250), 27.1, 0.12); place(crackrun(0.35), 27.12, 0.14)   # big block, cracks
for k in range(4): place(rustle(0.3), 28.4 + k * 1.1, 0.05); place(splash(), 28.55 + k * 1.1, 0.03)  # straw into buckets
place(scrape(3.0), 35.8, 0.06)
for k in range(12): place(step(), 35.8 + k * 0.26, 0.06)                                         # the march
place(whoosh(0.6, 300, 2500), 42.95, 0.09); place(shatter(), 43.58, 0.3)                         # one rock: like a window
place(crackrun(0.95), 50.8, 0.1); place(crackrun(0.85), 52.35, 0.09); place(ding(1760), 53.25, 0.05)   # the cracks
place(clang(900), 55.73, 0.13); place(boing(), 55.75, 0.05); place(clang(950), 56.68, 0.12)     # hammer bounces off pykrete
place(noise(1.2, 200, 1500) * np.sin(np.pi * seg(1.2) / 1.2), 58.6, 0.04)                        # cold wind through the empty frame
place(ding(1175), 60.45, 0.035)
# soft wind bed outdoors (not in the workshop)
wind = norm(band(rng.standard_normal(N), 80, 900)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.1 * t)); wind[(t > 54.2) & (t < 58.6)] *= 0.15
out += 0.02 * wind

# music: a plucked lute/harp bed in D dorian, 104 bpm, with a frame drum; ducked under the voice; a bigger hit at the shatter
bed = np.zeros(N, np.float32); beat = 60 / 104
prog = [[146.8, 220.0, 293.7], [130.8, 196.0, 261.6], [146.8, 220.0, 293.7], [174.6, 220.0, 261.6]]   # Dm C Dm F
def pluck(f, T=1.1):
    u = seg(T); n = (np.sin(2 * np.pi * f * u) + 0.45 * np.sin(4 * np.pi * f * u) + 0.2 * np.sin(6 * np.pi * f * u)) * np.exp(-u * 4.5)
    return n * np.clip(u / 0.003, 0, 1)
n = 0
while n * beat < L - 0.5:
    c = prog[(n // 4) % 4]; i = int(n * beat * sr)
    pat = [0, 2, 1, 2][n % 4]; p = pluck(c[pat] * (2 if n % 8 >= 6 else 1)); m = min(len(p), N - i); bed[i:i + m] += p[:m]
    if n % 2 == 1: q = pluck(c[2] * 2, 0.5) * 0.4; i2 = i + int(beat / 2 * sr); m2 = min(len(q), N - i2); bed[i2:i2 + m2] += q[:m2] if m2 > 0 else 0
    if n % 4 == 0: q = np.sin(2 * np.pi * c[0] / 2 * seg(1.6)) * np.exp(-seg(1.6) * 1.6); m = min(len(q), N - i); bed[i:i + m] += 0.7 * q[:m]
    if n % 2 == 0: d = thud(75, 0.2) * 0.35; m = min(len(d), N - i); bed[i:i + m] += d[:m]
    n += 1
bed = norm(bed) * np.clip(t / 0.6, 0, 1) * np.clip((L - t) / 1.2, 0, 1)
bed[(t > 43.5) & (t < 44.6)] *= 0.25                      # drop out for the shatter
out += 0.075 * bed * duck
out = out / (np.abs(out).max() + 1e-9) * 0.9
with wave.open(OUT, "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
print("mix ok", round(L, 2), "s")
