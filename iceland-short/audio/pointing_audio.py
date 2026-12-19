# Sound for "Why Japanese Train Drivers Point at Nothing": Michael's voice + a "Fluffing a Duck" bed + quiet SFX, mixed to -14 LUFS.
# Beds per set: the driver's cab (a fan hum; with speed the inverter whine climbing in pitch, the motor growl, air rush and
# soft rail clacks under the floor; the platform through the window when stopped), the open-air Tokyo platform (a breeze
# under the canopy, the far city, a murmuring crowd, footsteps, an original 4-note departure chime; the train sailing past
# the stop line in 12 and pulling in to stop in 18), the research lab (room tone, a fan). Beds crossfade over the 6-frame
# dissolves and switch on the hard cuts (4, 8, 17). Hits: a swish and a pop on every pointing yell, a green-signal ting,
# the speed needle, watch ticks, a sweat drop, a ghostly wooo, a sparkle, the rush-past and brake squeal, the passengers'
# ohh and aww, a snore, four rising dings and a chime, a slide-whistle chart drop, a ta-da, a phone shutter, a little laugh.
# The 10/10 pass adds: a fly-in whoosh on the opening, steam from the purple trainer's ears, the lab's tick dings and
# cross buzzes, the phone's record beep, a push into its screen, and a ting when the tourist points too.
# SFX (trimmed to the key hits on request: no fake voices, no clutter) are high-passed at 120 Hz and sit 20 LU under the voice with big hits a further 5 dB down (quiet, like Ricks Clips, not booming).
# Music: "Fluffing a Duck" Kevin MacLeod (incompetech.com)
#        Licensed under Creative Commons: By Attribution 4.0 License, http://creativecommons.org/licenses/by/4.0/
#        Ducked ~3 dB under speech, bed at voice -10 LU, fades out over the last 1 s.
# Voice: pointing_voice_fit.wav in the session scratchpad (Kokoro am_michael read at 1.15 and fitted line by line into the 1.33 read's slots
# by fit_voice.py, 48 kHz, 59.5 s from t = 0; brightened in main()); word times in
# pointing-short/voice/words.json, lines in voice_raw_lines.json (role T = the trainer's calls), EV and END from timing.ts.
# usage: python3 pointing_audio.py <out.wav>
import os, re, sys, json, time, subprocess
import numpy as np
import iceland_audio as A
from iceland_audio import sparkle_sfx, place_m
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, bp, st, read_wav, write_wav, colored, tt, modal, widen, make_ir, convolve_st
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur
import yahoo_audio as Y

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "pointing-short", "voice")
VOICE_WAV = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/voices/pointing_voice_fit.wav"
CUES = os.path.join(HERE, "..", "..", "pointing-short", "audio")
TIMING = os.path.join(HERE, "..", "src", "videos", "pointing", "timing.ts")
MUSIC = "/root/.claude/uploads/14c48f94-a140-56ed-b6ca-442231532eb8/953a4c17-Fluffing_a_Duck.mp3"
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

# timings: lines (with roles) from the voice read, key words and the end from the generated timing.ts
LINES = json.load(open(os.path.join(VOICE, "voice_raw_lines.json")))
_src = open(TIMING).read()
EV = json.loads(re.sub(r"(\w+):", r'"\1":', re.search(r"export const EV = (\{.*?\});", _src).group(1)))
END = float(re.search(r"export const END = ([\d.]+);", _src).group(1))
FPS = 30
TOTAL = round(END * FPS)  # 1797 frames
DUR = TOTAL / FPS
N = ns(DUR)
A.DUR, A.N = DUR, N
Y.DUR, Y.N = DUR, N

