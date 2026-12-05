# Sound for "The Country That Ran Out of Criminals": ElevenLabs voice + SFX only.
import os, json, time
import numpy as np
import balls_audio as B
from iceland_audio import cheer
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, st, read_wav, write_wav, colored, tt, modal
import sfx_gen as G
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
    put("coins pouring", B.coins(3.2, r, 26), 32.0, -10)
    put("heater hiss", B.hiss(1.2, r), 34.7, -16)
    for k in range(3): put("light switch", B.pop(r, 2400), 35.48 + k * 0.06, -12)
    put("cash register", B.ding(r, 2200), 36.3, -12)
    put("idea ding", B.ding(r, 1760), 39.86, -9); put("idea ding 2", B.ding(r, 2637), 40.0, -13)
    put("packed murmur", cheer(2.8, r, 12) * 0.5, 41.4, -16)
    put("handshake", B.pop(r, 700), 45.5, -10); put("deal stamp", B.stamp(r), 45.7, -12)
    put("bus rumble", B.rumble(2.8, r), 46.3, -12); put("bus brakes", B.hiss(0.8, r), 48.3, -14)
    put("phone ring", ring(r), 49.4, -8); put("phone ring 2", ring(r), 50.0, -12)
    put("snow wind", G.breeze(6.8, r, level=0.7, bright=600), 50.9, -16)
    put("sad slide", B.slide(0.7, 520, 330, r) * 0.5, 56.4, -18)
    put("cash ding", B.ding(r, 2200), 58.6, -10); put("coins", B.coins(1.0, r, 20), 58.7, -14); put("flag whoosh", G.whoosh(0.8, r, peak=0.4, f_lo=300, f_hi=1500, tail=0.3), 59.5, -16)
    put("cell door clang", clang(r), 62.5, -8)
    put("tumbleweed wind", G.breeze(1.8, r, level=0.9, bright=900), 63.9, -12)
    put("hotel bell", B.ding(r, 2637), 67.5, -10); put("suitcase wheels", B.rumble(1.6, r) * 0.5, 66.0, -18)
    put("hotel door clang", clang(r, 0.8), 69.9, -9); put("guest laugh", cheer(1.0, r, 1), 70.2, -14)
    for tw in (2.34, 6.82, 9.6, 11.82, 13.32, 15.7, 18.34, 25.18, 30.02, 31.92, 34.7, 37.68, 41.36, 44.34, 46.32, 49.34, 50.9, 54.72, 57.6, 61.18, 63.88, 65.68, 68.6):
        put("transition whoosh", G.whoosh(0.6, r, peak=0.36, f_lo=300, f_hi=1700, tail=0.25), tw - 0.3, -19)
    return big[:, PAD:PAD + N].copy(), rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice48.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); print(f"voice {vref:.2f} LUFS")
    s, rows = build_sfx(); s *= dbg(vref - 9.0 - lufs(s))
    mix0 = v + s; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    write_wav(os.path.join(OUT, "mix_sfx.wav"), y)
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Prison short: SFX cues\n\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows)))
    print(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
