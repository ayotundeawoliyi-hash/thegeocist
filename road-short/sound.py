"""Sound of the stolen-road Short: the voice (slowed with the film), quiet sounds on the actions, a soft bed per place. No whooshes: every scene change is a plain cut.
python3 -I sound.py VOICE.wav OUT.wav   (VOICE = the joined narration on the script timeline, 48 kHz)"""
import sys, subprocess, wave, tempfile, os, numpy as np
from scipy.signal import butter, sosfilt
SR, PACE, END = 48000, 0.923, 1799 / 30
R = np.random.default_rng(4); N = int(SR * END); L = np.zeros(N); Rr = np.zeros(N)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo / (SR / 2), min(.99, hi / (SR / 2))], "band", output="sos"), x)
def ns(d): return R.standard_normal(int(SR * d))
def T(d): return np.arange(int(SR * d)) / SR
def env(x, a, d): t = np.arange(len(x)) / SR; return x * np.clip(t / a, 0, 1) * np.exp(-np.maximum(0, t - a) / d)
def unit(x): return x / (np.abs(x).max() + 1e-9)
def put(t, x, db, pan=0.0, film=False):
    i = int(SR * (t if film else t / PACE)); g = 10 ** (db / 20); x = unit(x) * g; n = min(len(x), N - i)
    if n > 0 and i >= 0: L[i:i+n] += x[:n] * min(1, 1 - pan); Rr[i:i+n] += x[:n] * min(1, 1 + pan)
