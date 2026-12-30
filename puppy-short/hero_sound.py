"""The opening's sound map, and the mix made from it. The map is the single source: it is printed as a table and it is what is played.
python3 hero_sound.py VOICE48.wav OUT.wav [STEP]
Each line: when (s), what, how loud (dB), where (-1 left .. 1 right), and the thing in the picture that makes it."""
import os, sys, wave, numpy as np
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sound.py")).read().split("\nQUAY = ")[0]; exec(src)
BED, FX = 15, 12                                        # the whole map up or down: places, actions
D = 2.7; STEP = float(sys.argv[3]) if len(sys.argv) > 3 else .696
def wide(f, d, *a):                                     # a bed that is different in each ear
    return f(d, *a), f(d, *a)
def put2(t, lr, db, a=.05, b=.05):
    i = int(SR * t)
    for x, B in zip(lr, (L, Rr)): x = fade(unit(x), a, b) * 10 ** (db / 20); B[i:i+len(x)] += x[:len(B) - i]
def lap(d):                                             # small waves against stone
    x = .35 * bp(ns(d), 180, 900)
    for t in np.arange(R.random() * .3, d - .3, .42): g = bp(ns(.34), 260, 2100) * np.sin(np.pi * np.linspace(0, 1, int(SR * .34))) ** 2 * (.5 + R.random()); i = int(SR * (t + .1 * R.random())); x[i:i+len(g)] += g[:len(x) - i]
    return x
def low(d): t = T(d); return np.sin(2 * np.pi * np.cumsum(np.linspace(38, 52, len(t))) / SR) * np.sin(np.pi * t / d) ** 2 + .4 * bp(ns(d), 30, 90) * np.sin(np.pi * t / d) ** 2
def chug(d): t = T(d); return bp(ns(d), 60, 420) * np.clip(np.sin(2 * np.pi * 3.1 * t), 0, 1) ** 2
def hiss(d): return bp(ns(d), 3500, 9000)
def flap(): return bp(ns(.16), 220, 1700) * np.sin(np.pi * np.linspace(0, 1, int(SR * .16))) ** .7
def pawl(): return env(bp(ns(.06), 900, 5200), .0005, .006) + .5 * ring(1150, .05)[:int(SR * .06)]
def go(t, a, b, r): Ld = b - a; u = min(Ld, max(0, t - a)); top = 1 / (Ld - r); return top * u * u / (2 * r) if u < r else (1 - top * (Ld - u) ** 2 / (2 * r) if u > Ld - r else top * (u - r / 2))
def dist(t):                                            # camera to the people: it glides away from them
    u = min(1, t / 2.6); q = (u * u * (3 - 2 * u)) * .72 + u * .28; return 6 + 16.5 * q
far = lambda t: -20 * np.log10(dist(t) / 6)
MAP = [(0, "water lapping on the quay wall", -31, .3, "the water between quay and ship", ("bed", lap)), (0, "harbour air, a town in the evening", -40, 0, "the whole place", ("bed", lambda d: air(d, 90, 620))), (0, "gas hiss of the lamp", -52, -.35, "the street lamp close to the camera", ("near", lambda d: hiss(d)))]
prev = None
for k in range(int(D * 240)):                           # a boot lands each half cycle of the walk
    t = k / 240; c = int(np.floor(2.1 * go(t, -.6, 3.4, .32) * .8 / STEP / 1.02 * 2))
    if prev is not None and c != prev: MAP += [(t, "boot on wet stone", -25 + far(t), -.35, "the docker's step", step(1.2)), (t + .05, "coat cloth", -40 + far(t), -.35, "his coat swings with the step", cloth(.2))]
    prev = c
MAP += [(.25, "rope snaps tight, low thud", -21, .05, "the winch takes the weight of the net", thud(58, .16)), (.27, "hemp creaks under load", -26, .05, "the net stretches", creak(.55, 120)), (.42, "boxes shift against each other", -28, .1, "presents settle in the net", knock(210)), (.54, "one more box settles", -32, .1, "presents settle in the net", knock(260)), (1.15, "hemp creak, softer", -33, 0, "the net sways", creak(.7, 98)), (2.0, "hemp creak, far", -37, -.1, "the net sways", creak(.5, 105))]
MAP += [(t, "winch pawl click", -36 - 3 * t, .15, "the net climbs, tooth by tooth", pawl()) for t in np.arange(.62, 2.45, .3)]
MAP += [(t, "flag cloth flaps", -40, .35, "signal flags over the bow", flap()) for t in (1.05, 1.32, 1.7, 1.93, 2.24)]
MAP += [(.7, "herring gull", -37, -.5, "the gull over the lighthouse", gull(.42, 1500)), (1.35, "wrapping paper", -36, -.35, "the docker shifts his grip", paper(.18)), (1.25, "tug engine", -36, .55, "the tug in the harbour mouth", ("rise", chug)), (1.0, "low swell", -27, 0, "accent: the whole ship comes into view", ("wide", lambda d: low(1.7))), (2.33, "whoosh of a parcel on its rope", -24, 0, "the present that swings past the lens", swish(.36, 500, 4200))]
MAP.sort(key=lambda m: m[0])
for t, name, db, pan, why, x in MAP:
    if isinstance(x, tuple):
        kind, f = x; d = D - t
        if kind == "bed": put2(t, wide(f, d), db + BED, .02, .12)
        elif kind == "near": e = np.exp(-T(d) * 1.6); put2(t, [y * e for y in wide(f, d)], db + BED, .02, .1)
        elif kind == "rise": y = f(d) * np.linspace(0, 1, int(SR * d)); put2(t, [y * .5, y], db + FX, .05, .1)
        else: put2(t, wide(f, d), db + 3, .05, .1)
    elif t < D: put(max(0, t), x, db + FX, pan)
w = wave.open(sys.argv[1]); v = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).mean(1) / 32768; n = int(SR * D)
bed = np.stack([L[:n], Rr[:n]], 1); vv = v[:n]; e = np.convolve(np.abs(vv), np.ones(2400) / 2400, "same"); duck = 1 - .32 * np.clip(e / .05, 0, 1); k = bed * duck[:, None]; out = k + vv[:, None]; f = np.ones(n); f[-1440:] = np.linspace(1, 0, 1440); out *= f[:, None]
out *= .89 / max(.89, np.abs(out).max()); o = wave.open(sys.argv[2], "wb"); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((out * 32767).astype("<i2").tobytes()); o.close()
rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); print("voice %.1f dB  bed %.1f dB  side %.1f dB  peak %.2f" % (rms(vv), rms(k), rms((k[:, 0] - k[:, 1]) / 2), np.abs(out).max()))
print("| time | sound | level | place | what makes it |\n|---|---|---|---|---|"); [print("| %.2f | %s | %d dB | %s | %s |" % (t, n_, db, "left" if p < -.2 else "right" if p > .2 else "middle", y)) for t, n_, db, p, y, _ in MAP if t < D]
