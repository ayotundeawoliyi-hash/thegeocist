"""Sound of the letters Short: the voice, quiet sounds on the actions, a fire, a clock, bells, and a very soft tune of our own.
python3 -I sound.py VOICE.wav OUT.wav   (48 kHz)"""
import sys, subprocess, wave, tempfile, os, numpy as np
from scipy.signal import butter, sosfilt
SR, PACE, END = 48000, 1.0, 62.6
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
def knock(f=170): return env(bp(ns(.2), 120, 900), .001, .02) + thud(f, .05)[:int(SR * .2)]
def paper(d=.3): return bp(ns(d), 2200, 9000) * np.sin(np.pi * np.linspace(0, 1, int(SR * d))) * (.5 + .5 * (bp(ns(d), 10, 60) > 0))
def bell(f, d=2.6): t = T(d); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / (d * .42 / k ** .6)) for k, a in [(.5, .6), (1, 1), (1.19, .5), (1.5, .35), (2, .6), (2.74, .25), (3.76, .15)])
def fire(d):
    x = .22 * bp(ns(d), 70, 420)
    for i in R.integers(0, len(x) - 3000, int(d * 13)): x[i:i+2400] += env(bp(ns(.05), 900, 6500), .0004, .003 + .004 * R.random()) * R.random() ** 2 * .5
    return x
def people(d):      # a small crowd, far away: many voices, no words
    t = T(d); x = np.zeros(len(t))
    for k in range(16):
        f = 170 + 210 * R.random(); v = np.sin(2 * np.pi * np.cumsum(f * (1 + .14 * np.sin(2 * np.pi * (1.5 + 2 * R.random()) * t + 6 * R.random()))) / SR); v = np.sign(v) * np.abs(v) ** .5; g = np.clip(np.sin(2 * np.pi * (2.4 + 2.6 * R.random()) * t + 6 * R.random()), 0, 1) ** .7
        c = 500 + 900 * R.random(); x += bp(v * g, c * .7, c * 1.6)
    return x
def pen(d): t = T(d); return bp(ns(d), 2600, 8000) * np.clip(np.sin(2 * np.pi * 4.7 * t) + .3 * np.sin(2 * np.pi * 11 * t), 0, 1)
HOUSE = [(0, 4.0), (8.29, 9.96), (16.06, 21.04), (29.74, 39.41), (41.86, 44.07), (46.68, 48.89), (51.48, END)]; LANE = [(4.0, 8.29), (9.96, 16.06)]
# ---- beds: fire and the slow clock indoors, a breath of air and birds in the lane, wind in the snow
for a, b in HOUSE: bed(a, b, fire(b - a + .1), -39 if a not in (8.29,) else -44, -.25)
for a, b in HOUSE:
    k = a + .2
    while k < b - .1: put(k, click(1500 if int(k) % 2 else 1150, .007), -45, -.3); k += 1.0
