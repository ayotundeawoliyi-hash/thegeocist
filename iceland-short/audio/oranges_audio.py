# Sound for "Ice saves the oranges": Michael's voice + a "Fluffing a Duck" bed + quiet SFX, mixed to -14 LUFS.
# A cold night in an orange grove. Beds per shot: the cold dusk wind at the fence (2-5, 18), still night air (1, 6-9, 15,
# 16, 19), calm morning / explainer air (10-14, 17); the farmer's impact sprinklers (a hiss of spray on the leaves plus
# each head's soft rhythmic "tk-chh") far off in the hook, bursting on in 4 and running through 9 and 13-14, the
# neighbour's bursting on in 18; the neighbour's barrel fires crackling from the moment each one catches (3), nearer or
# further with the camera (4-9, 15-16; embers late at night), one barrel close in 19; the pump engine chugging in 9.
# Beds crossfade over the 6-frame dissolves and switch on the hard cut into the quoted line (5, which gets no hits).
# Hits: a fly-in whoosh, ice tings on "ice", a soft fwump per barrel as it catches, the valve squeak, a pipe gurgle and
# the sprinkler burst, ice forming over the orange and a ting on "candy", the friends' footsteps on the dirt, camp
# chairs clacking open, a crisp packet, the engine sputtering and choking, running feet, crank clanks, the engine
# catching, sunrise chirps, the ice crack and its shards, a ta-da twinkle, a frosty creak and a startle plink, the
# crane whoosh, water freezing on the orange and a warm whoom, the thermometer slide and a ding on "zero", the hand
# warmer's tick-clack, its crystallising crackle and glow, a sparkle on "same", the neighbour's sprinklers bursting on.
# SFX (key hits only, no fake voices) are high-passed at 120 Hz and sit 20 LU under the voice, big hits a further 5 dB
# down (quiet, like Ricks Clips, not booming).
# Music: "Fluffing a Duck" Kevin MacLeod (incompetech.com)
#        Licensed under Creative Commons: By Attribution 4.0 License, http://creativecommons.org/licenses/by/4.0/
#        Ducked ~3 dB under speech, bed at voice -10 LU, fades out over the last 1 s.
# Voice: or/voice_raw.wav in the session scratchpad (Kokoro am_michael at its natural pace, 60.2 s from t = 0; the same
# light EQ as pointing_audio.py); word times in oranges-short/voice/words.json, lines in voice_raw_lines.json (role B =
# the neighbour's quoted line), EV and END from src/videos/oranges/timing.ts, shots and joins from
# oranges-short/blender/story.py.
# usage: python3 oranges_audio.py <out.wav>
import os, re, sys, json, time, subprocess
import numpy as np
import iceland_audio as A
from iceland_audio import sparkle_sfx, place_m
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, bp, st, read_wav, write_wav, colored, tt, modal, smooth_noise
import instruments as I
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur
import yahoo_audio as Y

HERE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.normpath(os.path.join(HERE, "..", "..", "oranges-short"))
VOICE = os.path.join(PROJ, "voice")
VOICE_WAV = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/or/voice_raw.wav"
CUES = os.path.join(PROJ, "audio")
TIMING = os.path.join(HERE, "..", "src", "videos", "oranges", "timing.ts")
MUSIC = "/root/.claude/uploads/14c48f94-a140-56ed-b6ca-442231532eb8/953a4c17-Fluffing_a_Duck.mp3"
sys.path.insert(0, os.path.join(PROJ, "blender"))
import story  # noqa: E402  (the shot plan, plain Python: SHOTS, JOINS, HARD)
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

# timings: lines (with roles) from the voice read, key words and the end from the generated timing.ts
LINES = json.load(open(os.path.join(VOICE, "voice_raw_lines.json")))
_src = open(TIMING).read()
EV = json.loads(re.sub(r"(\w+):", r'"\1":', re.search(r"export const EV = (\{.*?\});", _src).group(1)))
END = float(re.search(r"export const END = ([\d.]+);", _src).group(1))
FPS = story.FPS
TOTAL = round(END * FPS)  # 1818 frames
assert TOTAL == story.TOTAL, (TOTAL, story.TOTAL)
DUR = TOTAL / FPS
N = ns(DUR)
A.DUR, A.N = DUR, N
Y.DUR, Y.N = DUR, N
QUOTE = [(l["s"], l["e"]) for l in LINES if l["role"] != "N"]  # the neighbour's line: no hits on it

# shots (story.py): 6-frame dissolves except the hard cut into the quoted line
SHOTS = [(s["a"] / FPS, s["b"] / FPS, s["rig"]) for s in story.SHOTS]
B = [a for a, _, _ in SHOTS] + [DUR]
HARD = {j["to"] for j in story.JOINS if j["d"] == 0}
XF = max(j["d"] for j in story.JOINS) / FPS
assert HARD == story.HARD == {5} and SHOTS[-1][1] == DUR

