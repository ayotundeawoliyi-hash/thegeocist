"""Sound of the Santa Claus ship Short: the voice, quiet sounds on the actions, sea and ship, and a soft tune of our own. All made here.
python3 -I sound.py VOICE.wav OUT.wav   (48 kHz)"""
import sys, subprocess, wave, tempfile, os, numpy as np
from scipy.signal import butter, sosfilt
SR, PACE, END = 48000, 1.0, 63.5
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
# ---- places: what you hear when you are there
def sea(d): t = T(d); return bp(ns(d), 120, 1500) * (.45 + .55 * np.sin(2 * np.pi * .17 * t + 1) ** 2)
def gull(d=.5, f=1500): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + .28 * np.sin(np.pi * t / d) - .2 * t / d) + 90 * np.sin(2 * np.pi * 28 * t)) / SR) * np.sin(np.pi * t / d) ** 1.4
def creak(d=.7, f=170): t = T(d); return bp(np.sign(np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, d * .5, d], [f, f * 1.35, f * .9])) / SR)) * (.4 + ns(d) * .2), 200, 1900) * np.sin(np.pi * t / d) ** 2
def bark(f=520, d=.13):
    t = T(d + .05); q = np.interp(t, [0, .03, d], [f, f * 1.55, f * .8]); x = sum(np.sin(2 * np.pi * k * np.cumsum(q) / SR) / k ** .7 for k in range(1, 8)); return bp(x + .5 * ns(d + .05), 380, 4200) * np.clip(t / .006, 0, 1) * np.clip((d - t) / .06, 0, 1)
def whine(d=.4, f=900): t = T(d); return (np.sin(2 * np.pi * np.cumsum(f * (1 + .35 * np.sin(np.pi * t / d))) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f * (1 + .35 * np.sin(np.pi * t / d))) / SR)) * np.sin(np.pi * t / d) ** 1.2
def crunch(d=.12): x = np.zeros(int(SR * d)); [x.__setitem__(slice(i, i + 700), x[i:i+700] + env(bp(ns(.0147), 900, 7000), .0004, .003)[:700][:len(x[i:i+700])] * R.random()) for i in R.integers(0, len(x) - 720, 22)]; return x
def paw(): return env(bp(ns(.06), 700, 4200), .001, .006)
def horn(d=1.5, f=92): t = T(d); return bp(sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 9)), 60, 1200) * np.clip(t / .12, 0, 1) * np.clip((d - t) / .5, 0, 1)
def cloth(d=.35): return bp(ns(d), 500, 3400) * np.sin(np.pi * np.linspace(0, 1, int(SR * d))) ** 1.2
QUAY = [(0, 6.95), (35.0, 48.72)]; DECK = [(19.68, 24.42), (25.86, 26.92)]; HOLD = [(10.1, 16.34), (24.42, 25.86), (26.92, 28.88)]; CAB = [(28.88, 35.0)]; GIRL = [(16.34, 19.68), (55.32, END)]; BOY = [(48.72, 54.55)]
for a, b in QUAY: bed(a, b, sea(b - a + .1), -42)
for a, b in DECK: bed(a, b, sea(b - a + .1), -39); bed(a, b, air(b - a + .1, 300, 1400), -46)
for a, b in HOLD: bed(a, b, air(b - a + .1, 45, 260), -37)
for a, b in CAB: bed(a, b, air(b - a + .1, 50, 300), -40)
bed(6.95, 9.1, air(2.3, 250, 1300), -45); bed(9.1, 10.1, sea(1.2), -33); bed(54.55, 55.32, air(.9, 200, 900), -40)
for a, b in GIRL + BOY: bed(a, b, air(b - a + .1, 80, 420), -46)
for t, f, p in [(.35, 1500, .4), (2.2, 1700, .6), (5.2, 1400, .5), (6.2, 1650, .3), (9.3, 1500, -.4), (20.2, 1550, -.5), (24.0, 1700, .5), (35.3, 1500, .3), (38.9, 1450, .5), (43.2, 1600, -.4)]: put(t, gull(.42, f), -41, p)
for t, f in [(10.4, 150), (13.0, 130), (15.9, 170), (27.4, 140), (29.6, 160), (32.2, 130), (34.6, 150)]: put(t, creak(.8, f), -40, .3)
def go(t, a, b, r): Ld = b - a; u = min(Ld, max(0, t - a)); top = 1 / (Ld - r); return top * u * u / (2 * r) if u < r else (1 - top * (Ld - u) ** 2 / (2 * r) if u > Ld - r else top * (u - r / 2))
def lap(d):             # small waves against stone
    x = .35 * bp(ns(d), 180, 900)
    for t in np.arange(R.random() * .3, d - .4, .42): g = bp(ns(.34), 260, 2100) * np.sin(np.pi * np.linspace(0, 1, int(SR * .34))) ** 2 * (.5 + R.random()); i = int(SR * (t + .05 * R.random())); x[i:i+len(g)] += g[:len(x) - i]
    return x