# shots (story.ts): a join just after line n starts; 6-frame dissolves except the hard cuts on the quoted calls
def Aj(n, d=0.1): return round((LINES[n - 1]["s"] + d) * FPS) / FPS
B = [0, Aj(2), Aj(3), Aj(4, 0), Aj(5), Aj(6), Aj(10), Aj(11, 0), Aj(12), Aj(13), Aj(14), Aj(15), Aj(16), Aj(17), Aj(18), Aj(19), Aj(20, 0), Aj(21), DUR]
SET = ["cab", "platform", "cab", "cab", "cab", "cab", "cab", "cab", "cab", "platform", "cab", "platform", "cab", "cab", "lab", "cab", "cab", "platform"]
SHOTS = [(B[i], B[i + 1], SET[i]) for i in range(18)]
HARD = {4, 8, 17}
XF = 6 / FPS
VMAX = 60 / 3.6  # speed 1.0 = sixty km/h ("Speed, sixty!")
# cab shots: (speed points (abs s, 0..1), platform bleed through the window, trim dB); stopped = no speed points
CAB = {1: ([(0, 0.03), (B[1], 0.42)], 0.12, 0), 3: (None, 0.12, 0), 4: (None, 0.12, 1), 5: ([(B[4], 0.02), (B[5], 0.3)], 0.1, -2),
       6: ([(B[5], 0.85), (EV["speed"], 1.0)], 0, 0), 7: ([(B[6], 0.34), (B[7], 0.3)], 0.1, 0), 8: ([(B[7], 0.3), (B[8], 0.28)], 0.1, 1),
       9: ([(B[8], 0.28), (B[9], 0.25)], 0.1, 0), 11: ([(0, 0.7)], 0, 0), 13: ([(B[12], 0.39), (B[13], 0.22)], 0.1, 0), 14: ([(0, 0.65)], 0, -1),
       16: (None, 0.12, 0), 17: (None, 0.12, 1)}
STOP_IN = EV["weird"] + 0.2  # shot 18: the train decelerates onto the stop marker (story.ts trainFront)
def arriving(t): return 4.2 * 0.9 * np.maximum(0.0, STOP_IN - t) / VMAX

def curve(t0, dur, pts):
    if pts is None: return np.zeros(ns(dur))
    return np.interp(t0 + tt(dur), [p[0] for p in pts], [p[1] for p in pts])
def padded(fn, t0, dur, pad=0.6):
    """render a bed with handles either side and keep the middle, so its own fades never dip at a join"""
    return fn(t0 - pad, dur + 2 * pad)[:, ns(pad): ns(pad) + ns(dur)]

# ---------------------------------------------------------------- beds
def clack(r, k=1.0):
    """one wheel over a rail joint: a dull steel 'tk' with a little body"""
    t = tt(0.12)
    return fades((G.clink(r, r.uniform(650, 1000), 0.12, 0.35) * 0.5 + bp(r.standard_normal(len(t)), 180, 1200) * np.exp(-t / 0.012) * 0.6) * k, 0.0005, 0.02)
def rail_clacks(sp, r, every=12.5, pattern=(0.0, 2.5)):
    """'ta-tan' as the bogies cross the joints: one group every `every` metres travelled (distance integrated from speed)"""
    n = len(sp); y = np.zeros(n); x = np.cumsum(sp) * VMAX / SR + r.uniform(0, every)
    for j, off in enumerate(pattern):
        marks = np.arange(np.ceil((x[0] - off) / every), np.floor((x[-1] - off) / every) + 1) * every + off
        for i in np.searchsorted(x, marks):
            if i >= n or sp[i] < 0.03: continue
            c = clack(r, (0.35 + 0.65 * min(1.0, sp[i])) * (1.0 if j % 2 == 0 else 0.8)); m = min(len(c), n - i); y[i:i + m] += c[:m]
    return y
