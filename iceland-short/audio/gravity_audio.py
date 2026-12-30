# Sound for "This road breaks gravity": ElevenLabs voice + SFX only (no music; the channel adds its own).
import os, time
import numpy as np
import balls_audio as B
from iceland_audio import cheer
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, hp, lp, st, read_wav, write_wav, colored, tt, modal
import sfx_gen as G
from mix import limiter, lufs

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "crash-short", "voice")
OUT = os.path.join(HERE, "..", "..", "crash-short", "audio")
TOTAL = 1809
DUR = TOTAL / 30
N = ns(DUR)

def roll(dur, r, k=1.0):
    """tyres / a hay bale rolling on asphalt: low rumble + gritty crackle"""
    y = lp(colored(ns(dur), r, 1.0), 220) * 0.9 + hp(lp(r.standard_normal(ns(dur)), 3000), 900) * 0.05
    return fades(y * k, 0.25, 0.4)
def brush(r):
    return fades(hp(lp(r.standard_normal(ns(0.32)), 4500), 700) * 0.12 * np.sin(np.linspace(0, np.pi, ns(0.32))), 0.02, 0.05)

def build_sfx():
    r = rng(53); rows = []
    PAD = ns(8.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0):
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g))
    # beds: day birds + breeze, night crickets, dawn birds, golden hour birds
    put("day breeze", G.breeze(29.3, r, level=0.6, bright=800), 0, -26); put("day birds", G.bird_chirps(25.9, r, density=0.45), 0, -24, 0.3)
    put("night crickets", G.crickets(10.3, r, voices=4), 29.2, -20); put("night breeze", G.breeze(10.2, r, level=0.4, bright=500), 29.2, -28)
    put("dawn birds", G.bird_chirps(10.2, r, density=0.7), 39.4, -22, -0.2); put("dawn breeze", G.breeze(10.2, r, level=0.5, bright=700), 39.4, -27)
    put("gold birds", G.bird_chirps(10.7, r, density=0.35), 49.6, -25, 0.2); put("gold breeze", G.breeze(10.7, r, level=0.5, bright=700), 49.6, -27)
    # 1 the apple: leaf rustle, thud on the road, rolls uphill
    put("leaf rustle", hp(G.breeze(0.6, r, level=1.0, bright=2500), 1500), 0.15, -18); put("apple thud", B.thud(r, 0.5), 1.18, -10); put("apple bounce", B.thud(r, 0.3), 1.48, -16)
    put("apple roll", roll(2.4, r, 0.4), 1.6, -20)
    # 2 the car: gear clunk into neutral, handbrake off, rolls itself
    put("gear clunk", B.thud(r, 0.6), 3.36, -10); put("handbrake click", B.pop(r, 1800), 3.75, -14); put("car rolling", roll(3.0, r), 4.3, -12)
    # 3-4 the farmer, the bale falls and rolls back up
    put("bale fall whoosh", G.whoosh(0.6, r, peak=0.4, f_lo=200, f_hi=1200, tail=0.2), 9.9, -16); put("bale thud", B.thud(r, 1.3), 10.6, -6)
    put("bale rolling", roll(2.2, r, 1.2), 10.9, -12); put("huh sting", modal(0.9, [(392, 1.0, 0.7), (523, 0.6, 0.6)], r) * 0.5, 12.1, -16)
    # 5 the coffee
    put("coffee pour", B.pour(1.6, r), 13.4, -10); put("coffee trickle", G.bubbles(1.5, r, 9, f_lo=900, f_hi=2600) * 0.5, 15.4, -18)
    # 6-7 the weekend crowd, the sign
    put("crowd murmur", cheer(5.8, r, 10) * 0.45, 17.0, -18); put("car door", B.thud(r, 0.6), 17.6, -16, 0.4); put("car idle", B.rumble(5.7, r) * 0.5, 17.0, -22)
    put("marquee hum", hp(lp(r.standard_normal(ns(3.2)), 300), 90) * 0.15, 19.75, -24); put("cash register", B.ding(r, 2200), 22.05, -10); put("coins", B.coins(0.5, r, 18), 22.15, -16)
    # 8-10 the bus: air brakes, kids scream, engine climbing
    put("bus idle", B.rumble(3.0, r), 22.95, -14); put("air brake", B.hiss(0.7, r), 23.4, -12); put("stop arm", B.slide(0.4, 600, 420, r) * 0.5, 25.6, -18)
    put("kids scream", cheer(2.8, r, 16), 26.55, -10); put("bus engine climb", B.rumble(2.2, r), 27.4, -10); put("kids cheer far", cheer(1.6, r, 10) * 0.6, 27.7, -14)
    # 11-13 night: the laser level
    put("tripod clack", B.pop(r, 900), 29.9, -14); put("laser beep", B.ping(r, 1800), 30.44, -12); put("laser hum", hp(lp(r.standard_normal(ns(5.0)), 2400), 1600) * 0.05, 30.5, -26)
    put("fly whoosh", G.whoosh(1.2, r, peak=0.4, f_lo=250, f_hi=1500, tail=0.4), 32.1, -14); put("float shimmer", modal(1.4, [(1568, 1.0, 1.2), (2093, 0.6, 1.0), (2637, 0.4, 0.8)], r) * 0.35, 34.2, -14)
    put("stunned sting", modal(1.2, [(147, 1.0, 1.0), (220, 0.6, 0.8)], r) * 0.6, 36.25, -12)
    # 14 the reveal: the world tips to its true level
    put("tilt whoosh", G.whoosh(1.1, r, peak=0.5, f_lo=120, f_hi=900, tail=0.35), 37.8, -10); put("tilt groan", G.creak(1.0, r, rate0=60, rate1=40) * 0.5, 37.95, -16); put("level thud", B.thud(r, 1.0), 38.85, -12)
    # 15-17 why / gravity hill / the brain's level
    put("sign ding", B.ding(r, 1760), 42.98, -16); put("wrong buzzer", B.buzzer(r), 46.55, -16); put("tilt back whoosh", G.whoosh(1.1, r, peak=0.5, f_lo=150, f_hi=1100, tail=0.3), 47.45, -12)
    # 18-21 the brush, the repaint, everything rolls, the price goes up
    put("brush grab", B.pop(r, 600), 51.45, -14)
    for k in range(4): put("brush stroke", brush(r), 53.25 + k * 0.3, -10)
    put("cash register 2", B.ding(r, 2200), 54.35, -8); put("coins 2", B.coins(0.6, r, 20), 54.45, -14)
    put("everything rolls", roll(2.8, r, 1.2), 55.1, -10); put("bale bump", B.thud(r, 0.8), 55.6, -16)
    put("final ding", modal(1.6, [(1047, 1.0, 1.4), (1568, 0.7, 1.2), (2093, 0.4, 1.0)], r) * 0.5, 59.38, -10)
    for tw in (2.5, 6.45, 8.9, 13.05, 16.95, 19.7, 22.95, 25.9, 27.6, 29.2, 35.85, 39.4, 41.65, 44.15, 49.6, 52.85, 55.05, 57.95):
        put("transition whoosh", G.whoosh(0.5, r, peak=0.36, f_lo=300, f_hi=1700, tail=0.2), tw - 0.25, -21)
    return big[:, PAD:PAD + N].copy(), rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice48.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); print(f"voice {vref:.2f} LUFS")
    s, rows = build_sfx(); s *= dbg(vref - 14.0 - lufs(s))  # SFX well under the voice
    mix0 = v + s; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    write_wav(os.path.join(OUT, "mix.wav"), y)
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Gravity hill short: SFX cues (no music)\n\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows)))
    print(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