bed(21.04, 25.78, fire(4.9), -43, -.2); bed(44.07, 46.68, fire(2.8), -42, -.2)
for a, b in LANE: bed(a, b, air(b - a + .1), -46)
for t, f, p in [(4.3, 3300, -.4), (4.45, 3700, -.4), (5.6, 3500, .5), (6.4, 3100, .5), (10.3, 3600, .3), (10.44, 3900, .3), (12.9, 3400, -.5), (14.75, 3800, -.4), (15.6, 3300, .4)]: put(t, bird(f), -43, p)
bed(27.6, 29.74, air(2.3, 200, 900), -39); bed(30.85, 37.45, air(6.75, 200, 900), -43)
for a, b in [(39.41, 41.86), (48.89, 51.48)]: bed(a, b, air(b - a + .1, 80, 380), -40)
for t in (39.75, 40.9, 49.6, 50.9): put(t, thud(38, .3), -37, .4)                              # far away guns
# ---- the opening: he turns; three letters through the brass slot; he runs in
for t in (.3, .5): put(t, step(.6), -33)
for t in (2.24, 2.62, 3.0): put(t, click(2300, .02), -30, .1); put(t + .02, paper(.2), -31, .1)
for t in (2.93, 3.3): put(t, env(bp(ns(.1), 900, 5000), .001, .012), -33, .1)
for t in (2.58, 2.74, 2.9, 3.06): put(t, step(), -31, -.4)
put(3.4, paper(.18), -30, -.2)
# ---- the lane; the mayor
put(4.05, bell(392), -40, .1)
for t in (4.5, 4.72, 4.94, 5.16, 5.38, 5.6): put(t, step(.8), -34, .1)
for t in (6.1, 6.36, 6.62, 6.86): put(t, step(), -29, .1)
for t in (7.11, 7.32, 7.54): put(t, knock(), -20, .25)
# ---- the postman, the letter, the hug
for t in (10.05, 10.32, 10.6, 10.88, 11.1): put(t, step(), -30)
put(11.62, paper(.22), -28, .2); put(12.33, paper(.4), -29); put(14.9, swish(.25, 700, 3000), -33)
# ---- writing, the plate, bed
put(16.1, pen(.85), -31); put(17.95, step(.6), -32); put(18.61, ring(2350, .11), -26, .1); put(18.61, thud(210, .03), -27, .1); put(20.15, paper(.35), -31)
put(21.06, paper(.3), -30); put(23.3, paper(.4), -28, .2)
# ---- the war ends: bells and people
for k in range(4): put(25.78 + k * .46, bell(440 if k % 2 else 523), -27, .1); put(25.9 + k * .52, bell(330), -31, -.1)
bed(25.78, 27.6, people(1.9), -29)
# ---- snow: boots, three knocks, he runs, the latch, the door
for t in (27.72, 28.02, 28.3, 28.56): put(t, env(bp(ns(.22), 700, 4200), .03, .05), -30, .1)
for t in (28.76, 28.98, 29.22): put(t, knock(150), -19, .2)
for t in (29.8, 29.96, 30.12, 30.28, 30.44): put(t, step(), -27, -.3 + (t - 29.8) * .6)
put(30.6, click(900, .03), -24, .2); put(30.66, fade(np.sin(2 * np.pi * np.cumsum(np.interp(T(.4), [0, .4], [240, 330])) / SR) * bp(ns(.4), 20, 90), .05, .12), -33, .1)
put(31.55, step(.6), -32); put(33.95, swish(.18, 900, 5000), -29); put(34.2, swish(.18, 900, 5000), -30); put(35.0, paper(.35), -29)
put(37.44, thud(95, .09), -26, .2); put(37.46, click(900, .03), -30, .2)
# ---- the shelter, the last letter
put(40.1, pen(1.6), -31); put(43.12, paper(.3), -27); put(44.1, paper(.4), -29); put(47.0, swish(.3, 1500, 5000), -36); put(48.95, pen(.8), -32); put(50.95, pen(.45), -32)
put(54.0, step(.4), -33)
# ---- the table
for t, f in [(59.5, 2350), (60.15, 2700), (60.85, 2500), (61.6, 2850)]: put(t, ring(f, .09), -34, .3 * (-1) ** int(t * 2))
# ---- a small tune of our own, as if from a music box and an old piano in the next room: sad in the minor, opening up at the end
def note(m, d=2.4, box=False): f = 440 * 2 ** ((m - 69) / 12); t = T(d); return (sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * s) for k, a, s in [(1, 1, 2.2), (3.01, .25, 6), (5.4, .12, 11)]) if box else sum(a * np.sin(2 * np.pi * f * k * 1.0004 ** (k * k) * t) * np.exp(-t * (1.1 + .5 * k)) for k, a in [(1, 1), (2, .42), (3, .2), (4, .09)])) * np.clip(t / .006, 0, 1) * np.clip((d - t) / .3, 0, 1)
def tune(a, b, chords, mel, db, beat=.62):
    t, i = a, 0
    while t < b - .3:
        c = chords[(i // 3) % len(chords)]; k = i % 3
        if k == 0: put(t, note(c[0] - 12, 2.8), db, -.15)
        else: put(t, sum(note(x, 1.8) for x in c[1:]), db - 5, .1)
        m = mel[i % len(mel)]
        if m: put(t, note(m, 2.6, True), db + 1, .2)
        t += beat; i += 1
Dm, Bb, F, C, Gm, A = (50, 57, 65), (46, 58, 65), (53, 60, 69), (48, 60, 67), (43, 58, 62), (45, 57, 64)
tune(0.1, 25.6, [Dm, Bb, F, C, Dm, Gm, A, A], [74, 0, 77, 76, 74, 0, 72, 0, 69, 72, 0, 0, 74, 0, 77, 82, 81, 0, 79, 76, 73, 74, 0, 0], -36)
tune(31.75, 44.0, [Dm, Bb, Gm, A], [69, 0, 74, 77, 0, 76, 74, 0, 70, 73, 0, 0], -37, .68)
tune(44.95, 62.3, [F, C, Dm, Bb, F, Bb, C, F], [81, 0, 84, 79, 0, 76, 77, 81, 0, 82, 0, 81, 84, 0, 81, 82, 79, 0, 76, 79, 84, 81, 0, 0], -34, .62)
# ---- voice on top, slowed with the picture
tmp = tempfile.mktemp(".wav"); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[1], "-af", f"loudnorm=I=-14.6:TP=-1.5:LRA=8,aresample={SR}", "-ac", "1", "-c:a", "pcm_s16le", tmp], check=True)
w = wave.open(tmp); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; os.remove(tmp); v = np.pad(v, (0, max(0, N - len(v))))[:N]
g = 10 ** (4 / 20); out = np.stack([v + L * g, v + Rr * g], 1); out = np.tanh(out * 1.02) / np.tanh(1.02) * .94 if np.abs(out).max() > .94 else out
out = out * .78   # -14 LUFS
f = wave.open(sys.argv[2], "wb"); f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(out, -1, 1) * 32767).astype("<i2").tobytes()); f.close()