def sramp(t, a, b):
    """story.py's ramp(): a smoothstep from a to b (vectorised)"""
    u = np.clip((np.asarray(t, float) - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
# story.py set states, so the sound follows the picture
LIT = [EV["lights"] + 0.15, EV["fires"] + 0.35, EV["trees"] - 0.2, EV["fires"] + 0.6, EV["trees"]]  # shot 3: barrels 0..4 catch
SPRAY_ON, SPRAY2_ON = EV["sprinklers"], EV["sprinklers2"]  # the bursts (shots 4 and 18)
CHOKE, CATCH = EV["chokes"] - 0.05, EV["going"]            # shot 9: the pump chokes; it catches again
def choke(t): return sramp(t, EV["chokes"] - 0.05, EV["chokes"] + 0.15) * (1 - sramp(t, EV["keep"] + 0.1, EV["going"] + 0.1))

def padded(fn, t0, dur, pad=0.6):
    """render a bed with handles either side and keep the middle, so its own fades never dip at a join"""
    return fn(t0 - pad, dur + 2 * pad)[:, ns(pad): ns(pad) + ns(dur)]

# ---------------------------------------------------------------- beds
def tick_train(dur, r, rate):
    """one impact sprinkler: its arm knocking round through the stream, a soft 'tk-chh' a few times a second"""
    n = ns(dur); y = np.zeros(n); tm = r.uniform(0, 1 / rate)
    while tm < dur:
        c = tt(0.06)
        x = np.sin(2 * np.pi * r.uniform(1900, 2600) * c + r.uniform(0, 6.3)) * np.exp(-c / 0.003) * 0.5 + r.standard_normal(len(c)) * np.exp(-c / 0.001) * 0.5
        x += r.standard_normal(len(c)) * np.clip(c / 0.006, 0, 1) * np.exp(-c / 0.025) * 0.25  # the spray it knocks aside
        place_m(y, x * r.uniform(0.75, 1.0), tm); tm += r.uniform(0.93, 1.07) / rate
    return bp(y, 900, 9000)
def sprinklers(dur, r, near=0.5, heads=3):
    """impact sprinklers: the spray hissing on the leaves, and each head's soft rhythmic tick (near: brighter, more tick)"""
    n = ns(dur); out = np.zeros((2, n))
    for ch in range(2): out[ch] = bp(colored(n, r, 0.3), 1000, 9000) * (0.8 + 0.2 * smooth_noise(n, r, 0.4)) * 0.2
    for h in range(heads):
        out += pan(tick_train(dur, r, r.uniform(3.6, 5.0)) * (1.0, 0.55, 0.35, 0.25)[h % 4] * (0.45 + 0.55 * near), r.uniform(-0.7, 0.7))
    return lp(out, 1800 + 7000 * near)
def fire(dur, r, ember=1.0):
    """a barrel fire: a soft low flame roar, a steady crackle of burning wood and the odd louder snap (embers: fewer, smaller)"""
    n = ns(dur)
    roar = bp(colored(n, r, 1.0), 140, 800) * (0.75 + 0.25 * smooth_noise(n, r, 1.5)) * 0.22 * (0.4 + 0.6 * ember)
    cr = np.zeros(n); rate = 16 * ember; tm = r.exponential(1 / rate)
    while tm < dur:
        L = ns(r.uniform(0.003, 0.02)); a = min(1.0, 0.08 + r.pareto(3.0) * 0.12)
        place_m(cr, r.standard_normal(L) * np.exp(-np.arange(L) / (L * 0.15)) * a, tm); tm += r.exponential(1 / rate)
    for _ in range(int(dur * 0.8 * ember)):  # a sap pocket popping
        place_m(cr, modal(0.05, [(r.uniform(900, 2200), 0.6, 0.006)], r) + r.standard_normal(ns(0.05)) * np.exp(-tt(0.05) / 0.002) * 0.8, r.uniform(0, dur))
    return roar + bp(cr, 800, 10000) * 0.9 * (0.5 + 0.5 * ember)
def fires(t0, dur, r, barrels, ember=1.0):
    """the neighbour's barrels: [(near 0..1, pan, lit(t) or None)]; far ones are duller and quieter"""
    n = ns(dur); out = np.zeros((2, n)); t = t0 + tt(dur)
    for near, p, lit in barrels:
        x = lp(fire(dur, r, ember), 1500 + 7500 * near) * (0.3 + 0.7 * near)
        out += pan(x * (lit(t) if lit else 1.0), p)
    return out
RUN = 11.5  # firings a second: a little single-cylinder pump engine
def putt(r, k=1.0, cough=False):
    """one firing of the pump engine: a dull exhaust 'puh' with a short knock of the block (a cough: louder, ragged)"""
    d = 0.16 if cough else 0.1; t = tt(d)
    body = np.sin(2 * np.pi * np.cumsum(160 + 70 * np.exp(-t / 0.006)) / SR) * np.exp(-t / 0.02) * 0.5
    exh = bp(r.standard_normal(len(t)), 200, 2500 if cough else 1600) * np.exp(-t / (0.04 if cough else 0.011)) * (1.0 if cough else 0.65)
    knock = hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.0015) * 0.1
    return fades((body + exh + knock) * k, 0.0005, 0.02)
def engine_firings(r):
    """the bed's firings (abs s, strength): chugging up to the choke, dead, chugging again once it has caught (catch())"""
    out = []; t = SHOTS[8][0] - 1.0
    while t < CHOKE: out.append((t, r.uniform(0.85, 1.0))); t += r.uniform(0.95, 1.05) / RUN
    t = CATCH + 0.5
    while t < SHOTS[8][1] + 1.0:
        out.append((t, r.uniform(0.85, 1.0))); t += r.uniform(0.95, 1.05) / float(np.interp(t - CATCH, [0.5, 0.9, 1.4], [8.0, RUN + 1.5, RUN]))
    return out
def engine(t0, dur, r, firings):
    """the pump shed: the engine's firings plus its flywheel and pump whir (spinning down at the choke, up at the catch)"""
    n = ns(dur); y = np.zeros(n); t = t0 + tt(dur)
    for tf, a in firings:
        if t0 <= tf < t0 + dur: place_m(y, putt(r, a), tf - t0)
    whir = 1 - sramp(t, CHOKE, CHOKE + 0.6) + sramp(t, CATCH + 0.1, CATCH + 0.6)
    return st(y + bp(colored(n, r, 0.5), 250, 2200) * 0.05 * whir)

def beds(sid, r, firings):
    """[(name, fn(t0, dur) -> (2, n), gain dB)] for one shot"""
    night = ("still night air", lambda t0, d: G.breeze(d, r, 0.5, 0.12, 500), -31)
    wind = ("cold wind", lambda t0, d: G.breeze(d, r, 1.0, 0.3, 650), -27.5)
    calm = ("calm air", lambda t0, d: G.breeze(d, r, 0.6, 0.1, 900), -31)
    def spr(name, near, g, on=None, heads=3):
        return (name, lambda t0, d: sprinklers(d, r, near, heads) * (on(t0 + tt(d)) if on else 1.0), g)
    def fir(name, barrels, g, ember=1.0): return (name, lambda t0, d: fires(t0, d, r, barrels, ember), g)
    lit = [lambda t, a=a: sramp(t, a, a + 0.4) for a in LIT]
    zoom = EV["trees"] - 0.35  # shot 3 glides out from the torch to the line of fires
    return {
        1: [spr("sprinklers far off", 0.15, -21), night],
        2: [wind],
        3: [wind, fir("fire barrels catching one by one", [(1.0, -0.1, lambda t: lit[0](t) * (1 - 0.45 * sramp(t, zoom, zoom + 0.53))),
                                                            (0.45, 0.35, lit[1]), (0.3, 0.5, lit[2]), (0.4, 0.2, lit[3]), (0.3, 0.4, lit[4])], -18)],
        4: [wind, fir("fires next door", [(0.4, 0.5, None), (0.2, 0.6, None), (0.15, 0.7, None)], -22),
            spr("the farmer's sprinklers, on from the burst", 0.5, -18, lambda t: sramp(t, SPRAY_ON - 0.08, SPRAY_ON + 0.42))],
        5: [wind, fir("fire beside the neighbour", [(0.7, 0.4, None), (0.2, 0.6, None)], -24), spr("sprinklers behind", 0.35, -20)],
        6: [night, spr("sprinklers on the orange", 0.6, -20.5), fir("fires far off", [(0.15, 0.6, None), (0.1, 0.7, None)], -24)],
        7: [night, spr("sprinklers across the lane", 0.25, -19), fir("fires", [(0.5, -0.3, None), (0.25, 0.1, None)], -18)],
        8: [night, spr("distant sprinklers", 0.15, -20), fir("embers", [(0.3, -0.2, None), (0.15, 0.3, None)], -17, ember=0.55)],
        9: [night, spr("sprinklers by the pump", 0.35, -19, lambda t: 1 - 0.75 * choke(t)), fir("embers far off", [(0.08, 0.6, None)], -24, ember=0.5),
            ("pump engine chugging", lambda t0, d: engine(t0, d, r, firings), -15)],
        10: [calm], 11: [calm], 12: [calm],
        13: [calm, spr("sprinklers on the orange", 0.5, -19.5)],
        14: [calm, spr("sprinklers", 0.4, -20.5)],
        15: [night, fir("embers in the barrels", [(0.3, 0.4, None), (0.15, 0.6, None)], -18, ember=0.8)],
        16: [night, fir("embers far off", [(0.2, 0.4, None)], -19, ember=0.8)],
        17: [calm],
        18: [wind, spr("the neighbour's sprinklers, on from the burst", 0.45, -18.5, lambda t: sramp(t, SPRAY2_ON - 0.08, SPRAY2_ON + 0.42))],
        19: [night, fir("the one lit barrel, close", [(1.0, 0.15, None)], -15), spr("sprinklers far off", 0.15, -23)],
    }[sid]

# ---------------------------------------------------------------- hits
def ting(r, f=3136):
    """a small glassy ting (pointing_audio.py's)"""
    return fades(modal(0.8, [(f, 1.0, 0.25), (f * 2.76, 0.35, 0.08), (f * 5.4, 0.12, 0.04)], r) * 0.3, 0.001, 0.05)
def ice_tings(r, n=4, gap=0.12):
    """light catching the ice: a few tiny glassy tings, high and uneven"""
    out = np.zeros(ns(n * gap + 0.9))
    for k in range(n): place_m(out, ting(r, r.choice([3520, 3951, 4186, 4699, 5274]) * r.uniform(0.99, 1.01)) * (1.0 - 0.15 * k), k * gap + r.uniform(0, 0.03))
    return out
def ice_crackle(dur, r, peak=0.5, width=0.3, rate=60, tink=0.1, hi=(3200, 6500)):
    """ice forming: a fine crisp crackle of tiny fractures with the odd glassy tinkle, densest around `peak` (fraction)"""
    n = ns(dur); y = np.zeros(n); tm = 0.0
    while tm < dur:
        if r.random() < np.exp(-0.5 * ((tm / dur - peak) / width) ** 2):
            L = ns(r.uniform(0.0008, 0.004)); place_m(y, r.standard_normal(L) * np.exp(-np.arange(L) / (L * 0.25)) * r.uniform(0.15, 1.0) ** 2, tm)
            if r.random() < tink: place_m(y, ting(r, r.uniform(*hi)) * r.uniform(0.3, 0.8), tm)
        tm += r.exponential(1 / rate)
    return fades(bp(y, 1500, 12000), 0.01, 0.05)
def fwump(r):
    """a fire barrel catching: a soft 'fwump' of flame, a quick low whoosh with a little thump under it"""
    t = tt(0.8)
    y = G.whoosh(0.8, r, peak=0.05, f_lo=180, f_hi=750, width=1.0, tail=0.2, air=0.08)
    y += np.sin(2 * np.pi * np.cumsum(150 + 60 * np.exp(-t / 0.03)) / SR) * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.08) * 0.25
    return fades(y, 0.002, 0.1)
