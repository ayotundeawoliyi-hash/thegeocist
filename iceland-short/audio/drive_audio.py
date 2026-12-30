# Sound for the "why some countries drive on the left" short: Cartesia voice + the user's music ("Fluffing a Duck",
# Kevin MacLeod, incompetech.com, CC BY 4.0) + SFX. Music bed at voice - 10 LU with a 3 dB dip under speech; it stops
# dead with a record scratch as the two purple drivers see each other, so horns, screech and the crash land in silence.
# SFX sit well under the voice (voice - 15 LU, "not too loud"). Mix -14 LUFS.
import os, time, json, subprocess
import numpy as np
import balls_audio as B
import sfx_gen as G
from iceland_audio import gull, bell
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, hp, lp, bp, st, read_wav, write_wav, colored, tt, modal
from mix import limiter, lufs

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "drive-short", "voice")
OUT = os.path.join(HERE, "..", "..", "drive-short", "audio")
TOTAL = 1938
DUR = TOTAL / 30
N = ns(DUR)
CRASH_T = 62.40
MUSIC_CUT = 61.58          # record scratch: the music stops as both faces go "oh"
MUSIC = os.path.join(OUT, "music.mp3")
CUTS = [2.10, 4.33, 5.12, 8.13, 9.42, 10.82, 13.90, 16.22, 19.00, 20.90, 21.60, 22.58, 23.78, 26.34, 28.16, 34.00, 39.00, 42.04, 44.50,
        48.22, 49.74, 52.46, 55.28, 57.18, 58.72, 60.26, 61.30, 62.75]

def ad(y, c, i):
    i = max(0, int(i))
    if i >= len(y): return
    n = min(len(c), len(y) - i); y[i:i + n] += c[:n]
def mono(x): return x.mean(0) if np.ndim(x) == 2 else x
def cat(*xs): return np.concatenate([mono(x) for x in xs])

# ---- cars ----
def horn(r, dur=0.45, f=(392, 494), k=1.0):
    """a car horn: two detuned square-ish tones through a small speaker"""
    t = tt(dur); y = sum(np.tanh(3 * np.sin(2 * np.pi * fi * t + r.random())) for fi in f)
    return fades(bp(y, 250, 3200) * 0.25 * k, 0.01, 0.04)
def toot(r, f=(523, 659)): return horn(r, 0.16, f, 0.8)
def meep(r):
    """the sad little stuck-horn beep after the crash"""
    t = tt(0.32); f = 700 - 260 * t / 0.32; y = np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(f) / SR))
    return fades(bp(y, 300, 2500) * 0.25, 0.01, 0.08)
def engine(dur, r, f0=38.0, f1=46.0, k=1.0):
    """a 4-cylinder idle/cruise: pulsy harmonic rumble with jitter"""
    t = tt(dur); f = np.linspace(f0, f1, len(t)) * (1 + 0.01 * np.sin(2 * np.pi * 0.7 * t)); ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(ph * h + r.random()) / h for h in range(1, 9)) + lp(r.standard_normal(len(t)), 300) * 0.4
    return fades(lp(y, 700) * 0.18 * k, 0.15, 0.3)
def rev(r, dur=1.0):
    return engine(dur, r, 45, 120, 1.4)
def door_open(r):
    """latch click + soft hinge creak"""
    y = np.zeros(ns(0.7)); c = B.pop(r, 2400) * 0.5; y[: len(c)] += c
    cr = G.creak(0.5, r, 120, 160) * 3.0; y[ns(0.06): ns(0.06) + len(cr)] += cr; return y
def door_shut(r):
    """a solid car-door clunk: thud + latch + a small panel rattle"""
    y = np.zeros(ns(0.5)); th = B.thud(r, 0.9)[: ns(0.4)] * 0.9; y[: len(th)] += th
    c = B.pop(r, 1800) * 0.6; y[ns(0.01): ns(0.01) + len(c)] += c; return fades(y, 0.001, 0.08)
def tick_tock(r, n, period=0.4):
    """indicator relay"""
    y = np.zeros(ns(n * period + 0.1))
    for k in range(n):
        c = B.pop(r, 2700 if k % 2 == 0 else 2100) * 0.45; i = ns(k * period); ad(y, c, i)
    return y
