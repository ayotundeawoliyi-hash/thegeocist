# Sound for "The White Death": voice + SFX + a sparse tense pulse (low drone + timpani hits), mixed to -14 LUFS.
# Winter wind in every outdoor shot, a forest hush, marching boots for the Red Army column, rifle cracks, pings,
# shell bursts, the camp fire, the scope glint shimmer, snow crunch / packing, breath puffs, the hospital room tone,
# bullet whizzes, hat hits and falls into the snow, calendar page tears, the thermometer zoom, brass in the snow.
# Voice: whitedeath-short/voice/voice_raw.wav (Kokoro am_michael, 24 kHz -> 48 kHz), word times in words.json.
import os, time
import numpy as np
from scipy.signal import resample_poly
import iceland_audio as A
from iceland_audio import body_thud, sparkle_sfx, mx, boom
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, bp, st, read_wav, write_wav, colored, tt, modal, smooth_noise
import sfx_gen as G
import instruments as I
from mix import limiter, lufs, ffmpeg_ebur

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "whitedeath-short", "voice")
OUT = os.path.join(HERE, "..", "..", "whitedeath-short", "audio")
TOTAL = 1914
DUR = TOTAL / 30
N = ns(DUR)
A.DUR, A.N = DUR, N
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

def ding(r, f=1760):
    return modal(0.6, [(f, 1.0, 0.35), (f * 2.01, 0.3, 0.2)], r) * 0.35
def crack(r, dist=1.0):
    """rifle shot: a sharp supersonic crack, the muzzle thump, a long rolling echo off the forest"""
    t = tt(2.4)
    c = hp(r.standard_normal(len(t)), 1800) * np.exp(-t / 0.006) * 1.2
    th = lp(r.standard_normal(len(t)), 500) * np.exp(-t / 0.05) * 1.4 + boom(0.7, 2.4)[: len(t)] * 0.5
    echo = np.zeros(len(t))
    for k, (d, g) in enumerate([(0.18, 0.35), (0.42, 0.25), (0.75, 0.16), (1.1, 0.1)]):
        e = lp(r.standard_normal(len(t)), 1200 - k * 200) * np.exp(-t / 0.12) * g
        echo[ns(d):] += e[: len(t) - ns(d)]
    y = c * (1 / dist) + th + echo * (0.8 + 0.4 * dist)
    return fades(lp(y, 9000 / dist), 0.0005, 0.2)
def ping(r):
    """the bullet striking a helmet: a bright metal ring"""
    return modal(0.5, [(2350, 1.0, 0.12), (3900, 0.6, 0.08), (5600, 0.4, 0.05)], r) * 0.6 + hp(r.standard_normal(ns(0.5)), 3000) * np.exp(-tt(0.5) / 0.004) * 0.5
def shell(r):
    """incoming whistle then a deep burst"""
    t = tt(0.9); f = 1400 * np.exp(-t / 0.9) + 500
    w = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.linspace(0.1, 0.5, len(t)) * 0.25
    b = boom(1.6, 2.2) + lp(r.standard_normal(ns(2.2)), 2500) * np.exp(-tt(2.2) / 0.25) * 0.9
    out = np.zeros(len(w) + len(b)); out[: len(w)] += w; out[len(w):] += b
    return fades(out, 0.01, 0.3)
def crunch(r, dur=0.18):
    """a boot or a hand in dry snow"""
    t = tt(dur); g = np.exp(-t / (dur * 0.35))
    gr = np.zeros(len(t))
    for _ in range(14):
        k = int(r.uniform(0, len(t) * 0.7)); m = min(ns(0.004), len(t) - k); gr[k:k + m] += r.standard_normal(m) * r.uniform(0.3, 1)
    return bp(gr + r.standard_normal(len(t)) * 0.15, 600, 5000) * g
def breath(r, dur=0.8):
    t = tt(dur); env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return bp(r.standard_normal(len(t)), 500, 3500) * env * 0.25