def valve_squeak(r):
    """the farmer heaving the valve wheel round: a rusty metal squeak"""
    return G.creak(0.55, r, rate0=300, rate1=430, modes=G.SMALLMETAL, shape_pts=[(0, 0), (0.25, 1), (0.7, 0.9), (1, 0)], rough=0.07, noise=0.015, scale=0.75) * 20
def gurgle(r, dur=0.6):
    """water pushing into the empty pipe: a rising glug of bubbles and flow"""
    t = tt(dur)
    b = G.bubbles(dur, r, 20 + 120 * t / dur, f_lo=180, f_hi=850, tau=(0.01, 0.035), rise=(2, 6))
    return fades(b * 0.7 + bp(colored(len(t), r, 1.0), 150, 900) * (t / dur) ** 1.5 * 0.3, 0.03, 0.08)
def spray_burst(r, dur=0.95):
    """the sprinklers bursting on: a few spits of air out of the heads, then the spray's 'PSSHH' settling into the bed"""
    n = ns(dur); t = tt(dur); out = np.zeros((2, n))
    for ch in range(2):
        sp = np.zeros(n)
        for d, a in ((0.0, 0.5), (0.06, 0.7), (0.11, 0.6)):
            c = tt(0.04); place_m(sp, r.standard_normal(len(c)) * np.exp(-c / 0.01) * a, d + r.uniform(0, 0.01))
        env = np.clip((t - 0.14) / 0.03, 0, 1) * (0.35 + 0.65 * np.exp(-np.maximum(t - 0.17, 0) / 0.22))
        out[ch] = bp(sp, 500, 5000) * 0.6 + bp(colored(n, r, 0.3), 900, 10000) * env * 0.45
    return fades(out, 0.002, 0.35)