def stalk(r): return B.pop(r, 1500) * 0.6
def wiper(r):
    """one sweep across DRY glass: a rubbery swish with a chattery squeak"""
    t = tt(0.55); env = np.sin(np.pi * t / 0.55) ** 1.5
    sw = bp(r.standard_normal(len(t)), 600, 2600) * env * 0.18
    f = 820 + 120 * np.sin(2 * np.pi * 3 * t); sq = np.sin(2 * np.pi * np.cumsum(f) / SR) * (np.sin(2 * np.pi * 38 * t) > 0.2) * env * 0.06
    return fades(sw + sq, 0.01, 0.05)
def passby(r, dur=1.4, k=1.0):
    """a car whooshing past (doppler-ish): tyre roar + engine, swelling then dropping"""
    t = tt(dur); c = dur * 0.45; env = np.exp(-((t - c) / (dur * 0.18)) ** 2)
    roar = bp(colored(len(t), r, 0.6), 200, 3500) * 0.5
    f = 95 * np.where(t < c, 1.08, 0.9); hum = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.2
    return fades((roar + hum) * env * k, 0.02, 0.1)
def squeal(r, dur=0.6):
    t = tt(dur); f = 1900 + 300 * np.sin(2 * np.pi * 4 * t) - 400 * t / dur
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.12 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.05 + hp(r.standard_normal(len(t)), 2000) * 0.06
    return fades(y, 0.03, 0.12)
def crash(r):
    """the head-on: low boom, metal crunch, a burst of debris, then glass tinkles"""
    d = 2.2; t = tt(d); y = np.zeros(len(t))
    boom = B.thud(r, 1.8); y[: len(boom)] += boom * 1.2
    burst = bp(colored(len(t), r, 0.4), 120, 6000) * np.exp(-t * 7) * 1.3; y += burst
    crunch = modal(1.2, [(173, 1.0, 0.5), (311, 0.8, 0.35), (467, 0.7, 0.3), (743, 0.5, 0.25), (1190, 0.4, 0.2), (1730, 0.3, 0.15), (2650, 0.2, 0.1)], r) * 0.8; y[: len(crunch)] += crunch
    for k in range(40):  # debris and crackles
        i = ns(r.random() ** 2 * 0.9); c = G.clink(r, f0=r.uniform(900, 3200), dur=0.06, bright=0.7) * r.uniform(0.05, 0.2)
        ad(y, c, i)
    for k in range(34):  # glass
        i = ns(0.05 + r.random() ** 1.6 * 1.6); c = G.clink(r, f0=r.uniform(3200, 7200), dur=0.09, bright=1.0) * r.uniform(0.04, 0.16) * (1 - i / len(y))
        ad(y, c, i)
    return fades(y, 0.0005, 0.2)
def hubcap(r, dur=1.75):
    """a hubcap spinning down like a coin: rings faster and faster, then clatters still"""
    y = np.zeros(ns(dur + 0.4)); t = 0.0; gap = 0.26; k = 0
    while t < dur:
        a = 0.35 * (1 - 0.5 * t / dur); c = modal(0.12, [(960, 1.0, 0.08), (1420, 0.6, 0.06), (2310, 0.4, 0.04)], r) * a
        i = ns(t); ad(y, c, i); t += gap; gap = max(0.025, gap * 0.84); k += 1
    c = modal(0.4, [(980, 1.0, 0.25), (1450, 0.5, 0.2)], r) * 0.25; i = ns(dur); ad(y, c, i)
    return y
def steam(dur, r):
    t = tt(dur); y = hp(lp(r.standard_normal(len(t)), 7000), 1600) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * t) ** 2) * 0.14
    return fades(y, 0.05, 0.5)
def grr(r, base=110):
    """a cartoon angry grumble"""
    x = G.babble(0.7, r, base, 0.9, rate=7.0, active=0.95); return fades(lp(mono(x), 1800) * 1.4, 0.02, 0.1)