def fire(dur, r):
    n = ns(dur); y = lp(colored(n, r, 1.0), 300) * 0.4
    for _ in range(int(dur * 14)):
        k = int(r.uniform(0, n - ns(0.02))); y[k:k + ns(0.01)] += hp(r.standard_normal(ns(0.01)), 2000) * r.uniform(0.2, 0.9)
    return st(y)
def wind(dur, r, level=1.0):
    return G.breeze(dur, r, level=level, gust=0.25, bright=700)
def room(dur, r):
    t = tt(dur); return st(0.015 * np.sin(2 * np.pi * 50 * t) + lp(colored(ns(dur), r, 1.0), 300) * 0.05)
def drone(dur, f0=55.0):
    t = tt(dur); env = np.minimum(1, t / 1.0) * np.minimum(1, (dur - t) / 0.8)
    y = sum(np.sin(2 * np.pi * f * t + k) * g for k, (f, g) in enumerate([(f0, 0.5), (f0 * 1.5, 0.22), (f0 * 2.003, 0.18)]))
    return y * env * (0.75 + 0.25 * np.sin(2 * np.pi * 0.25 * t))

def tear(r, dur=0.24):
    """a calendar page torn off the pad: a dry papery rip of tiny crackles"""
    t = tt(dur); y = np.zeros(len(t))
    for _ in range(int(dur * 260)):
        k = int(r.uniform(0, len(t) - ns(0.003))); y[k:k + ns(0.002)] += r.standard_normal(ns(0.002)) * r.uniform(0.2, 1)
    return bp(y + r.standard_normal(len(t)) * 0.08, 1500, 8000) * np.sin(np.pi * t / dur) ** 0.6 * 0.8
def whizz(r):
    """a bullet passing: a short high tearing whoosh"""
    t = tt(0.22); env = np.exp(-((t - 0.07) / 0.045) ** 2)
    return bp(r.standard_normal(len(t)), 2500, 7500) * env * 0.7
def hat_hit(r):
    """a bullet through a felt cap: a dull slap and cloth flutter"""
    t = tt(0.4)
    return lp(r.standard_normal(len(t)), 1800) * np.exp(-t / 0.03) * 0.9 + bp(r.standard_normal(len(t)), 400, 2500) * np.exp(-t / 0.12) * 0.25
def brass(r):
    """an empty case dropping into packed snow: two tiny brass tinks"""
    y = np.zeros(ns(0.4))
    for d, g in ((0.0, 1.0), (0.09, 0.45)):
        m = modal(0.25, [(4300, 1.0, 0.05), (6900, 0.5, 0.03)], r) * g * 0.4; k = ns(d); y[k:k + len(m)] += m[: len(y) - k]
    return y

def bolt_cycle(r):
    """working a Mosin bolt (matches the 0.6 s stroke on screen): handle up, slide back, stop, slide home, handle down"""
    y = np.zeros(ns(0.7))
    def add(sig, at, g):
        k = ns(at); y[k:k + len(sig)] += sig[: len(y) - k] * g
    add(G.clink(r, 650, 0.1, 0.6), 0.03, 0.8)
    t = tt(0.14); scrape = bp(r.standard_normal(len(t)), 1500, 6000) * np.sin(np.pi * t / 0.14) ** 0.7 * 0.35
    add(scrape, 0.1, 1.0); add(G.clink(r, 1300, 0.08), 0.245, 0.6)
    add(scrape[::-1].copy(), 0.33, 1.0)
    add(G.clink(r, 900, 0.12), 0.48, 0.9); add(G.clink(r, 700, 0.1, 0.6), 0.56, 1.0)
    return y

OUTDOOR = [(0.0, 56.1), (59.0, DUR)]

def thump(v=1.0):
    """a soft low heartbeat thump"""
    t = tt(0.4)
    return np.sin(2 * np.pi * (46 + 34 * np.exp(-t / 0.025)) * t) * np.exp(-t / 0.12) * v + lp(colored(len(t), rng(7), 1.0), 180) * np.exp(-t / 0.03) * 0.2 * v