def dirt_step(r, k=1.0):
    """one foot on the dry dirt lane: a soft heel thud and a gritty scuff"""
    t = tt(0.18)
    thud = np.sin(2 * np.pi * np.cumsum(140 + 60 * np.exp(-t / 0.01)) / SR) * np.exp(-t / 0.025) * 0.45
    grit = np.zeros(len(t))
    for _ in range(12):
        i = int(r.uniform(0, len(t) * 0.45)); m = min(ns(0.003), len(t) - i); grit[i:i + m] += r.standard_normal(m) * r.uniform(0.2, 1.0)
    grit = bp(grit + r.standard_normal(len(t)) * 0.15, 500, 5000) * np.exp(-t / 0.045) * 0.7
    return fades((thud + grit) * k, 0.001, 0.03)
def dirt_steps(dur, r, rate=3.6, k=1.0, p0=0.0, p1=0.0):
    """footsteps on the dirt at `rate` a second, panning p0 -> p1"""
    out = np.zeros((2, ns(dur + 0.2))); m = max(1, int(round(dur * rate)))
    for j in range(m): place(out, pan(dirt_step(r, k * r.uniform(0.75, 1.0)), p0 + (p1 - p0) * j / max(1, m - 1)), j / rate + r.uniform(0, 0.012))
    return out