# ---- places ----
def traffic(dur, r, k=1.0):
    """city bed: engine rumble, tyre hiss, distant horns"""
    y = lp(colored(ns(dur), r, 1.0), 250) * 0.5 + hp(lp(r.standard_normal(ns(dur)), 2500), 400) * 0.04
    for j in range(int(dur / 3.5)):
        h = horn(r, 0.25, (330 + r.random() * 120, 415), 0.2); i = ns(r.random() * max(0.1, dur - 0.5)); ad(y, h, i)
    return fades(y * k, 0.3, 0.5)
def crowd(dur, r, people=8):
    n = ns(dur); out = np.zeros(n)
    for j in range(people):
        b = mono(G.babble(dur, r, r.uniform(110, 230), r.uniform(0.9, 1.2))); out[: len(b)] += b[:n] * r.uniform(0.3, 0.8)
    return fades(out, 0.3, 0.5)
def hooves(dur, r, gallop=True, rate=None):
    """clip-clop on packed dirt: a 3-beat gallop or a 2-beat walk"""
    y = np.zeros(ns(dur + 0.3)); per = rate or (0.42 if gallop else 0.62); t = 0.0
    while t < dur:
        offs = (0.0, 0.07, 0.15) if gallop else (0.0, 0.31)
        for o in offs:
            c = B.pop(r, r.uniform(500, 800)) * 0.5 + lp(B.pop(r, 220), 600) * 0.4; i = ns(t + o + r.uniform(-0.01, 0.01)); ad(y, c, i)
        t += per
    return fades(y, 0.05, 0.2)
def sword_draw(r):
    t = tt(0.6); f = np.linspace(3500, 7000, len(t)); y = bp(r.standard_normal(len(t)), 2500, 9000) * np.sin(np.pi * t / 0.6) * 0.15
    ring = modal(0.6, [(2600, 1.0, 0.5), (3900, 0.6, 0.4)], r) * 0.15; y[ns(0.45):] += ring[: len(y) - ns(0.45)]; return y
def clang(r):
    """sword on sword: a bright inharmonic ring with a hard transient"""
    y = modal(1.4, [(1270, 1.0, 1.0), (1910, 0.8, 0.8), (2780, 0.6, 0.6), (4100, 0.4, 0.4)], r) * 0.35
    tr = fades(hp(r.standard_normal(ns(0.05)), 2500) * 0.6, 0.0005, 0.04); y[: len(tr)] += tr; return y
def whip(r):
    t = tt(0.18); return fades(hp(r.standard_normal(len(t)), 2500) * np.exp(-t * 60) * 0.9, 0.0005, 0.05)
def wagon_creak(dur, r):
    y = np.zeros(ns(dur)); t = 0.2
    while t < dur - 0.6:
        c = G.creak(0.45, r, 90, 130) * 3.0; i = ns(t); ad(y, c, i); t += r.uniform(0.7, 1.1)
    return y
def paper_slide(r, dur=0.5):
    t = tt(dur); return fades(bp(r.standard_normal(len(t)), 900, 5000) * np.sin(np.pi * t / dur) * 0.18, 0.01, 0.05)
def clack(r): return G.clink(r, f0=r.uniform(700, 1100), dur=0.07, bright=0.4) * 0.5
def waves(dur, r): return mono(G.water_bed(dur, r, close=0.4, slosh_rate=0.25)) * 0.35
def ship_horn(r, dur=1.6):
    t = tt(dur); y = sum(np.sin(2 * np.pi * f * t) / (h + 1) for h, f in enumerate([98, 196, 294, 392])); return fades(lp(y, 900) * 0.4, 0.08, 0.4)
def ship_bell(r): return bell(r, 1046) * 0.6
def airliner(dur, r):
    t = tt(dur); env = 0.35 + 0.65 * np.exp(-((t - dur * 0.55) / (dur * 0.35)) ** 2)
    y = lp(colored(len(t), r, 1.0), 1200) * 0.9 + np.sin(2 * np.pi * np.cumsum(np.full(len(t), 1150) * (1 - 0.04 * t / dur)) / SR) * 0.03
    return fades(y * env, 0.4, 0.6)
