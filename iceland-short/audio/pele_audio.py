# Sound for "Ronaldo passed Pelé... or did he?": voice + SFX only (no music: it is added in the edit).
# Stadium crowds (Kyiv at night, Turin by day), the whistle, run-ups, kicks, nets, roars and groans, the studio hum,
# HUD pops on every number, paper whooshes for the headlines, phone taps, a crowd "ooh" at 1,283, a stamp on DENIED.
# Voice: pele-short/voice/voice.wav (Kokoro am_michael, 48 kHz), word times in words.json.
import os, json, time
import numpy as np
import iceland_audio as A
from iceland_audio import ball_kick, net_swish, glove_slap, body_thud, sparkle_sfx, crowd_bed, cheer, mx, ref_whistle, boom
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, st, read_wav, write_wav, colored, tt, modal
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "pele-short", "voice")
OUT = os.path.join(HERE, "..", "..", "pele-short", "audio")
TOTAL = 2223
DUR = TOTAL / 30
N = ns(DUR)
A.DUR, A.N = DUR, N
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

def ding(r, f=1760):
    return modal(0.6, [(f, 1.0, 0.35), (f * 2.01, 0.3, 0.2)], r) * 0.35
def tap(r):
    return modal(0.08, [(3200, 1.0, 0.03), (5400, 0.4, 0.02)], r) * 0.3
def studio_hum(dur, r):
    t = tt(dur); return st(0.02 * np.sin(2 * np.pi * 55 * t) + lp(colored(ns(dur), r, 1.0), 400) * 0.05)
def stamp(r):
    return mx(lp(body_thud(r), 900) * 1.2, boom(0.4, 0.5) * 0.6)
def groan(dur, r):
    return lp(cheer(dur, r, 40), 700) * 0.8

STADIUM = [(0.0, 10.3 + 7.3), (17.6, 25.2), (33.8, 49.2), (72.0, DUR)]
STUDIO = [(25.2, 33.8), (49.2, 72.0)]

def build_sfx():
    r = rng(758)
    out = np.zeros((2, N)); rows = []
    def put(name, x, t, g=0.0, p=0.0):
        if np.ndim(x) == 1: x = pan(x, p)
        place(out, x, t, dbg(g)); rows.append((t, name, g))
    for a, b in STADIUM: put("crowd bed", crowd_bed(b - a + 0.2, r, voices=22), a, -13)
    for a, b in STUDIO: put("studio hum", studio_hum(b - a, r), a, -22)
    # the hook / loop: a celebration roar (it continues across the loop point)
    put("roar", cheer(3.6, r, 50), 0.0, -8); put("roar (loop)", cheer(2.2, r, 50), 72.0, -8)
    put("sting", G.whoosh(0.9, r, peak=0.3, f_lo=1500, f_hi=300, tail=0.4, air=0.2), 4.55, -12)
    # Kyiv: the penalty
    put("hud pop", ding(r, 1320), 7.2, -14)
    put("ref whistle", ref_whistle(r, 0.5, trill=False), 10.9, -9, 0.2)
    for k in range(5): put("run-up step", lp(ball_kick(r), 600) * 0.3, 11.3 + k * 0.19, -16, -0.1)
    put("kick", ball_kick(r), 12.25, -2); put("keeper dive", body_thud(r), 12.6, -9); put("net", net_swish(r), 12.69, -4)
    put("away end cheer", cheer(1.6, r, 25), 12.7, -10, 0.4); put("home groan", groan(1.4, r), 12.8, -12, -0.3)
    put("counter tick", ding(r, 1568), 12.62, -12); put("700 pop", ding(r, 1760), 14.15, -10)
    put("home cheer (final whistle)", cheer(1.8, r, 50), 16.6, -10); put("ref whistle", ref_whistle(r, 0.9, trill=False), 16.5, -12, 0.3)
    # Turin
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 17.25, -16)
    t = 17.7
    while t < 20.5: put("dribble touch", lp(ball_kick(r), 1200) * 0.35, t, -14, 0.2); t += 0.4
    put("kick", ball_kick(r), 20.55, -2); put("net", net_swish(r), 21.03, -4); put("roar", cheer(1.4, r, 50), 21.05, -8)
    put("counter tick", ding(r, 1568), 20.9, -12)
    put("kick", ball_kick(r), 21.95, -1); put("net", net_swish(r), 22.3, -3); put("roar", cheer(2.8, r, 60), 22.3, -6)
    put("counter tick", ding(r, 1760), 22.25, -12)
    put("jump whoosh", G.whoosh(0.6, r, peak=0.3, f_lo=400, f_hi=2000, tail=0.2), 23.25, -12)
    put("landing", body_thud(r), 24.05, -8); put("758 pop", ding(r, 1975), 23.15, -10)
    # studio
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 24.85, -16)
    put("card pop", ding(r, 1175), 25.3, -14); put("757 pop", ding(r, 1320), 26.75, -12); put("758 pop", ding(r, 1568), 28.6, -12)
    for k in range(6): put("paper flutter", G.whoosh(0.4, r, peak=0.2, f_lo=1200, f_hi=4000, tail=0.15, air=0.6), 30.0 + k * 0.45, -18, (k % 3 - 1) * 0.5)
    put("headline slam", stamp(r), 30.0, -8)
    # the fans and the phone
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 33.45, -16)
    for t_ in (34.4, 34.9, 35.0, 36.3): put("phone tap", tap(r), t_, -12)
    for k in range(int(1.5 / 0.06)): put("typing", tap(r) * 0.5, 37.18 + k * 0.06, -20)
    put("1,283 pop", ding(r, 1760), 39.4, -9); put("crowd ooh", lp(cheer(1.6, r, 30), 1500), 39.7, -10)
    for t_, f_ in ((44.4, 1175), (45.0, 1320), (45.7, 1760)): put("read pop", ding(r, f_), t_, -12)
    put("+526 pop", ding(r, 1975), 47.6, -10); put("fans laugh", cheer(1.2, r, 12), 47.0, -14)
    # studio: the counts
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 48.85, -16)
    put("tick", ding(r, 1568), 51.5, -12); put("tick", ding(r, 1760), 52.25, -12)
    put("record card", G.whoosh(0.5, r, peak=0.2, f_lo=600, f_hi=2500, tail=0.2), 53.3, -14)
    put("1,279 sparkle", sparkle_sfx(r, 8), 55.3, -12); put("1,363 pop", ding(r, 1568), 58.6, -12)
    put("card pop", ding(r, 1175), 62.0, -14); put("ronaldo ahead", ding(r, 1760), 64.3, -12)
    put("flip", G.whoosh(0.5, r, peak=0.2, f_lo=500, f_hi=2500, tail=0.2), 65.3, -12); put("pele ahead", ding(r, 1975), 65.5, -10)
    put("DENIED stamp", stamp(r), 68.8, -6)
    put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), 71.65, -16)
    return out, rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS")
    s, rows = build_sfx(); s *= dbg(vref - 9.0 - lufs(s)); log("sfx done")
    mix0 = v + s; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    y = fades(y, 0.0, 0.004); write_wav(os.path.join(OUT, "mix_sfx.wav"), y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Pelé short: sound cues\n\nNo music: voice + SFX only (music added in the edit).\n\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix_sfx.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
