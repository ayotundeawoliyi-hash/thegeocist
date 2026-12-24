# Vodka pipeline short sound: voice on top, a light sneaky pizzicato bed ducked under it, soft place ambiences and subtle effects
# at the real actions (all synthesised here). usage: python3 mix.py <voice.wav> <out.wav>
import numpy as np, wave, subprocess, sys
from numpy.fft import rfft, irfft, rfftfreq
VOICE, OUT = sys.argv[1], sys.argv[2]
sr = 48000; L = 1746 / 30; N = int(sr * L); t = np.arange(N) / sr; rng = np.random.default_rng(7)
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", VOICE, "-f", "s16le", "-ac", "1", "-ar", str(sr), "-"], capture_output=True).stdout
v = np.frombuffer(raw, np.int16).astype(np.float32) / 32768; voice = np.zeros(N, np.float32); voice[:min(N, len(v))] = v[:N]; voice *= 0.5 / np.abs(voice).max()
def band(x, lo, hi):
    s = rfft(x); f = rfftfreq(len(x), 1 / sr); s *= 1 / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6); return irfft(s, len(x)).astype(np.float32)
norm = lambda x: x / (np.abs(x).max() + 1e-9)
seg = lambda T: np.arange(int(sr * T)) / sr
noise = lambda T, lo, hi: norm(band(rng.standard_normal(int(sr * T)), lo, hi))
bump = lambda T: np.sin(np.pi * seg(T) / T) ** 2
win = int(sr * 0.25); cs = np.concatenate([[0], np.cumsum(voice.astype(np.float64) ** 2)]); a_ = np.clip(np.arange(N) + win // 2, 0, N); b_ = np.clip(np.arange(N) - win // 2, 0, N)
duck = 1 - 0.5 * np.clip(norm(np.sqrt(np.maximum(0, cs[a_] - cs[b_]) / win)) * 3, 0, 1)
fx = np.zeros(N, np.float32)
def place(x, t0, g):
    i = int(t0 * sr); j = min(N, i + len(x)); fx[i:j] += g * x[:j - i]
def fade(x, a=0.01, b=0.05):
    n = len(x); e = np.minimum(1, np.minimum(np.arange(n) / (a * sr), (n - np.arange(n)) / (b * sr))); return x * e
def whoosh(T=0.4, lo=250, hi=2600): return noise(T, lo, hi) * bump(T)
def paper(T=0.35): u = seg(T); return norm(noise(T, 1400, 7000) * (0.25 + (band(rng.standard_normal(len(u)), 5, 60) > 0) * 0.75) * bump(T))
def rip(T=0.42): u = seg(T); return norm(noise(T, 900, 6500) * (0.4 + 0.6 * (np.sin(2 * np.pi * (70 * u + 60 * u * u)) > 0)) * np.minimum(1, u / 0.05) * np.exp(-u * 3.5))
def thud(f=85, T=0.3): u = seg(T); return norm(np.sin(2 * np.pi * f * u * (1 - 0.4 * u)) * np.exp(-u * 18) + 0.35 * noise(T, 100, 700) * np.exp(-u * 32))
def knock(f=420): u = seg(0.16); return norm(np.sin(2 * np.pi * f * u) * np.exp(-u * 42) + 0.5 * noise(0.16, 300, 2500) * np.exp(-u * 80))
def clink(f=2300): u = seg(0.6); return norm(sum(a * np.sin(2 * np.pi * f * m * u) for a, m in ((1, 1), (0.5, 2.32), (0.25, 4.25))) * np.exp(-u * 12))
def drops(T, dens=14, f0=500, f1=1500):
    x = np.zeros(int(sr * T), np.float32)
    for _ in range(int(T * dens)):
        f = f0 + rng.random() * (f1 - f0); u = seg(0.07 + rng.random() * 0.06); i = int(rng.random() * (len(x) - len(u))); x[i:i + len(u)] += (0.3 + 0.7 * rng.random()) * np.sin(2 * np.pi * (f * u + f * 3.0 * u * u)) * np.exp(-u * 36)
    return norm(x)
def pour(T): return fade(norm(0.35 * noise(T, 500, 3200) + drops(T, 55, 420, 1300)), 0.06, 0.12)
def splash(T=0.6): u = seg(T); return norm(noise(T, 300, 4200) * np.exp(-u * 8) * np.minimum(1, u / 0.012) + 0.4 * drops(T, 24))
def oar(): return norm(fade(noise(0.55, 250, 1700) * bump(0.55), 0.05, 0.1) + 0.35 * drops(0.55, 14))
def creak(T=0.5, f=150): u = seg(T); return norm(np.sign(np.sin(2 * np.pi * (f * u + 35 * u * u))) * band(rng.standard_normal(len(u)), 300, 1500) * bump(T))
def step(): u = seg(0.09); return noise(0.09, 180, 2000) * np.exp(-u * 45)
def bell(f=1320): u = seg(0.9); return norm((np.sin(2 * np.pi * f * u) + 0.35 * np.sin(2 * np.pi * 2.76 * f * u)) * np.exp(-u * 5))
def slide(f0, f1, T): u = seg(T); f = f0 * (f1 / f0) ** (u / T); return fade(np.sin(2 * np.pi * np.cumsum(f) / sr) * (1 + 0.1 * np.sin(2 * np.pi * 6 * u)), 0.02, 0.06)
def engine(T, f=46): u = seg(T); return fade(norm(sum(np.sin(2 * np.pi * f * m * u + m) / m for m in (1, 2, 3, 4, 6)) * (1 + 0.25 * np.sin(2 * np.pi * f / 4 * u)) + 0.5 * noise(T, 60, 500)), 0.15, 0.25)
def sniff(T=0.2): return fade(noise(T, 1200, 5200) * np.linspace(0.3, 1, int(sr * T)), 0.03, 0.03)
def squeak(): return slide(900, 1500, 0.09)
# in and out of the map: the paper comes up, tears open on a place, shuts again
place(paper(0.45), 3.5, 0.05); place(whoosh(0.6), 3.55, 0.05)
for x in (4.44, 6.9, 9.62): place(rip(), x, 0.075)
for x in (5.76, 9.02, 11.4): place(paper(0.34), x, 0.06)
place(whoosh(0.7, 200, 1500), 6.14, 0.05); place(drops(0.6, 12), 6.2, 0.05); place(whoosh(0.35), 9.3, 0.04); place(whoosh(0.8, 200, 1800), 11.86, 0.05)
place(bell(1568), 5.0, 0.04); place(bell(988), 8.12, 0.05); place(thud(110), 8.12, 0.07)
for k in range(5): place(step(), 7.0 + k * 0.2, 0.05)
place(knock(300), 10.72, 0.05); place(knock(1800), 10.75, 0.03)
for k in range(2): place(oar(), 12.1 + k * 0.75, 0.08); place(creak(0.4, 130), 12.0 + k * 0.75, 0.025)
for k in range(3): place(squeak(), 13.5 + k * 0.42, 0.02); place(noise(0.3, 200, 1200) * bump(0.3), 13.45 + k * 0.42, 0.05)
place(slide(300, 820, 0.3), 14.94, 0.035)
for k in range(4): place(noise(0.22, 250, 1500) * bump(0.22), 15.2 + k * 0.3, 0.045); place(squeak(), 15.25 + k * 0.3, 0.018)
place(creak(0.8, 100), 16.7, 0.03); place(thud(60, 0.4), 16.62, 0.09); place(knock(1500), 18.46, 0.07); place(slide(520, 180, 0.35), 18.5, 0.03)
place(splash(0.9), 22.0, 0.11); place(slide(420, 110, 0.7), 22.4, 0.04); place(drops(0.8, 40, 250, 700), 22.45, 0.07)
place(knock(900), 23.7, 0.04); place(pour(1.0), 23.85, 0.075)
for k in range(5): place(knock(520), 25.0 + k * 0.29, 0.03)
place(slide(240, 620, 0.12), 27.28, 0.07); place(splash(0.35), 27.32, 0.09)
for k in range(5): place(noise(0.06, 300, 2000) * np.exp(-seg(0.06) * 40), 27.5 + k * 0.13, 0.06)
place(whoosh(0.9, 300, 4500), 28.38, 0.15); place(splash(1.0), 28.45, 0.13); place(pour(0.8), 28.65, 0.09)
place(paper(0.25), 30.0, 0.03); place(paper(0.25), 30.9, 0.03)
place(slide(300, 120, 0.8), 32.05, 0.03); place(fade(drops(2.6, 34, 220, 640), 0.2, 0.3), 32.4, 0.07)
place(creak(0.4, 170), 36.78, 0.035); place(slide(500, 700, 0.18), 36.9, 0.025)
for k in range(3): place(paper(0.12), 37.95 + k * 0.2, 0.03)
place(fade(pour(4.2), 0.4, 0.4), 38.95, 0.045); place(bell(1318), 42.42, 0.03)
for k in range(3): place(thud(100, 0.15), 42.55 + k * 0.28, 0.05)
place(engine(1.75), 43.42, 0.1); place(slide(392, 392, 0.12) + slide(494, 494, 0.12), 43.75, 0.02)
place(pour(1.15), 45.58, 0.07); place(clink(), 46.78, 0.035); place(noise(0.12, 300, 1400) * bump(0.12), 47.2, 0.05); place(slide(420, 210, 0.3), 47.42, 0.03)
place(pour(0.6), 48.45, 0.06); place(slide(660, 130, 0.7), 49.45, 0.045); place(paper(0.5), 49.5, 0.035); place(thud(75), 50.05, 0.05)
place(clink(1900), 50.6, 0.02); place(noise(1.1, 250, 1100) * bump(1.1), 51.0, 0.03)
place(engine(0.85, 52), 52.15, 0.08); place(noise(0.35, 1500, 4200) * np.exp(-seg(0.35) * 7), 52.85, 0.03); place(thud(70, 0.35), 52.95, 0.06)
place(knock(360), 53.76, 0.09); place(creak(0.45, 210), 53.8, 0.045); place(clink(2100), 54.05, 0.03); place(clink(2500), 54.12, 0.02)
for k in (0, 0.24, 0.48): place(sniff(), 55.0 + k, 0.06)
place(thud(120, 0.2), 55.6, 0.05); place(bell(740), 57.62, 0.045)
for x in (21.56, 29.5, 38.8, 43.46, 52.14): place(whoosh(0.36, 300, 3600), x - 0.2, 0.08)
# places: lake lapping, wind, a warm room
amb = np.zeros(N, np.float32); lap = norm(band(rng.standard_normal(N), 180, 900)) * (0.45 + 0.35 * np.sin(2 * np.pi * 0.37 * t) + 0.2 * np.sin(2 * np.pi * 0.61 * t)); wind = norm(band(rng.standard_normal(N), 90, 500)); deep = norm(band(rng.standard_normal(N), 40, 260))
def on(a, b, x, g):
    e = np.clip((t - a) / 0.15, 0, 1) * np.clip((b - t) / 0.15, 0, 1); amb[:] += g * x * e
on(-1, 4.3, lap, 0.035); on(4.45, 11.7, wind, 0.018); on(11.8, 22.4, lap, 0.035); on(22.35, 23.25, deep, 0.1); on(23.2, 32.0, lap, 0.03); on(32.0, 36.5, deep, 0.09); on(36.4, 38.7, lap, 0.03); on(45.2, 52.1, deep, 0.03); on(52.1, 60, wind, 0.022)
# music: sneaky pizzicato in D minor with a soft low tuba-like note and brushed offbeats; stops for the punch lines
bed = np.zeros(N, np.float32); beat = 60 / 112
def pizz(f, T=0.5): u = seg(T); return (np.sin(2 * np.pi * f * u) + 0.5 * np.sin(4 * np.pi * f * u) * np.exp(-u * 8) + 0.22 * np.sin(6 * np.pi * f * u) * np.exp(-u * 14)) * np.exp(-u * 9) * np.minimum(1, u / 0.003)
def put(x, t0, g):
    i = int(t0 * sr); j = min(N, i + len(x));
    if i < N: bed[i:j] += g * x[:j - i]
m = lambda k: 440 * 2 ** ((k - 69) / 12); chords = [(38, 62, 65, 69), (38, 62, 65, 70), (43, 62, 67, 70), (45, 61, 64, 69)]; tune = [74, None, 77, 76, 74, None, 69, None, 70, None, 74, 72, 69, None, None, None]
for n in range(int(L / beat)):
    c = chords[(n // 8) % 4]; T0 = n * beat; put(pizz(m(c[0] + (7 if n % 4 == 2 else 0)), 0.7), T0, 0.9) if n % 2 == 0 else [put(pizz(m(k), 0.3), T0, 0.28) for k in c[1:]]
    k = tune[n % 16]; (n // 16) % 2 and k and put(pizz(m(k), 0.5), T0, 0.5); put(noise(0.06, 3000, 9000) * np.exp(-seg(0.06) * 60), T0 + beat / 2, 0.08)
bed = norm(bed); lev = np.interp(t, [0, 0.4, 18.4, 18.55, 19.2, 19.3, 26.4, 26.5, 27.2, 27.35, 28.3, 28.4, 36.4, 36.5, 37.7, 37.8, 47.3, 47.4, 47.95, 48.0, 49.35, 49.5, 50.3, 50.4, 55.4, 55.5, 57.5, 58.2], [0, 1, 1, 0.1, 0.1, 1, 1, 0.15, 0.15, 0.8, 0.8, 1.1, 1.1, 0.1, 0.1, 1, 1, 0.1, 0.1, 1, 1, 0.1, 0.1, 0.8, 0.8, 0.05, 0.05, 0])
out = voice + fx * 0.9 + amb + 0.075 * bed * lev * duck
print("peak", np.abs(out).max(), "voice rms", np.sqrt((voice ** 2).mean()), "fx rms", np.sqrt((fx ** 2).mean()), "music rms", np.sqrt(((0.075 * bed * lev * duck) ** 2).mean()))
out *= 0.9 / np.abs(out).max()
with wave.open(OUT, "w") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