def chair_clack(r):
    """a camp chair snapped open: an aluminium tube clack and the seat fabric pulling taut"""
    out = np.zeros(ns(0.35)); c = tt(0.05); f = tt(0.08)
    place_m(out, G.clink(r, r.uniform(1100, 1500), 0.15, 0.6) * 0.6 + np.pad(r.standard_normal(len(c)) * np.exp(-c / 0.006) * 0.4, (0, ns(0.1))), 0.0)
    place_m(out, G.clink(r, r.uniform(1600, 2100), 0.12, 0.5) * 0.35, 0.06)
    place_m(out, r.standard_normal(len(f)) * np.clip(f / 0.004, 0, 1) * np.exp(-f / 0.02) * 0.3, 0.07)
    return fades(bp(out, 600, 8000), 0.0005, 0.05)
def crinkle(r, dur=0.6):
    """a crisp packet torn open and crinkled: a dense crackle of stiff foil-plastic"""
    n = ns(dur); y = np.zeros(n); env = np.sin(np.pi * tt(dur) / dur) ** 0.5 * (0.6 + 0.4 * np.abs(smooth_noise(n, r, 8)))
    tm = 0.0
    while tm < dur:
        L = ns(r.uniform(0.001, 0.005)); place_m(y, r.standard_normal(L) * np.exp(-np.arange(L) / (L * 0.3)) * r.uniform(0.2, 1.0) * env[min(ns(tm), n - 1)], tm)
        tm += r.exponential(1 / 220)
    return fades(bp(y, 1800, 11000) * 0.8, 0.005, 0.05)
def sputter(r):
    """the pump choking: a few uneven firings and two ragged coughs, then nothing"""
    out = np.zeros(ns(1.0))
    for d, a in ((0.0, 1.0), (0.085, 0.5), (0.21, 1.25), (0.27, 0.4), (0.4, 0.9), (0.58, 1.15), (0.8, 0.25)): place_m(out, putt(r, a, cough=a > 1.1), d)
    return out
def catch(r):
    """the engine catching: a strong first pop, a couple of stumbles, then it picks up (the bed carries on from 0.5 s)"""
    out = np.zeros(ns(0.6))
    for d, a in ((0.0, 1.25), (0.15, 0.7), (0.25, 1.0), (0.32, 0.85), (0.38, 0.9)): place_m(out, putt(r, a), d)
    return out
def clank(r, k=1.0):
    """the pump's crank handle: a ringing steel clank with a ratchet click"""
    t = tt(0.5)
    y = modal(0.5, [(r.uniform(560, 640), 0.7, 0.07), (r.uniform(1400, 1550), 0.6, 0.05), (r.uniform(2300, 2500), 0.4, 0.03), (3900, 0.2, 0.015)], r)
    y += bp(r.standard_normal(len(t)), 400, 6000) * np.exp(-t / 0.004) * 0.8
    return fades(y * k, 0.0005, 0.08)
def chirp(r, n=3):
    """a small bird at first light: a few soft 'tsip' chips"""
    out = np.zeros(ns(0.16 * n + 0.15)); tm = 0.0
    for j in range(n):
        L = r.uniform(0.04, 0.07); tl = tt(L)
        f = r.uniform(3800, 5200) * (1 - 0.3 * tl / L) if r.random() < 0.6 else r.uniform(3000, 4000) * (1 + 0.35 * tl / L)
        place_m(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tl / L) ** 2 * r.uniform(0.5, 1.0) * 0.3, tm); tm += r.uniform(0.1, 0.16)
    return out
def ice_crack(r):
    """he cracks the ice shell: a sharp crisp 'krk' of fractures racing through it, with a short glassy ring"""
    out = np.zeros(ns(0.7))
    for i in range(8):
        tm = 0.0 if i == 0 else i * 0.005 + abs(r.normal(0, 0.012))
        x = modal(0.06, [(r.uniform(1600, 3600), 1.0, 0.005), (r.uniform(3800, 7500), 0.6, 0.0025)], r) + r.standard_normal(ns(0.06)) * np.exp(-tt(0.06) / 0.0012)
        place_m(out, x * (1.0 if i == 0 else r.uniform(0.3, 0.75)), tm)
    out = hp(out, 900)
    place_m(out, modal(0.6, [(2870, 0.18, 0.1), (4630, 0.12, 0.07), (6950, 0.06, 0.04)], r), 0.002)
    return fades(out, 0.0003, 0.1)
