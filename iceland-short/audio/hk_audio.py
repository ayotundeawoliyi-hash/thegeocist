# Sound for the Hong Kong villain-hitting short: Cartesia voice + SFX only (no music; the channel adds its own).
# SFX sit well under the voice (bed at voice - 14 LU); mix -14 LUFS.
import os, time
import numpy as np
import balls_audio as B
from iceland_audio import cheer
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, hp, lp, bp, st, read_wav, write_wav, colored, tt, modal
import sfx_gen as G
from mix import limiter, lufs

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "hk-short", "voice")
OUT = os.path.join(HERE, "..", "..", "hk-short", "audio")
TOTAL = 1866
DUR = TOTAL / 30
N = ns(DUR)
HITS = [4.3, 21.22, 21.64, 22.18, 33.6, 34.02, 36.92, 37.3, 38.06]

def slap(r, k=1.0):
    """rubber slipper on paper + brick: a sharp crack, a papery snap and a low thump"""
    t = tt(0.25); crack = hp(r.standard_normal(len(t)), 1200) * np.exp(-t * 70) * 0.7
    paper = bp(r.standard_normal(len(t)), 2500, 6000) * np.exp(-t * 45) * 0.25
    return fades((crack + paper) * k + B.thud(r, 0.5)[: len(t)] * 0.6, 0.0005, 0.03)
def echo(x, delays=(0.19, 0.38, 0.6, 0.85, 1.15), decay=0.5):
    n = len(x) + ns(delays[-1] + 0.1); y = np.zeros(n); y[: len(x)] += x
    for i, d in enumerate(delays): j = ns(d); y[j:j + len(x)] += lp(x, 3000 - i * 400) * decay ** (i + 1)
    return y
def tram_bell(r):
    """the 'ding-ding' of a Hong Kong tram"""
    b = modal(0.9, [(1180, 1.0, 0.7), (2950, 0.35, 0.4), (4400, 0.15, 0.25)], r) * 0.5; y = np.zeros(ns(1.25)); y[: len(b)] += b; j = ns(0.2); y[j:j + len(b)] += b[: len(y) - j] * 0.9; return y
def traffic(dur, r):
    """city bed: engine rumble, tyre hiss, distant horns"""
    y = lp(colored(ns(dur), r, 1.0), 250) * 0.5 + hp(lp(r.standard_normal(ns(dur)), 2500), 400) * 0.04
    for k in range(int(dur / 4)):
        h = modal(0.35, [(420 + r.random() * 120, 1.0, 0.3), (630, 0.5, 0.25)], r) * 0.08; i = ns(r.random() * (dur - 0.5)); y[i:i + len(h)] += h
    return fades(y, 0.4, 0.6)
def crowd(dur, r, people=10):
    n = ns(dur); out = np.zeros(n)
    for k in range(people):
        b = G.babble(dur, r, r.uniform(110, 230), r.uniform(0.9, 1.2)); out[: len(b)] += b[:n] * r.uniform(0.3, 0.8)
    return fades(out, 0.4, 0.6)
def scribble(dur, r):
    n = ns(dur); y = bp(r.standard_normal(n), 1800, 5000) * (0.5 + 0.5 * np.abs(np.sin(np.arange(n) / SR * 2 * np.pi * 6))) * 0.18
    return fades(y, 0.03, 0.05)
def buzz(dur, r):
    t = tt(dur); return fades((np.sign(np.sin(2 * np.pi * 100 * t)) * 0.06 + hp(r.standard_normal(len(t)), 3000) * 0.02) * (0.6 + 0.4 * (np.sin(2 * np.pi * 7 * t) > 0)), 0.01, 0.1)
def tick(r): return B.pop(r, 2600) * 0.4
def flutter(dur, r):
    n = ns(dur); y = np.zeros(n)
    for k in range(int(dur * 40)):
        c = bp(r.standard_normal(ns(0.04)), 300, 2500) * np.hanning(ns(0.04)) * 0.4; i = ns(r.random() * (dur - 0.05)); y[i:i + len(c)] += c
    return fades(y, 0.02, 0.3)