def fade(x, a=.05, b=.05): n, m = int(SR * a), int(SR * b); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def bed(a, b, x, db, pan=0): put(a, fade(x[:int(SR * (b - a) / PACE)], .04, .04), db, pan)
def step(hard=1.0): return env(bp(ns(.12), 90, 420), .002, .022) + .5 * hard * env(bp(ns(.12), 1500, 5200), .001, .010)
def click(f=2600, d=.012): t = T(.09); return env(np.sin(2 * np.pi * f * t) + .6 * ns(.09), .0005, d)
def thud(f=70, d=.12): t = T(.6); return env(np.sin(2 * np.pi * f * t * (1 + .5 * np.exp(-t * 30))), .003, d) + .25 * env(bp(ns(.6), 100, 800), .002, d * .4)
def ring(f, d): t = T(1.6); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / (d / k)) for k, a in [(1, 1), (2.76, .5), (5.4, .25)])
def swish(d=.2, lo=1800, hi=7000): return bp(ns(d), lo, hi) * np.sin(np.pi * np.linspace(0, 1, int(SR * d))) ** 1.5
def motor(d, f, r=.25): t = T(d); p = 2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * 1.3 * t)) * np.ones_like(t)) / SR; return sum(np.sin(p * k) / k for k in (1, 2, 3, 4, 6)) + r * bp(ns(d), 80, 900)
def bird(f, d=.11): t = T(d); return np.sin(2 * np.pi * np.cumsum(f + 900 * np.sin(2 * np.pi * 14 * t)) / SR) * np.sin(np.pi * t / d) ** 2
def crickets(d): t = T(d); return np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 26 * t) > .1) * (np.sin(2 * np.pi * 1.7 * t) > -.2)
def air(d, lo=150, hi=1200): t = T(d); return bp(ns(d), lo, hi) * (1 + .3 * np.sin(2 * np.pi * .21 * t))
# ---- beds
for a, b in [(0, 10.9), (11.9, 14.5), (42.6, 55.35)]: bed(a, b, air((b - a) / PACE + .1), -45)
for a, b in [(14.5, 22.15), (23.2, 28.5)]: bed(a, b, air((b - a) / PACE + .1, 100, 700), -46); bed(a, b, crickets((b - a) / PACE + .1), -47, .3)
bed(10.9, 11.9, air(1.3, 90, 500), -46); bed(28.5, 36.18, air(8.5, 90, 600), -47); bed(36.18, 42.6, air(7.2, 200, 2400), -42)
for t, f, p in [(.6, 3300, -.4), (.76, 3700, -.4), (2.9, 3500, .5), (3.05, 3100, .5), (5.0, 3600, .3), (12.3, 3400, -.5), (12.46, 3800, -.5), (13.9, 3300, .4), (37.6, 2900, .5), (37.8, 3300, .5), (43.0, 3500, -.4), (43.2, 3900, -.4), (52.2, 3400, .4)]: put(t, bird(f), -40, p)
# ---- opening, Monday, Wednesday, Friday
for t in (.22, .56, .9, 1.2): put(t, step(), -30)
put(1.62, step(.4), -29); put(2.6, step(), -31); put(2.9, step(), -31)
put(2.55, ring(330, .9), -36, .2); put(3.35, ring(330, .9), -37, .2)                      # church clock
for k in range(4): put(4.12 + k * .185, swish(.17), -30, .2 if k % 2 else -.1)             # broom
put(4.76, thud(110, .05), -31); put(4.8, swish(.12, 900, 4000), -34)
for t in (5.62, 5.92, 6.2): put(t, step(), -29)
put(6.34, swish(.16, 500, 2600), -31); put(6.62, swish(.45, 2500, 9000), -36); put(7.06, env(bp(ns(.1), 1200, 6000), .001, .012), -36)   # paper falls and lands
for t in (7.0, 7.12, 7.95, 8.12): put(t, step(), -28)
put(8.34, click(1900, .02), -30, .2); put(8.36, ring(1250, .12), -39, .2)                   # receiver off the hook
for k in range(3): put(8.55 + k * .16, sum(click(700, .006) for _ in range(1)) , -36, .2)   # dial
# ---- the station: clock, small voice in the receiver, hook
for k in range(3): put(10.98 + k * .46, click(1500 if k % 2 else 1150, .008), -31, .1)
b = bp(ns(.42), 500, 2600) * (np.sin(2 * np.pi * 9 * T(.42)) > -.2) * (.6 + .4 * np.sin(2 * np.pi * 190 * T(.42))); put(10.9, fade(b, .01, .03), -36, -.3)
put(11.3, click(900, .03) + .5 * click(2400, .02)[:len(click())], -23, -.1); put(11.31, ring(1420, .35), -33, -.1); put(11.62, env(bp(ns(.2), 500, 3000), .02, .05), -36, .3)
put(12.5, thud(160, .04), -34, .2); put(13.3, thud(160, .04), -34, .2)                      # cane
# ---- night
put(15.3, swish(.4, 1500, 8000), -33, -.4); put(15.9, swish(.22, 1500, 8000), -36, -.4)
d = 5.8; m = motor(d, 41) * np.interp(T(d), [0, 1.6, d], [.25, 1, .7]); put(16.4, fade(m, .5, .4), -33); put(16.9, fade(bp(ns(4.6), 60, 260), .8, .6), -34)
put(18.6, env(bp(ns(.5), 2500, 9000), .01, .11), -34, .3)                                   # air brake
for t in (20.6, 21.2, 21.7): put(t, fade(np.sin(2 * np.pi * np.cumsum(420 + 60 * np.sin(2 * np.pi * 3 * T(.35))) / SR) * (1 + .5 * bp(ns(.35), 300, 1500)), .05, .1), -42, .2)
put(20.62, thud(48, .22), -25); put(20.66, env(bp(ns(.8), 300, 3500), .01, .2), -33)
put(22.5, sum(np.pad(click(1500 + 500 * k, .012), (int(SR * .012 * k), int(SR * .012 * (4 - k)))) for k in range(4)), -25); put(22.5, thud(130, .04), -30)   # chocolate snaps
put(23.72, swish(.42, 1500, 8500), -27, -.4); put(24.1, thud(80, .08), -26, -.3); put(24.12, step(), -27, -.3)
for t in (24.3, 24.6, 27.0, 27.25, 27.5): put(t, step(), -30, -.2)
for t in (25.76, 25.9, 26.02): put(t, click(1200, .008), -32, .1)
d = 4.8; put(23.2, fade(motor(d, 38), .1, .3), -40); put(27.8, thud(55, .2), -26); put(27.85, fade(bp(ns(.7), 200, 1400), .1, .2), -33)
# ---- under the road, the lorry
for t in (31.7, 32.15, 32.62, 33.1): put(t, thud(88, .07), -27, .2)
put(34.0, fade(bp(ns(.5), 250, 1500), .08, .15), -31); put(34.2, thud(60, .12), -28); put(34.75, ring(2100, .3), -33, .3); put(34.82, ring(2650, .3), -34, .3); put(35.4, thud(88, .07), -29)
put(36.2, fade(motor(7.0, 46) * np.interp(T(7.0), [0, 2.5, 7], [1, .75, .4]), .05, .4), -35)
# ---- morning: the car sinks, the getaway, the brakes, the last line
put(42.7, fade(motor(2.2, 58), .1, .3), -36); 
for k in range(6): f = 1.0 - k * .06; put(44.55 + k * .24, env(bp(ns(.2), 180 * f, 900 * f), .02, .05), -29, .1 * (-1) ** k)
put(44.9, fade(np.sin(2 * np.pi * np.cumsum(np.linspace(160, 70, int(SR * 1.1))) / SR) * .6 + bp(ns(1.1), 90, 500)[:int(SR * 1.1)], .1, .3), -31)
put(47.9, thud(120, .06), -27, .2); put(48.2, click(700, .03), -28, .2)
d = 1.7; f = np.interp(T(d), [0, .25, .5, 1.7], [48, 95, 70, 150]); put(48.6, fade(sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k for k in (1, 2, 3, 4)) + .3 * bp(ns(d), 100, 1500), .04, .25), -27, .1); put(48.95, fade(bp(ns(.45), 1400, 3200), .03, .2), -31)
d = .75; t = T(d); put(51.05, fade(np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, .75], [1080, 820])) / SR + 1.5 * np.sin(2 * np.pi * 61 * t)) + .4 * bp(ns(d), 900, 3000), .02, .12), -27); put(51.8, thud(70, .1), -28)
for k, t in enumerate((51.95, 52.12, 52.4)): put(t, env(bp(ns(.1), 900, 5000), .001, .012), -34, .2)
for t in (52.4, 52.75): put(t, step(), -29, -.2)
# ---- voice on top, slowed with the picture
tmp = tempfile.mktemp(".wav"); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[1], "-af", f"atempo={PACE},loudnorm=I=-14.6:TP=-1.5:LRA=8,aresample={SR}", "-ac", "1", "-c:a", "pcm_s16le", tmp], check=True)
w = wave.open(tmp); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; os.remove(tmp); v = np.pad(v, (0, max(0, N - len(v))))[:N]
g = 10 ** (4 / 20); out = np.stack([v + L * g, v + Rr * g], 1); out = np.tanh(out * 1.02) / np.tanh(1.02) * .94 if np.abs(out).max() > .94 else out
out = out * .78   # -14 LUFS
f = wave.open(sys.argv[2], "wb"); f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(out, -1, 1) * 32767).astype("<i2").tobytes()); f.close()