def whine(sp, k=1.0):
    """the VVVF inverter: a tone that climbs with speed, silent when stopped"""
    on = np.clip(sp / 0.12, 0, 1) ** 2; ph = 2 * np.pi * np.cumsum(240 + 1000 * sp) / SR
    return (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * 0.035 * on * (0.5 + 0.5 * sp) * k
def hum(dur, r):
    """a standing train's auxiliaries: fans and a transformer hum"""
    t = tt(dur); return lp(colored(ns(dur), r, 1.0), 800) * 0.1 + np.sin(2 * np.pi * 180 * t) * 0.006 + np.sin(2 * np.pi * 360 * t) * 0.004
def footsteps(dur, r):
    """people walking by on the platform: short runs of soft steps, here and there"""
    n = ns(dur); out = np.zeros((2, n))
    for _ in range(max(1, int(dur / 1.4))):
        d = r.uniform(1.2, 2.8); x = lp(Y.steps(d, r, rate=r.uniform(1.8, 2.3), k=r.uniform(0.4, 0.9)), 3500) * np.sin(np.pi * tt(d) / d) ** 0.5
        place(out, pan(x, r.uniform(-0.8, 0.8)), r.uniform(-0.5, dur - 0.5))
    return out
def platform(dur, r, people=10, steps=True):
    """the open-air platform: a breeze under the canopy, the far city, a distant murmuring crowd, footsteps"""
    y = G.breeze(dur, r, level=0.5, gust=0.2, bright=1200) + st(lp(colored(ns(dur), r, 1.0), 350) * 0.15)
    for p in (-0.55, 0.55): y += pan(Y.murmur(dur, r, people // 2), p) * 0.12
    if steps: y += footsteps(dur, r) * 0.7
    return y
def cab(t0, dur, r, pts, bleed=0.0):
    """the driver's cab: the fan hum always; with speed the inverter whine, motor growl, air rush and soft rail clacks"""
    n = ns(dur); sp = curve(t0, dur, pts)
    growl = bp(colored(n, r, 1.0), 130, 600) * 0.3 * sp; rush = bp(colored(n, r, 0.5), 600, 3500) * 0.05 * sp ** 1.5
    y = widen(hum(dur, r) + growl + rush, r, 9, 0.6) + st(whine(sp)) + st(rail_clacks(sp, r) * 0.45)
    if bleed: y += lp(platform(dur, r, 4, steps=False), 1400) * bleed
    return y
def train_by(t0, dur, r, sp_fn, k=1.0):
    """our train rolling along the platform, heard from outside: whine, wheel roar, the bogies over the joints"""
    n = ns(dur); sp = sp_fn(t0 + tt(dur))
    roar = bp(colored(n, r, 0.8), 150, 1800) * 0.35 * sp
    y = st(whine(sp, 1.6) + roar + hum(dur, r) * 0.6) + st(rail_clacks(sp, r, 25.0, (0.0, 2.5, 5.0, 7.5)) * 0.7)
    return y * k
def lab(dur, r):
    """the research lab: room tone, a computer fan, a faint fluorescent hum"""
    t = tt(dur)
    return Y.room_tone(dur, r) + st(bp(colored(ns(dur), r, 0.8), 300, 2500) * 0.02 + np.sin(2 * np.pi * 120 * t) * 0.006 + np.sin(2 * np.pi * 240 * t) * 0.004)
def departure_chime(r):
    """the platform's departure melody: an original 4-note bell phrase (D6 F#6 B5 E6) through the PA, a little canopy echo"""
    out = np.zeros(ns(2.8))
    for f, t0, tau in ((1175, 0.0, 0.35), (1480, 0.22, 0.35), (988, 0.44, 0.35), (1319, 0.66, 0.8)):
        place_m(out, modal(1.8, [(f, 1.0, tau), (f * 2.0, 0.3, tau * 0.5), (f * 3.0, 0.08, 0.08)], r) * 0.22, t0)
    out = bp(out, 400, 5000); y = out.copy()
    for d, g in ((0.17, 0.3), (0.36, 0.14)): y[ns(d):] += out[: len(out) - ns(d)] * g
    return fades(y, 0.002, 0.3)

# ---------------------------------------------------------------- hits
def ting(r, f=3136):
    """the green signal: a small glassy ting"""
    return fades(modal(0.8, [(f, 1.0, 0.25), (f * 2.76, 0.35, 0.08), (f * 5.4, 0.12, 0.04)], r) * 0.3, 0.001, 0.05)
def needle(r, dur=0.55):
    """the speed needle swinging up to sixty: a rising whirr with fine detent ticks, a tiny 'tk' as it settles"""
    t = tt(dur); u = t / dur; e = 1 - (1 - u) ** 2.5
    y = np.sin(2 * np.pi * np.cumsum(500 + 900 * e) / SR) * 0.12 * np.sin(np.pi * u) ** 0.5
    out = np.zeros(ns(dur + 0.1)); out[: len(y)] += y
    for k in range(1, 12):
        c = tt(0.012); place_m(out, np.sin(2 * np.pi * 3200 * c) * np.exp(-c / 0.002) * 0.08, float(np.interp(k / 12, e, t)))
    c = tt(0.04); place_m(out, np.sin(2 * np.pi * 2400 * c) * np.exp(-c / 0.005) * 0.3, dur)
    return fades(out, 0.003, 0.02)
def watch_ticks(r, n=3, period=0.2):
    """a pocket watch: tick, tock, tick"""
    out = np.zeros(ns(n * period + 0.05))
    for k in range(n):
        c = tt(0.03); place_m(out, (np.sin(2 * np.pi * (3000 if k % 2 == 0 else 2300) * c) * np.exp(-c / 0.004) + hp(r.standard_normal(len(c)), 3000) * np.exp(-c / 0.001) * 0.5) * 0.3, k * period)
    return out
def sweat(r):
    """a cartoon sweat drop: a little slide down the brow and a 'plip'"""
    d = 0.28; t = tt(d); slide = np.sin(2 * np.pi * np.cumsum(1900 * 0.5 ** (t / d)) / SR) * np.sin(np.pi * t / d) ** 0.8 * 0.15
    c = tt(0.08); plip = np.sin(2 * np.pi * np.cumsum(700 + 1100 * np.clip(c / 0.05, 0, 1)) / SR) * np.exp(-c / 0.018) * 0.3
    out = np.zeros(ns(0.4)); place_m(out, slide, 0.0); place_m(out, plip, 0.27)
    return fades(out, 0.005, 0.02)
def ghost(r, dur=1.3):
    """a cartoon ghost 'wooo': a breathy 'oo' and a theremin swooping up and down with a wide wobble, in a little hall"""
    n = ns(dur); t = tt(dur); u = t / dur
    f0 = 300 * (1 + 0.55 * np.sin(np.pi * u) ** 1.2 - 0.15 * u) * (1 + 0.035 * np.sin(2 * np.pi * 5.5 * t))
    amp = np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)
    v = G.vox(f0, G.vowel_track(n, [(0, "u"), (dur, "u")]), amp, r, 1.0, tilt=1.4, breath=0.5) * 0.08
    th = np.sin(2 * np.pi * np.cumsum(2 * f0) / SR) * amp * 0.12
    x = np.concatenate([v + th, np.zeros(ns(1.0))])
    return st(x) * 0.8 + convolve_st(x, make_ir(1.1, 29)) * 0.35
def rush(r, dur=1.6, c=0.55):
    """the cab nose sweeping past the stop line: a swelling air-and-wheel rush, the whine dropping as it passes"""
    t = tt(dur); env = np.exp(-((t - c) / (dur * 0.2)) ** 2)
    f = 900 * (1 - 0.06 * np.tanh((t - c) / 0.08))
    return G.whoosh(dur, r, peak=c, f_lo=250, f_hi=1800, width=1.0, tail=0.35) + np.sin(2 * np.pi * np.cumsum(f) / SR) * env * 0.05
def squeal(r, dur=1.4, f0=2900):
    """steel brakes biting: a thin wobbling 'eee' that sags as the train slows"""
    t = tt(dur); ph = 2 * np.pi * np.cumsum(f0 * (1 - 0.06 * t / dur) * (1 + 0.006 * np.sin(2 * np.pi * 7 * t))) / SR
    env = np.clip(t / 0.12, 0, 1) * np.clip((dur - t) / 0.5, 0, 1) * (0.75 + 0.25 * np.sin(2 * np.pi * 3.3 * t))
    return fades((np.sin(ph) * 0.1 + np.sin(1.48 * ph) * 0.035 + hp(r.standard_normal(len(t)), 3000) * 0.015) * env, 0.01, 0.05)
def air_hiss(r, dur=0.7):
    """the brakes letting go once stopped: 'pssh'"""
    t = tt(dur); return fades(hp(r.standard_normal(len(t)), 2500) * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.22) * 0.15, 0.002, 0.08)
def ohh(r, voices=14, kind="ohh"):
    """a train-load of passengers: 'ohh!' (or a sinking 'aww'), men and women, a breathy 'h' in front"""
    out = np.zeros((2, ns(1.1)))
    for k in range(voices):
        man = r.random() < 0.5; base = r.uniform(105, 140) if man else r.uniform(190, 250); sc = r.uniform(0.95, 1.05) if man else r.uniform(1.12, 1.2)
        d = r.uniform(0.45, 0.65); n = ns(d); t = np.arange(n) / SR
        if kind == "ohh": f0 = base * G._track(n, [(0, 1.1), (d * 0.3, 1.35), (d, 0.95)], t); segs = [(0, "o"), (d * 0.5, "o"), (d, "U")]
        else: f0 = base * G._track(n, [(0, 1.3), (d * 0.25, 1.25), (d, 0.8)], t); segs = [(0, "a"), (d * 0.4, "A"), (d, "o")]
        y = G.vox(f0, G.vowel_track(n, segs), np.clip(t / 0.04, 0, 1) * np.clip((d - t) / 0.2, 0, 1), r, sc, tilt=1.0, breath=0.35)
        y = np.concatenate([hp(r.standard_normal(ns(0.04)), 1200) * np.linspace(0, 0.25, ns(0.04)), y])
        place(out, pan(y, r.uniform(-0.8, 0.8)) * r.uniform(0.5, 1.0), abs(r.normal(0, 0.03)))
    return lp(out, 4000) / voices ** 0.5
def snore(r):
    """a cartoon snore: a rattly breath in ('hhnnkk') and a whistled breath out ('pheeew')"""
    di = 0.75; t = tt(di); u = t / di
    rattle = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 28 * t))
    f0 = 90 + 25 * u; buzz = G.vox(f0, G.vowel_track(len(t), [(0, "er"), (di, "U")]), rattle * np.sin(np.pi * u) ** 0.7, r, 1.0, tilt=1.1, breath=0.6) * 0.12
    inhale = bp(r.standard_normal(len(t)), 250, 1800) * (0.3 + 0.7 * rattle) * np.sin(np.pi * u) ** 0.7 * 0.3 + buzz
    de = 0.7; c = tt(de); w = np.sin(np.pi * c / de)
    exhale = (np.sin(2 * np.pi * np.cumsum(1100 * 0.75 ** (c / de)) / SR) * 0.12 + bp(r.standard_normal(len(c)), 800, 3000) * 0.1) * w
    out = np.zeros(ns(di + de + 0.15)); place_m(out, inhale, 0.0); place_m(out, exhale, di + 0.1)
    return fades(out, 0.01, 0.05)