def ice_shards(r, dur=1.1):
    """the broken shell falling away: shards tinkling off the orange, then landing softly on the dirt"""
    out = np.zeros(ns(dur))
    for _ in range(7): place_m(out, G.clink(r, r.uniform(2800, 6000), 0.08, 0.7) * r.uniform(0.2, 0.5), r.uniform(0.0, 0.35))
    for _ in range(6):
        c = tt(0.05); place_m(out, bp(r.standard_normal(len(c)), 400, 3000) * np.exp(-c / 0.006) * r.uniform(0.2, 0.45) + G.clink(r, r.uniform(2000, 4000), 0.05, 0.5) * 0.15, r.uniform(0.5, 0.95))
    return fades(out, 0.001, 0.05)
def tada_sparkle(r):
    """a small 'ta-da' twinkle: a pickup glock note, then a bright little chord shimmer (the 'DA' at 0.15 s)"""
    out = np.zeros(ns(1.5)); place_m(out, I.glock(I.m2f(91), 0.4, r, 0.5), 0.0)
    for k, m in enumerate((96, 100, 103, 108)): place_m(out, I.glock(I.m2f(m), 0.45, r, 1.2), 0.15 + 0.025 * k)
    return out * 0.2
def frost_creak(r):
    """frozen branches under their load of frozen fruit: a slow stiff creak with a crisp frosty crackle on top"""
    c = G.creak(0.8, r, rate0=55, rate1=85, modes=G.WOOD, shape_pts=[(0, 0), (0.3, 1), (0.8, 0.8), (1, 0)], rough=0.18, noise=0.04, scale=1.5)
    return (c * 0.6 + ice_crackle(0.8, r, peak=0.45, width=0.3, rate=45, tink=0.0) * 0.5) * 4
def plink(r):
    """a startle 'plink': the sweat drop popping out (a quick rising blip with a glassy top)"""
    c = tt(0.12)
    y = np.sin(2 * np.pi * np.cumsum(900 + 1300 * np.clip(c / 0.04, 0, 1)) / SR) * np.exp(-c / 0.025) * 0.3 + modal(0.12, [(4400, 0.06, 0.02)], r)
    return fades(y * 3, 0.001, 0.02)
def swell(r, dur=1.5, peak=0.38, f=196.0):
    """a warm 'whoom': a soft swell of a round low chord and breath up to `peak`, then glowing away"""
    t = tt(dur); env = np.where(t < peak, np.sin(np.pi / 2 * np.clip(t / peak, 0, 1)) ** 2, np.exp(-(t - peak) / 0.4))
    y = np.zeros(len(t))
    for m, g in ((1.0, 1.0), (1.5, 0.5), (2.0, 0.35)):
        ph = 2 * np.pi * np.cumsum(f * m * (1 + 0.03 * np.clip(t / peak, 0, 1)) * (1 + 0.003 * np.sin(2 * np.pi * 5 * t))) / SR
        y += sum(np.sin(h * ph) / h ** 1.6 for h in range(1, 6)) * g
    return fades((lp(y, 1600) * 0.24 + bp(colored(len(t), r, 0.5), 250, 2500) * 0.2) * env, 0.01, 0.1)
def warmer_click(r):
    """flexing the little metal disc in a hand warmer: a bright 'tick' as it gives, then the 'clack' as it snaps through"""
    out = np.zeros(ns(0.25))
    for d, f, a in ((0.0, 3600, 0.55), (0.075, 2500, 1.0)):
        c = tt(0.05); place_m(out, (modal(0.05, [(f, 0.5, 0.005), (f * 1.83, 0.25, 0.003)], r) + r.standard_normal(len(c)) * np.exp(-c / 0.0008) * 0.5) * a, d)
    return fades(hp(out, 800) * 3, 0.0003, 0.03)