def splash(r):
    t = tt(0.6); y = bp(r.standard_normal(len(t)), 500, 4000) * np.exp(-t * 9) * 0.45 + G.bubbles(0.6, r, 30, f_lo=600, f_hi=2200)[: len(t)] * 0.3
    return fades(y, 0.002, 0.1)
def gong(r): return modal(2.4, [(110, 1.0, 2.0), (164, 0.6, 1.6), (233, 0.4, 1.2), (415, 0.2, 0.8)], r) * 0.45

def build_sfx():
    r = rng(71); rows = []
    PAD = ns(8.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0):
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g))
    # beds: street (night/dusk), office room tone
    for a, b in [(0, 5.3), (10.8, 24.25), (31.1, 42.0), (43.1, 62.2)]:
        put("street traffic", traffic(b - a + 0.4, r), a, -22); put("street chatter", crowd(b - a + 0.4, r, 6), a, -26)
    for a, b in [(5.3, 10.8), (24.25, 31.1), (42.0, 43.1)]:
        put("office room tone", B.room(b - a + 0.3, r, 0.25), a, -24)
        for k in range(int((b - a) * 2.5)): put("keyboard", B.pop(r, 3200 + r.random() * 800) * 0.3, a + r.random() * (b - a), -26, r.uniform(-0.6, 0.6))
    put("busy crowd", crowd(19.2, r, 22), 43.1, -18); put("crowd swell", cheer(4.0, r, 12) * 0.3, 45.3, -22)
    # 1-3 the hook: tram bell, the note, the slap
    put("tram bell", tram_bell(r), 0.25, -14, -0.3); put("note whoosh", G.whoosh(0.4, r, peak=0.3, f_lo=900, f_hi=3000, tail=0.15), 2.0, -18)
    put("slipper raise whoosh", G.whoosh(0.5, r, peak=0.4, f_lo=400, f_hi=2000, tail=0.1), 2.65, -16)
    # 4-6 office: fridge door, empty fridge sting, suspicious
    put("fridge seal", B.pop(r, 300) * 0.8, 7.05, -12); put("fridge hum", hp(lp(r.standard_normal(ns(1.9)), 220), 60) * 0.2, 7.05, -22)
    put("empty sting", modal(1.0, [(220, 1.0, 0.8), (208, 0.7, 0.8)], r) * 0.5, 7.9, -14); put("chopsticks", G.clink(r, f0=2200, dur=0.08), 9.6, -18, 0.3); put("chew", B.pop(r, 220) * 0.5, 9.95, -20, 0.3)
    # 7-9 the bridge at dusk
    put("tram bell 2", tram_bell(r), 11.0, -16, 0.4); put("footsteps", np.concatenate([G.stroll_step(r) for _ in range(6)]) * 0.5, 10.9, -20)
    put("pigeons coo", modal(0.6, [(320, 1.0, 0.3), (380, 0.5, 0.2)], r) * 0.25, 13.2, -22, -0.4)
    for k in range(5): put("slippers up", G.whoosh(0.3, r, peak=0.3, f_lo=500, f_hi=2400, tail=0.1), 15.0 + k * 0.05, -20, -0.6 + k * 0.3)
    # 10-11 pays, writes
    put("note whoosh 2", G.whoosh(0.5, r, peak=0.3, f_lo=900, f_hi=3000, tail=0.15), 16.7, -16); put("cash register", B.ding(r, 2200), 17.35, -12); put("coins", B.coins(0.4, r, 16), 17.45, -18)
    put("pen scribble", scribble(1.3, r), 18.95, -12)
    # 12-13 the smacks + the bridge echo + pigeons
    for h in HITS: put("slipper slap", slap(r, 1.0), h, -6)
    put("bridge echo", echo(slap(r, 1.3)), 22.98, -4); put("echo boom", B.thud(r, 1.4), 22.98, -10); put("pigeon wings", flutter(1.2, r), 23.0, -14, 0.3); put("dust trickle", hp(lp(r.standard_normal(ns(1.0)), 4000), 1500) * 0.05, 23.1, -22)
    # 14-17 morning: clock ticks + sweep, coffee spills twice
    for k in range(9): put("clock tick", tick(r), 24.3 + k * 0.11, -16)
    put("morning ding", modal(0.8, [(1568, 1.0, 0.6), (2093, 0.5, 0.5)], r) * 0.35, 25.1, -18)
    put("coffee splash", splash(r), 25.98, -8); put("gary yelp", G.oof(r, "oof"), 26.02, -12); put("coffee splash 2", splash(r), 27.66, -6); put("gary yelp 2", G.oof(r, "oof"), 27.7, -10)
    # 18-22 Da Siu Yan: neon buzz-on, gong, ritual, the certificate stamp
    put("neon click", B.pop(r, 1200), 32.2, -14); put("neon buzz", buzz(1.2, r), 32.2, -18); put("gong", gong(r), 34.85, -14)
    put("incense crackle", hp(lp(r.standard_normal(ns(2.0)), 3500), 1800) * 0.03, 34.9, -24); put("stamp", B.stamp(r), 40.9, -6); put("stamp whoosh", G.whoosh(0.4, r, peak=0.6, f_lo=200, f_hi=1500, tail=0.05), 40.5, -16)
    # 23-25 March: page flip; the busiest night
    put("page flip", G.whoosh(0.35, r, peak=0.5, f_lo=1200, f_hi=4000, tail=0.1) * 0.8, 42.3, -14); put("tram bell 3", tram_bell(r), 43.4, -16, -0.4)
    # 26-30 the reveal, the doll, both charged
    put("reveal sting", modal(1.4, [(147, 1.0, 1.2), (156, 0.8, 1.2), (294, 0.4, 0.8)], r) * 0.6, 50.6, -10); put("whip", G.whoosh(0.3, r, peak=0.5, f_lo=600, f_hi=3000, tail=0.05), 50.45, -14)
    put("doll sting", modal(0.9, [(196, 1.0, 0.8), (185, 0.9, 0.8)], r) * 0.5, 51.7, -12); put("tony gasp", G.whoa(r), 53.4, -14)
    put("eyes left", G.whoosh(0.2, r, peak=0.5, f_lo=1500, f_hi=3500, tail=0.05), 55.1, -20, -0.4); put("eyes right", G.whoosh(0.2, r, peak=0.5, f_lo=1500, f_hi=3500, tail=0.05), 55.58, -20, 0.4)
    put("notes whoosh", G.whoosh(0.5, r, peak=0.3, f_lo=900, f_hi=3000, tail=0.15), 56.6, -16); put("cash register 2", B.ding(r, 2200), 56.95, -10); put("coins 2", B.coins(0.7, r, 22), 57.0, -14)
    put("sad trombone-ish", modal(1.3, [(233, 1.0, 1.0), (220, 0.8, 1.0)], r) * 0.4, 59.6, -16)
    put("cash register 3", B.ding(r, 2200), 61.2, -10); put("coins 3", B.coins(0.9, r, 26), 61.3, -14); put("final sparkle", modal(1.2, [(2093, 1.0, 1.0), (2637, 0.6, 0.9), (3136, 0.4, 0.8)], r) * 0.3, 61.5, -16)
    # transitions
    for tw in (1.2, 3.9, 5.3, 7.0, 9.0, 10.8, 12.75, 14.9, 16.2, 18.35, 20.75, 22.75, 24.25, 25.3, 28.6, 31.1, 34.8, 36.9, 39.2, 42.0, 43.1, 45.35, 48.45, 53.35, 54.6, 57.9, 59.4, 60.9):
        put("transition whoosh", G.whoosh(0.45, r, peak=0.36, f_lo=300, f_hi=1700, tail=0.2), tw - 0.22, -22)
    return big[:, PAD:PAD + N].copy(), rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice48.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); print(f"voice {vref:.2f} LUFS")
    s, rows = build_sfx(); s *= dbg(vref - 14.0 - lufs(s))
    mix0 = v + s; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    write_wav(os.path.join(OUT, "mix.wav"), y)
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Hong Kong villain-hitting short: SFX cues (no music)\n\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows)))
    print(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
