# Winter short sound: Puck's voice on top, quiet wind, a few soft SFX at real actions, a gentle music bed ducked under the voice.
import numpy as np, wave, subprocess, os
from numpy.fft import rfft, irfft, rfftfreq
D = os.path.dirname(os.path.abspath(__file__)); SP = os.path.dirname(os.path.dirname(D))
sr = 48000; L = 1633 / 30; N = int(sr * L); t = np.arange(N) / sr; rng = np.random.default_rng(7)
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"{SP}/winter/voice_raw.wav", "-f", "s16le", "-ac", "1", "-ar", str(sr), "-"], capture_output=True).stdout
v = np.frombuffer(raw, np.int16).astype(np.float32) / 32768; voice = np.zeros(N, np.float32); voice[:min(N, len(v))] = v[:N]
voice *= 0.5 / (np.abs(voice).max() + 1e-9)
def band(x, lo, hi):
    s = rfft(x); f = rfftfreq(len(x), 1 / sr); s[(f < lo) | (f > hi)] = 0; return irfft(s, len(x)).astype(np.float32)
def norm(x): return x / (np.abs(x).max() + 1e-9)
# voice envelope for ducking (smoothed rms)
win = int(sr * 0.25); cs = np.concatenate([[0], np.cumsum(voice.astype(np.float64) ** 2)]); idx = np.clip(np.arange(N) + win // 2, 0, N); lo = np.clip(np.arange(N) - win // 2, 0, N); env = np.sqrt((cs[idx] - cs[lo]) / win).astype(np.float32); env = norm(env)
duck = 1 - 0.55 * np.clip(env * 3, 0, 1)
# wind: low band noise, slow gusts; fades out when spring comes (49 s)
wind = norm(band(rng.standard_normal(N), 80, 900)); gust = 0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t + 1) * np.sin(2 * np.pi * 0.047 * t)
spring = np.clip((49.3 - t) / 1.2, 0, 1); wind_lvl = 0.035 * gust * spring * (1 + 0.8 * np.clip((1.8 - t) / 1.8, 0, 1))
out = voice.copy(); out += wind * wind_lvl
def place(x, t0, g):
    i = int(t0 * sr); j = min(N, i + len(x)); out[i:j] += g * x[: j - i]
def seg(T): return np.arange(int(sr * T)) / sr
# air-chuck hiss (Ron fills the tire, "Air fill")
u = seg(0.9); h = norm(band(rng.standard_normal(len(u)), 2500, 9000)) * np.clip(u / 0.03, 0, 1) * np.clip((0.9 - u) / 0.25, 0, 1); place(h, 14.15, 0.05)
# soft dash chime when the warning lights come on
u = seg(0.8); ch = (np.sin(2 * np.pi * 1318 * u) + 0.5 * np.sin(2 * np.pi * 1976 * u)) * np.exp(-u * 6); place(norm(ch), 7.3, 0.05)
# cash register ding on "twenty dollars"
u = seg(0.6); ding = (np.sin(2 * np.pi * 2093 * u) + 0.4 * np.sin(2 * np.pi * 3136 * u)) * np.exp(-u * 7); place(norm(ding), 15.2, 0.045)
# cruiser door: latch click then a short creak as it swings (shot 14)
u = seg(0.05); place(norm(band(rng.standard_normal(len(u)), 1500, 6000)) * np.exp(-u * 90), 24.55, 0.08)
u = seg(0.35); cr = np.sin(2 * np.pi * (220 * u + 140 * u ** 2)) * np.clip(u / 0.05, 0, 1) * np.exp(-u * 5) * (1 + 0.3 * np.sin(2 * np.pi * 31 * u)); place(norm(cr), 24.6, 0.03)
# snow crunches: Dale's feet hitting the snow, the snow pile burst
def crunch():
    u = seg(0.16); return norm(band(rng.standard_normal(len(u)), 300, 4000)) * np.exp(-u * 26) * (0.6 + 0.4 * (rng.random(len(u)) > 0.7))
for t0 in (25.05, 25.35, 25.7): place(crunch(), t0, 0.07)
u = seg(0.5); place(norm(band(rng.standard_normal(len(u)), 150, 2500)) * np.exp(-u * 8), 26.35, 0.09)
# spring birds (49.5 s on): a few soft chirps
for k in range(9):
    u = seg(0.12); f0 = 3200 + 900 * rng.random(); c = np.sin(2 * np.pi * (f0 * u + 9000 * u ** 2)) * np.sin(np.pi * u / 0.12); place(c, 49.6 + k * 0.42 + 0.15 * rng.random(), 0.02)
# music bed: soft plucked chords (C Am F G), 96 bpm, ducked under the voice
bed = np.zeros(N, np.float32); beat = 60 / 96
chords = [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]]
n = 0
while n * beat < L:
    c = chords[(n // 4) % 4]; f = c[n % 3] * (2 if n % 4 == 3 else 1); i = int(n * beat * sr); u = seg(1.2); m = min(len(u), N - i)
    p = (np.sin(2 * np.pi * f * u) + 0.3 * np.sin(4 * np.pi * f * u)) * np.exp(-u * 3.5) * np.clip(u / 0.005, 0, 1)
    bed[i:i + m] += p[:m]
    if n % 4 == 0: q = np.sin(2 * np.pi * c[0] / 2 * u) * np.exp(-u * 1.5); bed[i:i + m] += 0.6 * q[:m]
    n += 1
bed = norm(bed) * np.clip(t / 1.0, 0, 1) * np.clip((L - t) / 1.5, 0, 1)
out += 0.06 * bed * duck
out = out / (np.abs(out).max() + 1e-9) * 0.9
with wave.open(f"{D}/mix.wav", "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
print("mix ok", round(L, 2), "s")