def globe_spin(r, dur=1.2): return G.whoosh(dur, r, peak=0.5, f_lo=200, f_hi=1400, tail=0.3)
def sparkle(r, n=5):
    y = np.zeros(ns(1.2))
    for k in range(n):
        c = modal(0.5, [(2093 * 1.12 ** k, 1.0, 0.4), (3136 * 1.12 ** k, 0.4, 0.3)], r) * 0.12; i = ns(k * 0.09); ad(y, c, i)
    return y
def sting(r, big=1.0):
    """the 'no steering wheel' record-stop sting: a falling two-note 'bwomp'"""
    t = tt(0.9); f = np.where(t < 0.25, 196.0, 147.0); y = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 2.5) * 0.3
    return fades(lp(y, 1500) * big, 0.005, 0.15)
def boing(r):
    t = tt(0.45); f = 180 + 260 * (1 - np.exp(-t * 9)) + 40 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 4)
    return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) * 0.4, 0.002, 0.08)
def bulb_horn(r):
    """the rickshaw's squeeze horn: a nasal 'honk-honk'"""
    def one(d):
        t = tt(d); f = 330 + 50 * np.sin(np.pi * t / d); y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * t / d)
        return bp(y, 400, 2200) * 0.22
    a = one(0.2); y = np.zeros(ns(0.5)); y[: len(a)] += a; b = one(0.22); y[ns(0.26): ns(0.26) + len(b)] += b; return y
def jingle(r):
    """a vending machine 'thank you' chime"""
    y = np.zeros(ns(0.9))
    for k, f in enumerate([1319, 1568, 2093]):
        c = modal(0.4, [(f, 1.0, 0.25)], r) * 0.2; i = ns(k * 0.12); ad(y, c, i)
    return y
def ratchet(r, n=6):
    y = np.zeros(ns(n * 0.07 + 0.1))
    for k in range(n):
        c = B.pop(r, 3000) * 0.35; i = ns(k * 0.07); ad(y, c, i)
    return y

def scratch(r):
    """a record scratch: a fast back-and-forth sweep of filtered noise + a squealing tone"""
    d = 0.32; t = tt(d); f = 900 + 700 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 3)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25
    nz = bp(r.standard_normal(len(t)), 700, 4000) * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * t)) * 0.35
    return fades((tone + nz) * np.exp(-t * 4), 0.003, 0.06)

def load_music():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", MUSIC, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    m = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.astype(np.float64)
    out = np.zeros((2, N)); n = min(N, m.shape[1]); out[:, :n] = m[:, :n]
    return out

def duck_env(words, depth=-3.0, pre=0.08, post=0.12, att=0.07, rel=0.45, merge=0.3):
    sp = []
    for w in words:
        a, b = float(w["s"]), float(w["e"])
        if sp and a - sp[-1][1] < merge: sp[-1][1] = max(sp[-1][1], b)
        else: sp.append([a, b])
    ctrl = 1000; nc = int(DUR * ctrl) + 2; va = np.zeros(nc)
    for a, b in sp: va[max(0, int((a - pre) * ctrl)): int((b + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl)); env = np.zeros(nc); e = 0.0
    for i in range(nc):
        e += (va[i] - e) * (ka if va[i] > e else kr); env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth * env)

def build_music(vref):
    m = load_music(); words = json.load(open(os.path.join(VOICE, "words.json")))
    m *= dbg(duck_env(words))[None, :]
    cut = ns(MUSIC_CUT); m[:, cut:] = 0; fo = ns(0.04); m[:, cut - fo:cut] *= np.linspace(1, 0, fo)[None, :]
    m[:, :ns(0.25)] *= np.linspace(0, 1, ns(0.25))[None, :]
    seg = m[:, : cut]; g = vref - 10.0 - lufs(seg); return m * dbg(g)