def build_sfx():
    r = rng(1818); rows = []
    PAD = ns(4.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0, hit_big=False, bed=False, lead=0.0):
        """add a cue whose sync point (the time listed) is t; `lead` starts the sound that much earlier"""
        if hit_big: g -= 5.0  # big hits sit back, Ricks-style
        if not bed: assert not any(a - 0.05 <= t - lead <= b for a, b in QUOTE), f"{name} at {t:.2f} lands on the quoted line"
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t - lead + PAD / SR, dbg(g)); rows.append((t, name, g))
    # beds per shot: crossfaded (equal power) over the 6-frame dissolves, switched on the hard cut
    firings = engine_firings(r)
    for i, (a, b, rig) in enumerate(SHOTS):
        sid, last = i + 1, i == len(SHOTS) - 1
        e = DUR if last else (b if sid + 1 in HARD else b + XF); n = ns(e) - ns(a); d = n / SR
        env = np.ones(n); k = ns(XF); q = ns(0.003)
        if sid > 1: env[: (q if sid in HARD else k)] *= np.sin(np.linspace(0, np.pi / 2, q if sid in HARD else k))
        if last: env[-ns(1.0):] *= np.cos(np.linspace(0, np.pi / 2, ns(1.0)))
        else: env[-(q if sid + 1 in HARD else k):] *= np.cos(np.linspace(0, np.pi / 2, q if sid + 1 in HARD else k))
        for name, fn, g in beds(sid, r, firings): put(f"{name} (bed, shot {sid}, {rig})", padded(fn, a, d) * env, a, g + (-2 if sid in HARD else 0), bed=True)
    # 1 the hook: fly in over the glazed orchard; the ice glints on "ice"
    put("opening fly-in whoosh", G.whoosh(1.3, r, peak=0.35, f_lo=300, f_hi=2000), 0.0, -19)
    put("ice sparkle tings", ice_tings(r), EV["ice"], -21, 0.2, lead=0.08)
    # 3 the neighbour lights his barrels: a soft fwump as each one catches (the first by his torch, the rest further off)
    nth = {tl: k + 1 for k, tl in enumerate(sorted(LIT))}
    for tl, g, p in zip(LIT, (-17, -21, -23, -22, -23), (-0.1, 0.35, 0.5, 0.2, 0.4)):
        put(f"fwump: fire barrel {nth[tl]} of 5 catches{' (by his torch)' if nth[tl] == 1 else ''}", fwump(r), tl, g, p)
    # 4 the valve, the pipe filling, the sprinklers burst on
    put("valve wheel squeak", valve_squeak(r), EV["switches"] - 0.06, -21, -0.1)
    put("pipe gurgle", gurgle(r), EV["switches"] + 0.24, -27, -0.2)
    put("sprinklers burst on", spray_burst(r), SPRAY_ON, -18.5, hit_big=True, lead=0.14)
    # 6 midnight: the ice glazes over the orange; a ting on "candy"
    put("ice forming over the orange: crackle and tinkle (16.1-18.0, densest here)", ice_crackle(1.9, r, peak=0.4, width=0.28, rate=70, tink=0.12), EV["glazed"], -20, 0.1, lead=0.76)
    put("candy sparkle ting", ting(r, 4186), EV["candy"], -17, 0.2)
    # 7 the friends arrive (story.py: each walks to his seat from "friends" - 0.1 + 0.12 i to "watch" + 0.1 + 0.12 i), chairs, snacks
    for i in range(3): put(f"footsteps on dirt (friend {i + 1})", dirt_steps(0.9, r, rate=3.8, k=0.8, p0=0.5 - 0.1 * i, p1=-0.2 + 0.3 * i), EV["friends"] - 0.1 + 0.12 * i, -17)
    for i in range(3): put("camp chair clacks open", chair_clack(r), EV["watch"] + 0.08 + 0.14 * i, -17, -0.3 + 0.3 * i)
    put("crisp packet crinkle", crinkle(r), EV["snacks"], -16, 0.2, lead=0.04)
    # 9 the pump chokes; he runs out in his pajamas; cranks it; it catches
    put("pump engine sputters and chokes", sputter(r), EV["chokes"], -16.5, lead=EV["chokes"] - CHOKE)
    put("running footsteps (to 27.45)", dirt_steps(27.45 - EV["runs"], r, rate=4.8, k=1.0, p0=-0.5, p1=0.0), EV["runs"], -14.5)
    put("crank clank", clank(r), EV["keep"], -19, 0.1); put("crank clank", clank(r, 0.8), EV["keep"] + 0.17, -19, 0.1)
    put("pump engine catches", catch(r), CATCH, -13)
    # 10 sunrise: a few soft chirps; he cracks the ice, the shards fall; the orange is fine
    for t0, p in ((EV["sunrise2"] + 0.3, -0.5), (EV["orange"] - 0.25, 0.5), (EV["orange"] + 0.55, -0.3)): put("bird chirps", chirp(r, 3), t0, -19, p)
    put("ice cracks", ice_crack(r), EV["cracks"], -13, 0.05, hit_big=True)
    put("ice shards fall", ice_shards(r), EV["cracks"] + 0.06, -21, 0.1)
    put("ta-da sparkle", tada_sparkle(r), EV["fine"], -17, 0.2, lead=0.15)
    # 11 next door, frozen solid: a frosty creak; the startle sweat drop
    put("frosty creak", frost_creak(r), EV["nextdoor"] + 0.3, -19, 0.2)
    put("startle plink (sweat drop)", plink(r), EV["frozen"] - 0.05, -16.5, 0.25)
    # 12 why? the camera cranes up over both groves
    put("crane-up whoosh", G.whoosh(1.8, r, peak=0.8, f_lo=250, f_hi=1500, width=0.9, tail=0.6), SHOTS[11][0], -27)
    # 13 macro: water freezing on the orange gives off heat
    put("water freezing on the orange: fine crackle (through shot 13)", ice_crackle(SHOTS[12][1] - SHOTS[12][0] - 0.1, r, peak=0.35, width=0.45, rate=30, tink=0.08), SHOTS[12][0] + 0.05, -20, -0.1)
    put("warm whoom swell (up to 'heat', 40.98)", swell(r, 1.6, EV["heat"] - EV["gives"], 196.0), EV["gives"], -15, hit_big=True)
    # 14 the thermometers: the air one slides below zero, the orange stays at zero
    put("air thermometer slides down: quiet slide whistle (43.3-45.0)", Y.slide_whistle(1.7, 1500, 520), 43.3, -25, -0.3)
    put("ding: zero", Y.ding(r, 1568), EV["zero"], -19, 0.2)
    # 15-16 the hand warmer: click, crystals, glow
    put("hand-warmer disc tick-clack", warmer_click(r), EV["clicked"], -18.5, 0.15, lead=0.02)
    put("crystallising crackle (50.5-52.0)", ice_crackle(1.5, r, peak=0.5, width=0.32, rate=110, tink=0.12, hi=(3500, 7500)), 50.5, -22)
    put("warm glow swell (peaks on 'hot')", swell(r, 1.4, 0.3, 262.0), EV["hot"], -15, hit_big=True, lead=0.25)
    # 17 same trick
    put("sparkle", sparkle_sfx(r, 5) * 0.2, EV["same"], -16, 0.2)
    # 18 next cold night: the neighbour's sprinklers are on first
    put("neighbour's sprinklers burst on", spray_burst(r), SPRAY2_ON, -18.5, 0.2, hit_big=True, lead=0.14)
    return big[:, PAD:PAD + N], rows

