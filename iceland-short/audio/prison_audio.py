# Sound for "The Country That Ran Out of Criminals": ElevenLabs voice + SFX + a light pizzicato music bed (ducked under the voice).
import os, json, time
import numpy as np
import balls_audio as B
from iceland_audio import cheer
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, st, read_wav, write_wav, colored, tt, modal
import sfx_gen as G
import instruments as I
from mix import limiter, lufs

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "prison-short", "voice")
OUT = os.path.join(HERE, "..", "..", "prison-short", "audio")
TOTAL = 2148
DUR = TOTAL / 30
N = ns(DUR)

def add(a, b):
    n = max(len(a), len(b)); y = np.zeros(n); y[: len(a)] += a; y[: len(b)] += b; return y
def clang(r, k=1.0): return add(B.thud(r, 1.4 * k), modal(1.2, [(310, 1.0, 0.9), (465, 0.7, 0.7), (780, 0.4, 0.5), (1240, 0.25, 0.4)], r) * 0.5) * k
def ring(r):
    t = tt(1.0); g = (np.sin(2 * np.pi * 22 * t) > 0) * ((t % 0.5) < 0.42)
    return fades((np.sin(2 * np.pi * 1180 * t) + 0.6 * np.sin(2 * np.pi * 1420 * t)) * g * 0.22, 0.005, 0.05)
def steps(dur, r, rate=2.2, k=1.0):
    n = ns(dur); y = np.zeros(n)
    for i in range(int(dur * rate)):
        c = lp(B.thud(r, 0.5 * k), 900); j = int(i / rate * SR); y[j:j + len(c)] += c[: n - j] * (0.7 + 0.3 * r.random())
    return y

def build_sfx():
    r = rng(31)
    rows = []
    PAD = ns(8.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0):
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g))
    put("town ambience", B.town_amb(DUR, r), 0, -22)
    put("keys jingle", B.coins(0.7, r, 22), 0.25, -14, 0.3); put("gate creak", B.slide(1.1, 320, 170, r), 1.6, -12); put("gate thud", B.thud(r, 0.8), 2.7, -16)
    put("corridor steps", steps(3.0, r), 2.4, -14); put("empty sting", modal(1.2, [(196, 1.0, 0.9), (294, 0.5, 0.7)], r) * 0.6, 4.96, -12)
    put("bike bell", B.ding(r, 2637), 7.2, -16, -0.4); put("bike bell 2", B.ding(r, 2637), 7.45, -18, -0.4); put("bike bell 3", B.ding(r, 3136), 8.4, -18, 0.4)
    put("happy steps", steps(2.2, r, 3.0), 9.7, -16)
    put("fine stamp", B.stamp(r), 14.0, -8); put("relief cheer", cheer(1.0, r, 1), 14.9, -16)
    put("family cheer", cheer(1.8, r, 6), 15.9, -13)
    for k, t_ in enumerate((wt := [20.92, 22.32, 23.66])):
        put("board slam", B.stamp(r), t_, -6)
    for k in range(6): put("board slam far", B.thud(r, 0.7), 24.0 + k * 0.14, -12 - k)
    put("friends laugh", cheer(2.6, r, 3), 25.6, -12)
    put("chair creak", B.slide(0.5, 260, 210, r) * 0.6, 30.3, -20)
    put("paper unroll", lp(B.slide(2.2, 900, 500, r), 2500) * 0.7, 32.4, -14); put("gulp", B.pop(r, 300), 33.2, -14)
    put("heater hiss", B.hiss(1.2, r), 34.7, -16)
    for k in range(3): put("light switch", B.pop(r, 2400), 35.48 + k * 0.06, -12)
    put("cash register", B.ding(r, 2200), 36.3, -12)
    put("boss steps", steps(2.2, r, 2.0), 37.7, -14)
    put("packed murmur", cheer(2.8, r, 12) * 0.5, 41.4, -16)
    put("handshake", B.pop(r, 700), 45.5, -10); put("deal stamp", B.stamp(r), 45.7, -12)
    put("van engines", B.rumble(2.8, r), 46.3, -12); put("van brakes", B.hiss(0.8, r), 48.3, -14); put("van door", B.thud(r, 0.7), 48.0, -12); put("prisoner steps", steps(1.4, r, 3.0), 48.0, -16)
    put("phone ring", ring(r), 49.4, -8); put("phone ring 2", ring(r), 50.0, -12)
    put("snow wind", G.breeze(6.8, r, level=0.7, bright=600), 50.9, -16)
    put("sad slide", B.slide(0.7, 520, 330, r) * 0.5, 56.4, -18)
    put("pen scribble", hp(B.hiss(0.6, r), 2500) * 0.6, 58.4, -16); put("contract stamp", B.stamp(r), 58.9, -10); put("flag whoosh", G.whoosh(0.8, r, peak=0.4, f_lo=300, f_hi=1500, tail=0.3), 59.5, -16)
    put("cell door clang", clang(r), 62.5, -8)
    put("empty wind", G.breeze(1.8, r, level=0.9, bright=900), 63.9, -14)
    put("hotel bell", B.ding(r, 2637), 67.5, -10); put("suitcase wheels", B.rumble(1.6, r) * 0.5, 66.0, -18)
    put("hotel door clang", clang(r, 0.8), 69.9, -9); put("guest laugh", cheer(1.0, r, 1), 70.2, -14)
    for tw in (2.34, 6.82, 9.6, 11.82, 13.32, 15.7, 18.34, 25.18, 30.02, 31.92, 34.7, 37.68, 41.36, 44.34, 46.32, 49.34, 50.9, 54.72, 57.6, 61.18, 63.88, 65.68, 68.6):
        put("transition whoosh", G.whoosh(0.6, r, peak=0.36, f_lo=300, f_hi=1700, tail=0.25), tw - 0.3, -19)
    return big[:, PAD:PAD + N].copy(), rows