def music_bed():
    """the score: a quiet, tense bed. A dark D-minor string pad (Dm - Bb - Gm - A), a kantele-like plucked tick and a
    soft heartbeat; it thins out under the shelling and the camp, tightens into March, cuts dead at the hit, turns to a
    warm D major in the ward and resolves with a little plucked figure on "Practice." """
    r = rng(1940); out = np.zeros((2, N)); BEAT = 60 / 84; BAR = 4 * BEAT
    def add(x, t, g=1.0, p=0.0):
        if np.ndim(x) == 1: x = pan(x, p)
        place(out, x, t, g)
    CH = [[38, 45, 50, 53], [34, 41, 46, 50], [31, 43, 46, 50], [33, 45, 49, 52]]  # Dm, Bb, Gm, A (midi)
    HIT = 55.42
    t, k = 0.0, 0
    while t < HIT:
        c = CH[k % 4]; d = min(BAR, HIT - t)
        add(I.pad([I.m2f(m) for m in c], d + 0.05, vel=0.55, r=r, att=0.45, rel=0.25 if t + BAR >= HIT else 0.9, warm=650, detune=6), t)
        add(I.pad([I.m2f(c[0] - 12)], d + 0.05, vel=0.35, r=r, att=0.3, rel=0.2, warm=220, detune=3), t)
        # the plucked tick: eighths through the story, quarters at the night camp, none under the shelling or the hook
        sec = "hook" if t < 3.7 else "shell" if 23.9 <= t < 25.9 else "camp" if 27.8 <= t < 35.5 else "march" if t >= 53.6 else "run"
        if sec in ("run", "camp", "march"):
            step = BEAT if sec == "camp" else BEAT / 2
            pat = [0, 2, 3, 2, 1, 2, 3, 2]
            for i in range(int(round(BAR / step))):
                ti = t + i * step
                if ti >= HIT - 0.05: break
                m = c[pat[i % 8]] + 24 - (12 if pat[i % 8] == 0 else 0)
                tense = min(1.0, max(0.0, (ti - 35.5) / 18.0)) if ti > 35.5 else 0.0
                add(I.pluck(I.m2f(m), vel=(0.34 if i % 4 == 0 else 0.22) * (1 + 0.5 * tense), r=r, dur=0.9, bright=0.35), ti, 1.0, 0.25 * np.sin(i * 1.3))
        # the heartbeat: on 1 and 3, every beat into March
        for i in range(4 if sec == "march" else 2):
            ti = t + i * (BEAT if sec == "march" else 2 * BEAT)
            if ti >= HIT - 0.05 or sec == "shell": continue
            add(thump(0.5), ti); add(thump(0.32), ti + 0.17)
        t += BAR; k += 1
    out[:, ns(HIT):] = 0.0
    fl = ns(0.04); out[:, ns(HIT) - fl:ns(HIT)] *= np.linspace(1, 0, fl)[None, :]
    # the ward: warm D major, a few soft plucks as he wakes; the peace
    add(I.pad([I.m2f(m) for m in (50, 54, 57, 62)], 2.9, vel=0.5, r=r, att=0.9, rel=0.6, warm=900, detune=5), 56.1)
    for i, m in enumerate([69, 66, 62, 74]): add(I.pluck(I.m2f(m), vel=0.22, r=r, dur=1.2, bright=0.3), 56.5 + i * 0.55, 1.0, -0.2 + 0.15 * i)
    # the end: a plucked D-major figure, the last chord on "Practice."
    add(I.pad([I.m2f(m) for m in (50, 57, 62, 66)], 4.4, vel=0.45, r=r, att=0.6, rel=0.5, warm=800, detune=5), 59.0)
    for i, m in enumerate([62, 66, 69, 66, 62, 66, 69, 74]): add(I.pluck(I.m2f(m), vel=0.2, r=r, dur=1.0, bright=0.35), 59.2 + i * BEAT / 2, 1.0, 0.2 * np.sin(i))
    for m in (50, 57, 62, 66, 69, 74): add(I.pluck(I.m2f(m), vel=0.3, r=r, dur=2.0, bright=0.4), 62.32, 1.0, (m - 62) / 24)
    return fades(out, 0.5, 0.6)