def chime(r):
    """everything agrees: a bright quick arpeggio up to a ringing top note"""
    out = np.zeros(ns(1.6))
    for k, f in enumerate((2093, 2637, 3136, 4186)):
        place_m(out, modal(1.4, [(f, 1.0, 0.6 if k == 3 else 0.35), (f * 2.0, 0.2, 0.15)], r) * 0.2, k * 0.05)
    return out
def tada(r):
    """a little brass 'ta-DAA!': a short pickup chord and a held major chord"""
    out = np.zeros(ns(1.3))
    for notes, t0, d in (((392, 494, 587), 0.0, 0.13), ((523, 659, 784, 1047), 0.16, 0.95)):
        t = tt(d); env = np.clip(t / 0.015, 0, 1) * np.clip((d - t) / 0.12, 0, 1) * (1 - 0.3 * t / d)
        for f in notes:
            ph = 2 * np.pi * np.cumsum(f * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t))) / SR
            place_m(out, lp(sum(np.sin(h * ph) / h ** 1.1 for h in range(1, 9)) * env * 0.06, 3000), t0)
    return fades(out, 0.002, 0.05)
def phone_shutter(r):
    """a phone camera 'ka-chk': two crisp clicks"""
    out = np.zeros(ns(0.2))
    for k, (d, f) in enumerate(((0.0, 2400), (0.065, 1700))):
        t = tt(0.05); place_m(out, (bp(r.standard_normal(len(t)), 1000, 7000) * np.exp(-t / 0.004) * 0.6 + np.sin(2 * np.pi * f * t) * np.exp(-t / 0.008) * 0.2) * (1.0, 0.8)[k], d)
    return out