def low(d): t = T(d); return np.sin(2 * np.pi * np.cumsum(np.linspace(38, 52, len(t))) / SR) * np.sin(np.pi * t / d) ** 2 + .4 * bp(ns(d), 30, 90) * np.sin(np.pi * t / d) ** 2
def chug(d): t = T(d); return bp(ns(d), 60, 420) * np.clip(np.sin(2 * np.pi * 3.1 * t), 0, 1) ** 2
def flap(): return bp(ns(.16), 220, 1700) * np.sin(np.pi * np.linspace(0, 1, int(SR * .16))) ** .7
def pawl(): return env(bp(ns(.06), 900, 5200), .0005, .006) + .5 * ring(1150, .05)[:int(SR * .06)]
def walk(a, b, dist, t0, t1, ramp, step_len, x, db, p0, p1=None, off=0):   # a boot lands each half cycle of the walk that is seen
    prev = None
    for k in range(int(a * 240), int(b * 240)):
        t = k / 240; c = int(np.floor((dist * go(t, t0, t1, ramp) / step_len + off) * 2))
        if prev is not None and c != prev: put(t, x(), db, p0 + ((p1 if p1 is not None else p0) - p0) * (t - a) / (b - a))
        prev = c
STEP = .696
k = 29.1
while k < 35: put(k, click(1400 if int(k) % 2 else 1100, .007), -44, .3); k += 1.0
# ---- the quay: ropes and the net; the barking box
for p in (-.7, .7): bed(0, 6.95, lap(7.0), -36, p)
bed(0, 4.45, chug(4.5) * np.linspace(.4, 1, int(SR * 4.5)), -42, .55); put(.1, horn(1.3), -31, .4); put(1.0, low(1.8), -26)
put(.25, thud(58, .16), -21, .05); put(.27, creak(.55, 120), -27, .05); put(.42, knock(210), -28, .1); put(.54, knock(260), -32, .1); put(1.15, creak(.7, 130), -33, .15); put(1.9, creak(.7, 150), -36, .15)
for t in np.arange(.62, 2.45, .3): put(t, pawl(), -36 - 3 * t, .15)
for t in (1.05, 1.32, 1.7, 1.93, 2.24): put(t, flap(), -40, .35)
walk(0, 2.3, 1.68, -.6, 3.4, .32, STEP, lambda: step(1.2), -30, -.35); walk(2.3, 3.4, 2.5, 2.3, 3.4, .3, STEP * 1.02, lambda: step(1.2), -27, -.5, -.2)
put(2.45, swish(.75, 300, 2200), -33, 0)      # the camera comes down to the box
for t in (3.5, 3.76, 4.1): put(t, bark(500 + 40 * (t == 3.76)), -20); put(t + .17, knock(140), -22); put(t + .17, ring(1700, .05), -38, .1)
put(3.2, knock(210), -30); put(3.34, knock(230), -30); put(3.6, step(.8), -31, -.3)
# ---- the street in the snow; the ship leaves
walk(6.95, 7.75, .62, 6.5, 7.75, .22, STEP * .8, lambda: env(bp(ns(.2), 700, 4200), .03, .05), -33, -.1); walk(6.95, 8.7, 2.08, 6.4, 8.7, .22, STEP * .78, lambda: env(bp(ns(.2), 700, 4200), .03, .05), -38, .5, .2)
put(7.72, thud(130, .05), -30, .2); put(8.44, knock(150), -25); put(8.64, cloth(.18), -36); put(9.15, horn(.95, 110), -30)
# ---- the hold: his boots, a lantern, a noise
walk(10.1, 11.5, 2.35, 9.7, 11.5, .35, STEP, lambda: step(1), -28, -.3, .1); walk(12.35, 13.25, .42, 12.35, 13.25, .22, STEP, lambda: step(.7), -33, 0)
for t in (10.35, 10.93, 11.55): put(t, ring(1900, .04), -42, .2)
for t in (11.49, 11.6): put(t, knock(190), -22, .3)
for t in (12.42, 12.6, 12.79, 13.0, 13.2): put(t, knock(200 + 30 * R.random()), -28, .2)
put(13.28, ring(1500, .05), -38, -.2); put(13.68, creak(.55, 260), -29, .1); put(14.2, knock(120), -29, .1)
put(14.53, bark(560, .1), -24, .1); put(14.56, crunch(.2), -33); put(15.1, whine(.3, 1000), -34, .1); put(15.75, paper(.3), -29)
# ---- the girl writes
put(16.05, paper(.4), -33); put(16.4, pen(.55), -31); put(17.0, click(2100, .006), -40, .1); put(17.2, paper(.3), -34, -.1); put(17.98, cloth(.3), -34); put(18.3, whine(.32, 950), -36, -.2)
# ---- deck: they bring him, the captain turns, they hide him
walk(19.68, 20.37, 2.95, 17.12, 20.37, .22, STEP, lambda: step(.9), -30, -.3, -.1); walk(19.68, 20.57, 2.75, 17.17, 20.57, .22, STEP, lambda: step(.8), -34, -.5, -.3, .3); put(20.62, paper(.12), -38, -.4)
put(20.65, cloth(.3), -33, .2); put(21.62, swish(.16, 700, 4000), -31, .2); put(20.62, whine(.25, 1100), -35, -.1)
put(22.65, step(.7), -31, -.3); put(22.95, step(.7), -31, -.3); put(23.36, cloth(.2), -32); put(23.88, knock(180), -24, 0)
# ---- cookies, the boot, the bears
for t in (24.72, 25.02, 25.28, 25.5, 25.7): put(t, crunch(.11), -24)
put(24.6, ring(1500, .05), -38)
for i in range(9): put(25.9 + i * .115, paw(), -29, -.2 + i * .05)
for i in range(3): put(25.98 + i * .249, step(1), -29, -.4 + i * .1)
put(27.4, fade(bp(ns(.7), 200, 1100), .3, .3), -37); put(28.2, fade(bp(ns(.6), 250, 1500), .25, .3), -38)
# ---- the cabin: hat, map, he looks round and says nothing
for t in (29.0, 29.35, 29.7): put(t, step(.9), -30, .1)
put(30.72, cloth(.25), -31); put(31.85, paper(.35), -30); put(34.6, paw(), -34, .3); put(34.78, paw(), -34, .3); put(34.95, paw(), -34, .3)
# ---- England: the children
bed(35.0, 38.3, people(3.5), -30); bed(38.22, 41.2, people(3.1), -39)
for i in range(9): put(35.05 + i * .17, step(.9), -33, -.4 + .1 * (i % 5))
for t in (36.9, 37.0, 37.35, 37.6): put(t, paper(.2), -31, .2 * (-1) ** int(t * 5))
put(35.1, horn(1.0, 92), -35, .5); put(40.0, paper(.18), -36)
put(41.45, creak(.3, 230), -32); put(41.78, crunch(.2), -29); put(41.95, knock(150), -30); put(42.1, knock(130), -30)
walk(42.62, 44.0, 2.55, 42.35, 44.0, .35, STEP, lambda: step(1.1), -26, .3, 0)
put(44.14, cloth(.4), -27); put(45.4, bark(560, .1), -21); put(45.44, cloth(.18), -32); put(45.95, whine(.3, 1050), -33); put(46.35, cloth(.25), -33)
for i in range(6): put(47.4 + i * .12, paw(), -37)
# ---- night
put(49.3, creak(.6, 120), -37, -.4); put(50.05, thud(60, .15), -38, .4)
for i in range(7): put(51.1 + i * .15, env(bp(ns(.1), 200, 1300), .01, .02), -35, -.4 + i * .06)
put(52.55, cloth(.3), -34); put(53.2, fade(bp(ns(.8), 200, 900), .3, .4), -39)
put(56.5, cloth(.25), -37); put(57.1, cloth(.25), -38); put(60.55, cloth(.3), -36); put(61.02, click(1800, .012), -25, .3)
put(9.55, swish(.5, 300, 1800), -36, 0); put(34.66, swish(.42, 300, 2000), -36, 0)
FXL, FXR = L.copy(), Rr.copy(); L[:] = 0; Rr[:] = 0
# ---- a small tune of our own on a music box and an old piano (the same tune)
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
# ---- one tune, dressed for each part of the story: strings, plucked strings, bells, piano and music box, all made here
def strings(m, d, swell=.5):   # five bows, a little apart, slow to speak
    f = 440 * 2 ** ((m - 69) / 12); t = T(d); vib = .0035 * np.sin(2 * np.pi * 5.1 * t) * np.clip(t / .8, 0, 1); x = sum(sum(np.sin(2 * np.pi * f * k * det * (t + np.cumsum(vib) / SR) + p + k) * k ** -1.35 * np.exp(-(f * k / 2600) ** 2) for k in range(1, 9)) for det, p in ((.9968, 0), (.9987, 1.3), (1, 2.1), (1.0014, 4), (1.0031, 5.2)))
    return x * np.clip(t / swell, 0, 1) ** 1.3 * np.clip((d - t) / .55, 0, 1)