def build_sfx():
    r = rng(505)
    out = np.zeros((2, N)); rows = []
    def put(name, x, t, g=0.0, p=0.0):
        if np.ndim(x) == 1: x = pan(x, p)
        place(out, x, t, dbg(g)); rows.append((t, name, g))
    for a, b in OUTDOOR: put("winter wind", wind(b - a, r), a, -18)
    put("ward room tone", room(2.95, r), 56.1, -20)
    # 1: the hook
    for t_ in (0.0, 2.5): put("timpani", boom(0.8, 1.8), t_, -10)
    put("snow puff", crunch(r, 0.4), 2.42, -12, 0.2)
    for i, t_ in enumerate((0.5, 1.4, 2.2)): put("breath steam", breath(r), t_, -24, (i - 1) * 0.4)
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 3.4, -16)
    # 2: the calendar page tears off (29 -> 30 November), the Red Army marches
    put("calendar tear", tear(r), 4.02, -12, -0.2)
    t = 5.0
    while t < 10.0:
        x, pre = G.column_stomp(r, 0.7); put("march", x * 0.5, t - pre, -14); t += 0.5
    put("450,000 hit", boom(0.9, 1.6), 8.0, -9)
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 9.8, -16)
    # 3: the farmer and his rifle
    put("rifle rattle", G.rattle(0.3, r, 40), 13.45, -14); put("name sting", sparkle_sfx(r, 6), 14.75, -16)
    # 4: lying in the snow; zoom to the thermometer, the mercury sinks to -40, back to him
    put("snow settle", crunch(r, 0.5), 17.5, -16, -0.2)
    put("zoom in", G.whoosh(0.45, r, peak=0.3, f_lo=500, f_hi=2600, tail=0.15), 17.95, -15)
    put("cold wind gust", wind(2.2, r, 1.6), 18.3, -15)
    for k in range(5): put("frost crackle", hp(crunch(r, 0.08), 2500), 18.3 + k * 0.11, -20, 0.3)
    put("zoom out", G.whoosh(0.45, r, peak=0.2, f_lo=400, f_hi=1800, tail=0.2), 19.1, -17)
    # 5: the snipers creep in; down his iron sights; two shots, two hats, two falls
    for k in range(4): put("crawl crunch", crunch(r), 20.3 + k * 0.42, -15, -0.2 + 0.1 * k)
    put("held breath", breath(r, 0.5), 21.62, -20)
    for tf, p_ in ((22.5, -0.3), (22.96, 0.3)):
        put("shot", crack(r, 1.2), tf - 0.42, -5); put("bullet whizz", whizz(r), tf - 0.2, -14, p_)
        put("hat hit", hat_hit(r), tf, -9, p_); put("rifle drops", crunch(r, 0.25), tf + 0.45, -16, p_)
        put("body falls in snow", mx(body_thud(r) * 0.8, crunch(r, 0.5)), tf + 0.55, -10, p_)
    put("bolt + brass", G.clink(r, 900), 22.75, -16); put("brass in snow", brass(r), 23.2, -20, 0.2)
    # 6: the shelling
    for t_, p_ in ((24.32, -0.4), (24.6, 0.5), (24.9, 0.2), (25.45, -0.2)): put("shell", shell(r), t_ - 0.9, -4 + (0 if t_ == 24.32 else -2), p_)
    # 7: morning ... a shot, a helmet rings
    put("morning birds", G.bird_chirps(1.6, r, 0.4), 25.95, -22); put("yawn", breath(r, 1.0), 26.2, -18)
    put("shot", crack(r, 1.4), 27.0, -6); put("bullet whizz", whizz(r), 27.22, -15, 0.2)
    put("helmet ping", ping(r), 27.42, -8, 0.2); put("body falls in snow", body_thud(r) * 0.8, 27.97, -11, 0.3); put("timpani", boom(1.0, 1.6), 27.5, -12)
    # 8: the camp at night
    put("camp fire", fire(7.7, r), 27.8, -14)
    put("505 hit", boom(0.9, 1.6), 31.24, -10)
    put("WHITE DEATH hit", boom(1.2, 2.2), 34.3, -6); put("low swell", st(drone(1.3, 41.0)), 33.2, -14)
    # 9-10: the officer's binoculars; the sun on the scope lens
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 35.2, -16)
    put("binocular creak", G.creak(0.4, r), 36.0, -20)
    put("glint shimmer", sparkle_sfx(r, 10), 41.2, -8); put("glint ding", ding(r, 2637), 41.86, -10)
    put("shot", crack(r, 1.4), 43.3, -6)
    # 11-13: iron sights; packing the snow; the shot that raises no powder; snow in the mouth
    put("bolt cycle", bolt_cycle(r), 44.55, -11); put("brass in snow", brass(r), 45.27, -20, 0.3)
    for t_ in (47.88, 48.44, 49.0): put("pat", crunch(r, 0.25), t_, -10)
    put("shot (no powder)", crack(r, 1.0), 49.6, -5)
    put("bolt cycle", bolt_cycle(r), 49.8, -12); put("brass in snow", brass(r), 50.52, -15, 0.3)
    put("snowball crunch", crunch(r, 0.35), 51.4, -10); put("munch", crunch(r, 0.2), 51.9, -14)
    # 14: the breath steams ... down the sights, the shot, a helmet rings
    for t_ in (52.3, 52.36): put("breath", breath(r, 0.7), t_, -12)
    put("shot", crack(r, 1.0), 52.7, -5); put("helmet ping", ping(r), 53.05, -9, -0.3)
    # 15: March, the calendar runs down to the 6th ... the bullet
    put("night wind", wind(2.5, r, 1.3), 53.6, -18)
    for k in range(5): put("calendar tear", tear(r, 0.12), 53.66 + k * 0.13, -15, -0.2)
    put("shot", crack(r, 0.9), 55.0, -6); put("bullet whizz", whizz(r), 55.3, -12, 0.3)
    put("hit", boom(1.2, 2.0), 55.5, -6); put("ringing", modal(2.0, [(3600, 1.0, 1.6)], r) * 0.08, 55.6, -14)
    put("rifle drops", crunch(r, 0.3), 55.8, -14)
    # 16: the ward: wakes up, the calendar tears to the 13th: peace
    put("bed creak", G.creak(0.6, r), 56.3, -18); put("calendar tear", tear(r), 58.08, -12)
    put("peace chime", sparkle_sfx(r, 8), 58.3, -10)
    # 17: "Practice."
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 58.7, -16)
    put("pencil scratch", hp(colored(ns(0.6), r, 0.5), 2500) * 0.15, 60.2, -18)
    put("final timpani", boom(0.8, 1.8), 62.32, -12)
    return out, rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice_raw.wav"))
    v1 = x[0] if x.shape[0] == 1 else x.mean(0)
    if sr != SR: v1 = resample_poly(v1, SR, sr)
    vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS")
    s, rows = build_sfx(); s *= dbg(vref - 8.0 - lufs(s)); log("sfx done")
    m = music_bed(); m *= dbg(vref - 13.0 - lufs(m))
    # duck the music a little under the voice (up to ~4 dB)
    env = np.sqrt(lp(v[0] ** 2, 6.0, 1)).clip(0); p90 = np.percentile(env, 90) or 1.0
    duck = lp(1.0 - 0.38 * np.clip(env / p90, 0, 1), 4.0, 1); m *= duck[None, :]
    log(f"music {lufs(m):.2f} LUFS")
    mix0 = v + s + m; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    y = fades(y, 0.0, 0.004); write_wav(os.path.join(OUT, "mix_sfx.wav"), y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# White Death short: sound cues\n\nVoice + SFX + a quiet tense music bed (D-minor string pad, plucked tick, heartbeat; cut at the hit; D major in the ward and the end).\n\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix_sfx.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
