# Sound for "The White Death": voice + SFX + a sparse tense pulse (low drone + timpani hits), mixed to -14 LUFS.
# Winter wind in every outdoor shot, a forest hush, marching boots for the Red Army column, rifle cracks, pings,
# shell bursts, the camp fire, the scope glint shimmer, snow crunch / packing, breath puffs, the hospital room tone,
# HUD pops on the numbers and tags.
# Voice: whitedeath-short/voice/voice_raw.wav (Kokoro am_michael, 24 kHz -> 48 kHz), word times in words.json.
import os, time
import numpy as np
from scipy.signal import resample_poly
import iceland_audio as A
from iceland_audio import body_thud, sparkle_sfx, mx, boom
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, bp, st, read_wav, write_wav, colored, tt, modal, smooth_noise
import sfx_gen as G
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

OUTDOOR = [(0.0, 56.1), (59.0, DUR)]

def build_sfx():
    r = rng(505)
    out = np.zeros((2, N)); rows = []
    def put(name, x, t, g=0.0, p=0.0):
        if np.ndim(x) == 1: x = pan(x, p)
        place(out, x, t, dbg(g)); rows.append((t, name, g))
    for a, b in OUTDOOR: put("winter wind", wind(b - a, r), a, -18)
    put("ward room tone", room(2.95, r), 56.1, -20)
    put("tense drone", st(drone(53.6, 49.0)), 0.0, -24)
    for t_ in (0.0, EV_HOOK := 2.5): put("timpani", boom(0.8, 1.8), t_, -10)
    put("snow puff", crunch(r, 0.4), 2.42, -12, 0.2)
    for i, t_ in enumerate((0.5, 1.4, 2.2)): put("breath steam", breath(r), t_, -24, (i - 1) * 0.4)
    # 1939: the column marches
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 3.4, -16)
    t = 3.8
    while t < 10.1:
        x, pre = G.column_stomp(r, 0.7); put("march", x * 0.5, t - pre, -14); t += 0.5
    put("1939 pop", ding(r, 1320), 4.06, -14); put("450,000 hit", boom(0.9, 1.6), 8.0, -9); put("pop", ding(r, 1568), 8.0, -14)
    # Finland, Simo
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 9.8, -16)
    put("tag pop", ding(r, 1175), 12.0, -14); put("rifle rattle", G.rattle(0.3, r, 40), 13.45, -14)
    put("name sting", sparkle_sfx(r, 6), 14.75, -14); put("white sparkle", sparkle_sfx(r, 5), 16.1, -16)
    put("-40 pop", ding(r, 1760), 18.26, -12); put("cold wind gust", wind(2.2, r, 1.6), 18.3, -16)
    # the snipers
    for k in range(6): put("crawl crunch", crunch(r), 20.3 + k * 0.42, -14, -0.2 + 0.1 * k)
    put("shot", crack(r, 1.6), 22.66, -6); put("ping", ping(r), 22.76, -8, -0.3); put("flop", body_thud(r), 23.0, -12)
    put("shot", crack(r, 1.6), 23.16, -8); put("ping", ping(r), 23.26, -10, 0.3); put("flop", body_thud(r), 23.45, -12)
    # shelling
    for t_, p_ in ((EV_SH := 24.32, -0.4), (24.6, 0.5), (24.9, 0.2), (25.45, -0.2)): put("shell", shell(r), t_ - 0.9, -4 + (0 if t_ == EV_SH else -2), p_)
    # next morning
    put("morning birds", G.bird_chirps(1.6, r, 0.4), 25.95, -22); put("yawn", breath(r, 1.0), 26.2, -18)
    put("shot", crack(r, 1.2), 27.48, -5); put("timpani", boom(1.0, 1.6), 27.5, -10)
    # the camp at night
    put("camp fire", fire(7.7, r), 27.8, -14)
    for k in range(10): put("count tick", ding(r, 1320 + 40 * k) * 0.6, 28.56 + k * 0.27, -18)
    put("505 hit", boom(0.9, 1.6), 31.24, -8); put("505 pop", ding(r, 1975), 31.2, -12)
    put("record pop", ding(r, 1568), 32.0, -14)
    put("WHITE DEATH hit", boom(1.2, 2.2), 34.3, -6); put("low swell", st(drone(1.3, 41.0)), 33.2, -14)
    # scope glint
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 35.2, -16)
    put("binocular creak", G.creak(0.4, r), 36.0, -20); put("tag pop", ding(r, 1320), 38.0, -12)
    put("glint shimmer", sparkle_sfx(r, 10), 41.2, -8); put("glint ding", ding(r, 2637), 41.86, -10)
    put("shot", crack(r, 1.4), 43.3, -6)
    # iron sights, packing snow, snow in the mouth, steam
    put("bolt", G.clink(r, 900), 44.6, -12); put("no scope pop", ding(r, 1175), 44.5, -14); put("iron pop", ding(r, 1568), 45.82, -14)
    for k in range(4): put("pat", crunch(r, 0.25), 47.85 + k * 0.45, -10)
    put("shot (no powder)", crack(r, 1.0), 49.6, -5); put("tag pop", ding(r, 1320), 49.72, -14)
    put("snowball crunch", crunch(r, 0.35), 51.4, -10); put("munch", crunch(r, 0.2), 51.9, -14)
    for t_ in (52.3, 52.36, 53.1): put("breath", breath(r, 0.7), t_, -12)
    put("steam pop", ding(r, 1175), 52.72, -14)
    # March 1940
    put("night wind", wind(2.5, r, 1.3), 53.6, -18); put("tag pop", ding(r, 1175), 53.6, -14)
    put("shot", crack(r, 0.9), 55.42, -3); put("hit", boom(1.2, 2.0), 55.5, -6)
    put("ringing", modal(2.0, [(3600, 1.0, 1.6)], r) * 0.08, 55.6, -14)
    # hospital: waking, peace
    put("bed creak", G.creak(0.6, r), 56.3, -18); put("peace chime", sparkle_sfx(r, 8), 58.3, -10); put("peace pop", ding(r, 1760), 58.2, -12)
    # the farm: "Practice."
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 58.7, -16)
    put("pencil scratch", hp(colored(ns(0.6), r, 0.5), 2500) * 0.15, 60.2, -18)
    put("practice pop", ding(r, 1975), 62.3, -10); put("final timpani", boom(0.8, 1.8), 62.32, -12)
    return out, rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice_raw.wav"))
    v1 = x[0] if x.shape[0] == 1 else x.mean(0)
    if sr != SR: v1 = resample_poly(v1, SR, sr)
    vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS")
    s, rows = build_sfx(); s *= dbg(vref - 8.0 - lufs(s)); log("sfx done")
    mix0 = v + s; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    y = fades(y, 0.0, 0.004); write_wav(os.path.join(OUT, "mix_sfx.wav"), y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# White Death short: sound cues\n\nVoice + SFX + a low tense drone.\n\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix_sfx.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