def chuckle(r, n=4):
    """a small 'heh-heh-heh' from the tourist"""
    out = np.zeros(ns(n * 0.15 + 0.2))
    for k in range(n):
        d = 0.09 + 0.02 * r.random(); m = ns(d); t = np.arange(m) / SR
        f0 = 185 * (1.15 - 0.05 * k) * G._track(m, [(0, 1.05), (d, 0.9)], t)
        y = G.vox(f0, G.vowel_track(m, [(0, "E"), (d, "A")]), np.clip(t / 0.01, 0, 1) * np.clip((d - t) / 0.04, 0, 1), r, 1.1, tilt=1.0, breath=0.6)
        g = 1.0 - 0.13 * k; place_m(out, hp(r.standard_normal(ns(0.03)), 1500) * 0.3 * g, k * 0.15); place_m(out, y * 0.3 * g, k * 0.15 + 0.02)
    return fades(out, 0.002, 0.03)

def buzz(r, dur=0.16, f=150):
    """a quiz 'bzzt' for a wrong answer (the lab's red crosses): a soft square buzz"""
    t = tt(dur); sq = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sin(2 * np.pi * 2 * f * t) * 0.2
    return fades(lp(sq, 2400) * np.clip(t / 0.005, 0, 1) * np.exp(-t / 0.12) * 0.22, 0.003, 0.03)