def build_music(vref):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", MUSIC, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    m0 = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.astype(np.float64)
    m = np.zeros((2, N)); n = min(N, m0.shape[1]); m[:, :n] = m0[:, :n]
    words = json.load(open(os.path.join(VOICE, "words.json")))
    m *= dbg(Y.duck_env(words))[None, :]  # -3 dB under speech, back up in the gaps
    m[:, :ns(0.15)] *= np.linspace(0, 1, ns(0.15))[None, :]
    fo = ns(1.0); m[:, N - fo:] *= np.linspace(1, 0, fo)[None, :] ** 1.5
    return m * dbg(vref - 10.0 - lufs(m))

def main():
    t0 = time.time(); out = sys.argv[1]; os.makedirs(CUES, exist_ok=True)
    # the same light voice EQ as the pointing short: the boomy low-mids thinned, a little presence and air; resampled to SR
    vfx = os.path.splitext(VOICE_WAV)[0] + "_fx.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", VOICE_WAV, "-af", "highpass=f=90,equalizer=f=220:t=q:w=1.0:g=-2.5,equalizer=f=3200:t=q:w=1.2:g=2.5,highshelf=f=9000:g=1.5",
                    "-ar", str(SR), vfx], check=True)
    x, sr = read_wav(vfx)
    v1 = x[0] if x.shape[0] == 1 else x.mean(0)
    assert sr == SR, sr
    vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS, {DUR:.2f} s ({TOTAL} frames), shots at {[round(b, 2) for b in B[1:-1]]}")
    s, rows = build_sfx(); s = hp(s, 120, order=4)  # no sub boom
    s *= dbg(vref - 20.0 - lufs(s)); log(f"sfx {lufs(s):.2f} LUFS")
    m = build_music(vref); log(f"music {lufs(m):.2f} LUFS")
    mix0 = v + s + m; Gm = -14.0 - lufs(mix0)
    for _ in range(6):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    y = fades(y, 0.0, 0.004); assert y.shape == (2, N); write_wav(out, y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(CUES, "cues.md"), "w") as f:
        f.write('# Oranges short: sound cues\n\nVoice (Kokoro am_michael) + "Fluffing a Duck" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0 License, http://creativecommons.org/licenses/by/4.0/ (bed at voice -10 LU, ducked 3 dB under speech, fades out over the last 1 s) + quiet SFX (key hits only, no fake voices; high-passed 120 Hz, voice -20 LU, big hits -5 dB; beds crossfade over the 6-frame dissolves and switch on the hard cut into shot 5, the quoted line, which gets no hits), mixed to -14 LUFS.\n\n'
                'Made by iceland-short/audio/oranges_audio.py. Times are seconds from the start (30 fps, 1818 frames, 60.6 s); dB is the gain of the cue inside the SFX stem.\n\n## SFX\n'
                + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n## Music credit\n\n\"Fluffing a Duck\" Kevin MacLeod (incompetech.com)\nLicensed under Creative Commons: By Attribution 4.0 License\nhttp://creativecommons.org/licenses/by/4.0/\n")
        f.write("\n## Loudness (ffmpeg ebur128)\n\n```\n" + ffmpeg_ebur(out) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