def music_bed(dur, r):
    """104 bpm sneaky-playful pizzicato: Am F C G, offbeat plucks, brushes; glockenspiel tune in the Norway snow; a soft ending chord"""
    beat = 60 / 104; bar = 4 * beat; out = np.zeros((2, ns(dur + 3)))
    prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]
    tune = [76, 74, 72, 74, 76, 79, 76, 74]
    for b in range(int(dur / bar) + 1):
        t0 = b * bar
        if t0 > dur - 1.5: break
        root, ch = prog[b % 4]; snow = 50.9 <= t0 < 57.4
        for off, m in ((0, root - 12), (2 * beat, root - 12), (3.5 * beat, root - 5)):
            place(out, pan(I.pluck(I.m2f(m), 0.8, r, dur=0.6, bright=0.3), -0.1), t0 + off, dbg(-3))
        for k in range(4):
            for m in ch: place(out, pan(I.pluck(I.m2f(m + 12), 0.32, r, dur=0.22, bright=0.6), 0.25), t0 + k * beat + beat / 2, dbg(-13))
        if t0 > 2.0:
            for k in (1, 3): place(out, pan(I.brush(0.5, r), -0.25), t0 + k * beat, dbg(-9))
        if snow or b % 4 == 3:
            for k, m in enumerate(tune[:8] if snow else tune[4:8]):
                place(out, pan(I.glock(I.m2f(m), 0.45, r, dur=1.0), 0.1), t0 + k * beat / 2 + (0 if snow else 2 * beat), dbg(-10))
    for m in (57, 64, 69, 72): place(out, pan(I.pluck(I.m2f(m), 0.6, r, dur=2.5, bright=0.4), 0), dur - 1.2, dbg(-6))
    return out[:, :ns(dur)]

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice48.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); print(f"voice {vref:.2f} LUFS")
    s, rows = build_sfx(); s *= dbg(vref - 9.0 - lufs(s))
    m = music_bed(DUR, rng(77)); m *= dbg(vref - 16.0 - lufs(m))
    # duck the music 5 dB while he speaks (200 ms smoothed voice envelope)
    env = np.abs(v.mean(0)); k = ns(0.2); env = np.convolve(env, np.ones(k) / k, mode="same"); on = (env > env.max() * 0.03).astype(float)
    on = np.convolve(on, np.ones(k) / k, mode="same"); m *= dbg(-5.0 * on)
    print(f"music {lufs(m):.2f} LUFS")
    mix0 = v + s + m; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    write_wav(os.path.join(OUT, "mix.wav"), y)
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Prison short: SFX cues\n\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows)))
    print(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