def rec_beep(r):
    """the tourist's phone starting to record: two quick soft beeps"""
    out = np.zeros(ns(0.3))
    for k, f in enumerate((1175, 1568)):
        t = tt(0.07); place_m(out, np.sin(2 * np.pi * f * t) * np.clip(t / 0.004, 0, 1) * np.clip((0.07 - t) / 0.02, 0, 1) * 0.22, k * 0.11)
    return out
def steam(r):
    """steam blowing from the trainer's ears: two hissing kettle puffs"""
    out = np.zeros(ns(1.0))
    for k, d in enumerate((0.0, 0.42)):
        t = tt(0.45); e = np.clip(t / 0.03, 0, 1) * np.exp(-t / 0.16)
        place_m(out, bp(r.standard_normal(len(t)), 2500, 9000) * e * 0.16 * (1.0, 0.85)[k], d)
    return fades(out, 0.002, 0.05)

def build_sfx():
    r = rng(1797); rows = []
    PAD = ns(4.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0):
        if any(k in name for k in ("rush", "boom", "hit")): g -= 5.0  # big hits sit back, Ricks-style
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g))
    # beds per shot: crossfaded (equal power) over the 6-frame dissolves, switched on the hard cuts
    for i, (a, b, s) in enumerate(SHOTS):
        sid, last = i + 1, i == len(SHOTS) - 1
        e = DUR if last else (b if sid + 1 in HARD else b + XF); n = ns(e) - ns(a); d = n / SR
        env = np.ones(n); k = ns(XF); q = ns(0.003)
        if sid > 1: env[: (q if sid in HARD else k)] *= np.sin(np.linspace(0, np.pi / 2, q if sid in HARD else k))
        if last: env[-ns(1.0):] *= np.cos(np.linspace(0, np.pi / 2, ns(1.0)))
        else: env[-(q if sid + 1 in HARD else k):] *= np.cos(np.linspace(0, np.pi / 2, q if sid + 1 in HARD else k))
        if s == "cab":
            pts, bleed, trim = CAB[sid]
            put(f"cab bed, shot {sid} ({'stopped' if pts is None else 'speed %.2f-%.2f' % (pts[0][1], pts[-1][1])})", padded(lambda t0, dd: cab(t0, dd, r, pts, bleed), a, d) * env, a, -17 + trim)
        elif s == "platform":
            put(f"platform bed, shot {sid}", padded(lambda t0, dd: platform(dd, r), a, d) * env, a, -21)
            if sid == 10: put("train standing at the platform", padded(lambda t0, dd: st(hum(dd, r)), a, d) * env, a, -15)
            if sid == 12: put("train rolling past at 6.5 m/s", padded(lambda t0, dd: train_by(t0, dd, r, lambda t_: np.full(len(t_), 6.5 / VMAX)), a, d) * env, a, -14.5)
            if sid == 18: put("train pulling in, stopping at %.2f" % STOP_IN, padded(lambda t0, dd: train_by(t0, dd, r, arriving), a, d) * env, a, -11.5)
        else:
            put(f"lab room tone, shot {sid}", padded(lambda t0, dd: lab(dd, r), a, d) * env, a, -6.5)
    put("opening fly-in whoosh", G.whoosh(1.3, r, peak=0.35, f_lo=300, f_hi=2000), 0.0, -19)
    put("departure chime", departure_chime(r), B[1] + 0.3, -19, -0.3)
    # every pointing yell: the arm snaps out (swish) and lands (pop); the green signal answers with a ting
    calls = [EV["yell"]] + [l["s"] for l in LINES if l["role"] in ("T", "D")]  # yell, sig1, speed, ontime, clear, sig2
    for k, t in enumerate(calls):
        put("point pop", Y.pop(r, 1000 + 60 * (k % 3)), t, -15)
    for t in (EV["yell"], EV["points"], EV["sig2"]): put("green signal ting", ting(r), t + 0.07, -17.5, 0.3)
    # the desk: the needle up to sixty, the watch
    # is he okay?
    # the guard has seen a ghost; way cooler
    # the next station: we sail past the stop line, the brakes, the passengers
    put("brake squeal", squeal(r), EV["stop"] + 0.25, -15, -0.2)
    # the trainer turns purple and steams (film.ts: the flush passes 0.55 at shot 13 + 0.55 s)
    put("steam from the ears", steam(r), SHOTS[12][0] + 0.55, -19)
    # autopilot; eyes, hands, mouth, ears; all agree
    for k, (w, f) in enumerate(zip(("eyes", "handsE", "mouth", "ears"), (1047, 1319, 1568, 2093))): put(f"ding ({w})", Y.ding(r, f), EV[w], -21, -0.3 + 0.2 * k)
    put("agree chime", chime(r), EV["agree"], -21)
    # the lab: the chart drops, 85 %
    # the lab test: green ticks for the pointer, red crosses for the one who just looks (film.ts VT / VX)
    for d in (0.15, 0.6): put("tick ding", Y.ding(r, 2093), EV["tested"] + d, -22, 0.3)
    for d in (0.3, 0.75): put("cross buzz", buzz(r), EV["tested"] + d, -22, -0.3)
    put("chart drop slide", Y.slide_whistle(0.9, 1500, 400), EV["mistakes"], -19.5)
    # the tourist films the weird guy (film.ts PH): the phone starts recording, we push into its screen, and he points
    # at the signal himself
    put("phone record beep", rec_beep(r), EV["tourist"] + 0.15, -15, 0.2)
    put("push into the phone", G.whoosh(0.45, r, peak=0.3, f_lo=400, f_hi=2600), EV["yelling"] - 0.12, -22)
    put("tourist's point ting", ting(r), EV["hear2"] + 0.28, -17.5, -0.2)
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
    # the user heard Michael a bit deep and robotic here: the calmer fitted read (pointing-short/voice/fit_voice.py), with the
    # boomy low-mids thinned and a little presence and air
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
        f.write('# Pointing short: sound cues\n\nVoice (Kokoro am_michael) + "Fluffing a Duck" Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 (bed at voice -10 LU, ducked 3 dB under speech, fades out over the last 1 s) + quiet SFX (key hits only; high-passed 120 Hz, voice -20 LU, big hits -5 dB; beds crossfade over the 6-frame dissolves and switch on the hard cuts), mixed to -14 LUFS.\n\n## SFX\n'
                + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(out) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