def build_sfx():
    r = rng(91); rows = []
    PAD = ns(8.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0):
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g))
    # ---- beds ----
    for a, b in [(0, 8.13), (9.42, 10.82), (13.9, 19.0), (44.5, 48.22)]:
        put("london traffic", traffic(b - a + 0.4, r), a, -21); put("london chatter", crowd(b - a + 0.4, r, 5), a, -28)
    for a, b in [(8.13, 9.42), (10.82, 13.9), (23.78, 26.34)]:
        put("car interior", engine(b - a + 0.3, r, 34, 36, 0.6), a, -24); put("cabin tone", B.room(b - a + 0.3, r, 0.2), a, -26)
    put("night crickets", G.crickets(4.5, r, 3), 23.78, -24); put("motorway night", traffic(1.9, r, 0.8), 26.34, -22)
    put("india street", crowd(0.8, r, 10), 20.9, -20); put("india traffic", traffic(0.8, r), 20.9, -22)
    put("japan dusk", G.crickets(1.1, r, 2), 21.6, -26)
    put("outback birds", G.bird_chirps(1.3, r, 2.0), 22.58, -22); put("outback wind", G.breeze(1.4, r, 0.6), 22.58, -26)
    put("dusk breeze", G.breeze(6.0, r, 0.7), 28.16, -26); put("prairie breeze", G.breeze(5.2, r, 0.8), 34.0, -26)
    put("war room candles", B.room(3.2, r, 0.18), 39.0, -26)
    put("sea", waves(2.6, r), 42.04, -20); put("dawn sea", waves(4.4, r), 48.22, -22); put("dawn birds", G.bird_chirps(4.3, r, 2.5, "sparrow"), 48.22, -22)
    put("port", B.room(2.9, r, 0.25), 52.46, -24); put("port sea", waves(2.9, r), 52.46, -26)
    put("airliner", airliner(1.95, r), 55.28, -18)
    put("texas breeze", G.breeze(7.5, r, 0.8), 57.18, -24); put("texas birds", G.bird_chirps(4.0, r, 1.0, "sparrow"), 57.18, -26)
    # ---- 0-8: London, the rental, the left door ----
    put("big clock bong", bell(r, 196) * 0.6, 0.15, -18); put("drone whoosh", G.whoosh(1.6, r, peak=0.5, f_lo=200, f_hi=1200, tail=0.4), 0.0, -22)
    put("bus pass", passby(r, 1.6, 0.8), 0.9, -20, 0.3)
    for k in range(10): put("footstep", G.stroll_step(r) * 0.45, 2.2 + k * 0.22, -22)
    put("keys jingle", G.rattle(0.35, r, 40) * 0.25, 3.5, -22)
    put("see sting", modal(0.6, [(1568, 1.0, 0.4), (2093, 0.6, 0.3)], r) * 0.3, 4.33, -18)
    put("door handle", B.pop(r, 2400) * 0.5, 6.4, -16); put("door open", door_open(r), 6.75, -12)
    put("no wheel sting", sting(r), 8.62, -12)
    # ---- 9-14: climbs right, wipers ----
    for k in range(4): put("hurried step", G.stroll_step(r) * 0.5, 9.5 + k * 0.17, -20)
    put("door shut", door_shut(r), 10.45, -12)
    put("stalk flick", stalk(r), 11.6, -14); put("indicator ticks", tick_tock(r, 6, 0.38), 11.62, -18)
    for k, tw in enumerate([12.45, 13.05, 13.65]): put("wiper sweep", wiper(r), tw, -14, -0.3 + 0.3 * k)
    put("wiper motor", engine(1.6, r, 60, 60, 0.3), 12.4, -26)
    # ---- 14-19: roundabout wrong way, the crosswalk ----
    put("roundabout traffic", traffic(2.4, r, 1.2), 13.9, -18)
    put("squeal", squeal(r, 0.7), 15.3, -18, -0.3); put("horn 1", horn(r, 0.6), 15.45, -14, 0.4); put("horn 2", horn(r, 0.4, (330, 415)), 15.75, -16, -0.4); put("horn 3", toot(r), 16.0, -18, 0.2)
    for k in range(3): put("beacon blip", B.pop(r, 1100) * 0.3, 16.3 + k * 0.6, -24)
    put("hatch whoosh past", passby(r, 1.2, 1.2), 16.55, -12, 0.5); put("londoner whoa", G.whoa(r), 17.05, -20, -0.2)
    # ---- 19-23: the globe and three postcards ----
    put("globe spin", globe_spin(r), 18.9, -16); put("countries light up", sparkle(r, 6), 19.45, -18)
    put("rickshaw horn", bulb_horn(r), 21.0, -14, 0.3); put("truck horn", horn(r, 0.35, (233, 294)), 21.3, -20, -0.3)
    put("kei car toot", toot(r, (784, 988)), 21.75, -20); put("vending chime", jingle(r), 21.9, -20, 0.3)
    put("kangaroo boing", boing(r), 22.75, -16, -0.2); put("kangaroo boing 2", boing(r), 23.2, -18, 0.2); put("ute pass", passby(r, 1.0, 0.7), 22.7, -22)
    # ---- 24-28: night, lap 7, path dependence ----
    put("lap ding", modal(0.6, [(1760, 1.0, 0.4)], r) * 0.3, 24.05, -18); put("why sting", modal(0.8, [(233, 1.0, 0.6), (220, 0.8, 0.6)], r) * 0.35, 24.3, -20)
    put("tilt up whoosh", G.whoosh(0.9, r, peak=0.5, f_lo=300, f_hi=1500, tail=0.3), 26.3, -18)
    for k, tw in enumerate([26.7, 27.25, 27.85]): put("car under gantry", passby(r, 1.0, 0.8), tw, -20, -0.5 + 0.5 * k)
    put("sign hum", engine(1.5, r, 50, 50, 0.2), 27.4, -28)
    # ---- 28-39: knights, wagons ----
    put("gallop L", hooves(5.6, r, True), 28.2, -18, -0.4); put("gallop R", hooves(5.4, r, True, 0.39), 28.5, -18, 0.4)
    put("horse snort", lp(bp(r.standard_normal(ns(0.4)), 300, 2000), 1500) * np.exp(-tt(0.4) * 6) * 0.3, 29.4, -22)
    put("sword draw", sword_draw(r), 31.75, -16, -0.2); put("sword ring", clang(r), 32.45, -16, 0.2)
    put("wagon hooves", hooves(5.0, r, False), 34.0, -20, -0.3); put("wagon creak", wagon_creak(5.0, r), 34.0, -20); put("whip", whip(r), 34.5, -16, -0.3)
    put("wagon 2 pass", passby(r, 1.6, 0.6), 36.6, -22, 0.5); put("wheels just clear", G.whoosh(0.4, r, peak=0.4, f_lo=500, f_hi=2000, tail=0.1), 37.3, -20, 0.4)
    # ---- 39-44: Napoleon, Britain, empire ----
    put("map slide", paper_slide(r, 0.5), 39.1, -16)
    for k in range(7): put("token clack", clack(r), 39.45 + k * 0.12, -18, -0.5 + k * 0.15)
    put("europe flips", G.whoosh(0.9, r, peak=0.4, f_lo=600, f_hi=2600, tail=0.2), 39.6, -20)
    put("britain stays", modal(0.7, [(1046, 1.0, 0.5), (1568, 0.5, 0.4)], r) * 0.35, 40.9, -18); put("general hmph", G.oof(r, "oof"), 41.4, -22)
    put("ship bell", ship_bell(r), 42.2, -20); put("sails flap", G.flag_flutter(1.6, r), 42.1, -20); put("gull", gull(r), 42.6, -22, 0.4)
    put("empire spreads", sparkle(r, 5), 43.2, -18); put("globe spin 2", globe_spin(r, 0.9), 43.0, -20)
    # ---- 44-48: a fortune ----
    put("ratchet", ratchet(r, 6), 44.7, -18, -0.3); put("ratchet 2", ratchet(r, 5), 45.3, -18, 0.3); put("sign clank", B.thud(r, 0.6) * 0.5, 45.7, -18)
    for i, tl in enumerate([45.75, 46.15, 46.5, 46.95, 47.35, 47.7]):   # money bags drop from the sky and splat onto the pile
        put(f"bag whoosh {i}", G.whoosh(0.32, r, peak=0.7, f_lo=500, f_hi=2400, tail=0.04), tl - 0.32, -20, (-0.2 if i % 2 else 0.2))
        put(f"bag thud {i}", B.thud(r, 0.5), tl, -15); put(f"bag coins {i}", B.coins(0.45, r, 14), tl + 0.02, -19)
    put("coins pour", B.coins(1.6, r, 30), 46.3, -18); put("cash register", B.ding(r, 2200), 47.1, -14); put("coins pile", B.coins(0.9, r, 40), 47.4, -16)
    # ---- 48-55: Samoa ----
    put("almost rewind", G.whoosh(0.4, r, peak=0.6, f_lo=1200, f_hi=3200, tail=0.05), 48.85, -18)
    for k in range(3): put("6am chime", bell(r, 784) * 0.4, 49.95 + k * 0.32, -22)
    put("brakes", squeal(r, 0.5) * 0.6, 50.5, -22); put("lane slide swish", G.whoosh(0.8, r, peak=0.5, f_lo=300, f_hi=1500, tail=0.2), 51.35, -16, -0.3)
    put("happy toots", toot(r), 51.95, -18, 0.3); put("happy toots 2", toot(r, (587, 740)), 52.1, -18, -0.3)
    put("cargo ship horn", ship_horn(r), 52.5, -18); put("ramp clank", B.thud(r, 0.8) * 0.4, 52.9, -20); put("port gull", gull(r), 53.2, -24, -0.4)
    put("cheap ding", B.ding(r, 2600), 53.05, -16); put("coins", B.coins(0.4, r, 20), 53.15, -20)
    # ---- 55-61: home to Texas, the right door, no wheel ----
    for k in range(6): put("boot step", G.stroll_step(r) * 0.5, 57.4 + k * 0.24, -20)
    put("door handle 2", B.pop(r, 2400) * 0.5, 59.0, -16); put("door open 2", door_open(r), 59.3, -12)
    put("no wheel sting 2", sting(r, 1.2), 60.68, -10)
    # ---- 61.3-64.6: THE CRASH (no voice) ----
    put("record scratch", scratch(r), MUSIC_CUT - 0.06, -6)
    put("rev", rev(r, 1.0), 61.3, -7, -0.3); put("oncoming engine", engine(1.1, r, 55, 90, 1.0), 61.3, -9, 0.3)
    put("horn tourist", horn(r, 0.85, (392, 494)), 61.55, -3, -0.3); put("horn driver2", horn(r, 0.8, (311, 370)), 61.65, -3, 0.3)
    put("tyre screech L", squeal(r, 0.75), 61.68, -4, -0.4); put("tyre screech R", squeal(r, 0.7), 61.72, -4, 0.4)
    put("CRASH", crash(r), CRASH_T, -2); put("crash boom", B.thud(r, 1.6), CRASH_T, -6)
    put("hubcap launch", G.whoosh(0.35, r, peak=0.3, f_lo=1500, f_hi=4000, tail=0.05), CRASH_T + 0.08, -18, 0.4)
    put("hubcap wobble", hubcap(r, 1.6), 62.85, -5, 0.3)
    put("steam hiss", steam(2.3, r), 62.55, -8); put("radiator drip", B.pop(r, 900) * 0.3, 63.5, -16); put("radiator drip 2", B.pop(r, 950) * 0.3, 64.0, -16)
    put("grumble tourist", grr(r, 105), 62.95, -8, -0.3); put("grumble driver2", grr(r, 135), 63.35, -8, 0.3)
    put("stuck horn meep", meep(r), 64.05, -8)
    # ---- shot transitions ----
    for tw in CUTS:
        if tw < 61: put("transition whoosh", G.whoosh(0.4, r, peak=0.36, f_lo=300, f_hi=1700, tail=0.2), tw - 0.2, -24)
    return big[:, PAD:PAD + N].copy(), rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice48.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); print(f"voice {vref:.2f} LUFS")
    s, rows = build_sfx(); s *= dbg(vref - 15.0 - lufs(s))
    mu = build_music(vref); print(f"music {lufs(mu[:, :ns(MUSIC_CUT)]):.2f} LUFS (to the cut)")
    mix0 = v + s + mu; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    write_wav(os.path.join(OUT, "mix.wav"), y)
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Drive-on-the-left short: SFX cues (music: Fluffing a Duck, Kevin MacLeod, CC BY 4.0; ducked -3 dB under speech, bed at voice -10 LU, cut with a record scratch at %.2f s)\n\n" % MUSIC_CUT + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows)))
    print(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