def pizz(m): f = 440 * 2 ** ((m - 69) / 12); t = T(.7); return (sum(np.sin(2 * np.pi * f * k * t) / k ** 1.1 * np.exp(-t * (6.5 + 4.5 * k)) for k in range(1, 7)) + .05 * bp(ns(.7), 400, 2500) * np.exp(-t * 90)) * np.clip(t / .003, 0, 1)
MEL = [81, 0, 84, 79, 0, 76, 77, 0, 82, 79, 0, 76]; CH = [F, C, Bb, C]
def part(a, b, beat, chords, mel, piano=None, box=None, pad=None, pluck=None, bells=None, oct_=0, lead=None):
    n = int(round((b - a) / beat))
    for i in range(n):
        t = a + i * beat; c = chords[(i // 3) % len(chords)]; k = i % 3; m = mel[i % len(mel)]; left = b - t
        if piano is not None: put(t, note(c[0] - 12, 2.8) if k == 0 else sum(note(x, 1.8) for x in c[1:]), piano - 5 * (k > 0), -.15 + .25 * (k > 0))
        if pluck is not None: put(t, pizz(c[0]) if k == 0 else pizz(c[1 + (k - 1) % 2] + 12), pluck - 3 * (k > 0), -.25 + .2 * k)
        if pad is not None and k == 0: d = min(3 * beat + .55, left + .55); [put(t, strings(x + o, d, .35), pad - q, p) for x, o, q, p in ((c[0], 0, 0, -.3), (c[1], 12, 2, .3), (c[2], 0, 2, .1))]
        if m:
            if box is not None: put(t, note(m + oct_, 2.6, True), box, .2)
            if lead is not None: put(t, strings(m - 12, min(beat * 2 + .5, left + .5), .14), lead, 0)
            if bells is not None and k == 0: put(t, bell(440 * 2 ** ((m - 69) / 12), 2.2), bells, .35)
part(0.05, 4.4, .56, CH, MEL, piano=-34, box=-33, pad=-37, bells=-41)                                    # the great ship: everybody plays
part(4.53, 6.8, .56, [Dm, Bb], [74, 0, 77, 72, 0, 0], box=-34, pad=-43)                                  # the boy and the sea: thin
part(6.9, 9.9, .5, CH, MEL, piano=-38, box=-34, pluck=-35)                                               # children in America: light feet
put(10.2, strings(38, 2.6, 1.0), -39, -.2); put(10.9, note(74, 2.6, True), -42, .3); put(12.4, strings(37, 2.1, .7), -39, .2); put(13.2, note(70, 2.4, True), -43, .3)   # the dark hold: almost nothing
part(14.6, 19.55, .62, [F, Bb, C, F], [81, 0, 84, 82, 0, 81, 79, 0, 76, 77, 0, 0], box=-33, pad=-40, lead=-45)       # the puppy and the letter
part(19.8, 28.75, .45, [F, F, C, C, Bb, C], [77, 0, 81, 77, 0, 72, 76, 0, 79, 76, 0, 72, 74, 77, 82, 79, 0, 76], pluck=-32, box=-39)       # hide him! plucked and quick
for i, m in enumerate((50, 0, 53, 52, 0, 49, 50, 0, 57, 56, 0, 49)):                                                      # the clues: on tiptoe, then a stop
    if m: put(29.0 + i * .4, pizz(m), -31, -.2 + .05 * i); put(29.0 + i * .4, pizz(m - 12), -34, -.2)
put(33.85, note(73, 1.6, True), -39, .2)
part(35.02, 38.2, .42, CH, [81, 84, 81, 79, 84, 79, 82, 86, 82, 79, 0, 76], piano=-37, box=-34, pluck=-33, pad=-41, bells=-39)        # England: bells
for t, m in ((38.5, 77), (39.35, 74), (40.2, 70), (41.05, 69)): put(t, note(m - 12, 2.8), -33, 0); put(t, note(m - 24, 2.8), -38, -.1)         # one boy, one finger on the piano; then nothing at all
[put(44.1, strings(m, 1.75, 1.35), -36, p) for m, p in ((48, -.3), (60, .3), (67, .1), (72, 0))]                              # the coat opens: a held breath
part(45.42, 48.6, .53, [F, C, F], [81, 0, 84, 79, 0, 84, 81, 0, 0], piano=-31, box=-31, pad=-32, lead=-32, bells=-36)       # the tune comes back, all of it
for t, m in ((48.95, 69), (49.75, 74), (50.55, 70), (51.35, 69)): put(t, note(m - 12, 2.8), -36, 0)
part(52.3, 60.9, .717, [F, C, Dm, Bb, F, C, F], [81, 0, 84, 79, 0, 76, 77, 0, 81, 82, 0, 77, 84, 0, 81, 79, 0, 76, 77, 0, 0], box=-32, pad=-39, piano=-40)
put(61.55, note(77, 1.45, True), -31, .1); put(61.55, strings(53, 1.4, .3), -40, 0)                                      # the lamp is off: one last note
# the room the music stands in
ir = ns(1.6) * np.exp(-T(1.6) * 4.2); ir2 = ns(1.6) * np.exp(-T(1.6) * 4.2); ir, ir2 = (bp(x, 250, 4200) for x in (ir, ir2)); ir /= np.sqrt((ir ** 2).sum()); ir2 /= np.sqrt((ir2 ** 2).sum())
from scipy.signal import fftconvolve; mono = (L + Rr) / 2; L += .22 * fftconvolve(mono, ir)[:len(L)]; Rr += .22 * fftconvolve(mono, ir2)[:len(Rr)]
# ---- voice on top, slowed with the picture
tmp = tempfile.mktemp(".wav"); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[1], "-af", f"loudnorm=I=-14.6:TP=-1.5:LRA=8,aresample={SR}", "-ac", "1", "-c:a", "pcm_s16le", tmp], check=True)
w = wave.open(tmp); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; os.remove(tmp); v = np.pad(v, (0, max(0, N - len(v))))[:N]
g = 10 ** (9.5 / 20); h = 10 ** (9.5 / 20); e = np.convolve(np.abs(v), np.ones(4800) / 4800, 'same'); d = h * (1 - .34 * np.clip(e / .06, 0, 1)); mu = g * (1 - .3 * np.clip(e / .06, 0, 1)); out = np.stack([v + L * mu + FXL * d, v + Rr * mu + FXR * d], 1); out = np.tanh(out * 1.02) / np.tanh(1.02) * .94 if np.abs(out).max() > .94 else out
out = out * .735   # -14 LUFS
if len(sys.argv) > 3: st = np.stack([L * mu, Rr * mu], 1) * .735; f = wave.open(sys.argv[3], 'wb'); f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(st, -1, 1) * 32767).astype('<i2').tobytes()); f.close()   # the tune alone, to check it
f = wave.open(sys.argv[2], "wb"); f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(out, -1, 1) * 32767).astype("<i2").tobytes()); f.close()
