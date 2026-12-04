# Sound for "Why Apple Was Ordered to Pay Ireland 13 Billion": voice + SFX only (the music is added in the edit).
import os, json, time
import numpy as np
import iceland_audio as A
from iceland_audio import (Band, stab, melody, kick, hat, boom, render_score, ball_kick, net_swish, glove_slap, body_thud,
                           sparkle_sfx, crowd_bed, cheer, mx, speech_spans, duck_db, F, RR, ref_whistle)
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, st, read_wav, write_wav, colored, tt, modal
import instruments as I
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "apple-short", "voice")
OUT = os.path.join(HERE, "..", "..", "apple-short", "audio")
TOTAL = 2172
DUR = TOTAL / 30
N = ns(DUR)
A.DUR, A.N = DUR, N
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

# ---------------- SFX ----------------
def breathing(dur, r):
    """slow breaths inside a helmet: filtered noise swells every ~3.2 s"""
    n = ns(dur); t = tt(dur); y = lp(hp(colored(n, r, 0.5), 300), 1800)
    env = np.clip(np.sin(2 * np.pi * t / 3.2 + 1.0), 0, 1) ** 2 * 0.6 + np.clip(np.sin(2 * np.pi * t / 3.2 + 1.0 + np.pi), 0, 1) ** 2 * 0.35
    return st(y * env * 0.3)
def suit_hum(dur, r):
    t = tt(dur); y = 0.05 * np.sin(2 * np.pi * 60 * t) + 0.03 * np.sin(2 * np.pi * 120 * t) + lp(colored(ns(dur), r, 1.0), 200) * 0.08
    return st(y)
def quindar(f=2525, dur=0.25):
    t = tt(dur); return fades(np.sin(2 * np.pi * f * t) * 0.18, 0.005, 0.01)
def radio_static(dur, r):
    return st(fades(hp(lp(r.standard_normal(ns(dur)), 3500), 900) * 0.12, 0.02, 0.1))
def thud(r, k=1.0):
    """a kick or a landing felt, not heard: a low muffled thump"""
    y = lp(ball_kick(r), 260) * 2.2 * k
    return y
def tinny(x):
    """through the helmet radio: band-limited and a bit crushed"""
    y = hp(lp(x, 2600), 500); return np.tanh(y * 3.0) * 0.4
def ding(r, f=1760):
    return modal(0.6, [(f, 1.0, 0.35), (f * 2.01, 0.3, 0.2)], r) * 0.35
def slide(dur, f0, f1, r):
    t = tt(dur); f = f0 * (f1 / f0) ** (t / dur)
    return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.22 + 0.01 * r.standard_normal(len(t)), 0.05, 0.1)

def build_score():
    b = Band(); b.cue(0, "no music: voice + SFX only (music added in the edit)"); return b

def jet_roar(dur, r, k=1.0, doppler=True):
    """a fighter pass: broadband roar swelling to a peak with a falling whine, afterburner crackle"""
    n = ns(dur); t = tt(dur); env = np.exp(-((t - dur * 0.45) / (dur * 0.22)) ** 2)
    roar = lp(colored(n, r, 1.0), 2500) * 1.2 + hp(lp(r.standard_normal(n), 6000), 1500) * 0.4
    f = 900 * (0.75 ** np.clip((t - dur * 0.45) / (dur * 0.2), -1, 2)); whine = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.08
    crackle = hp(r.standard_normal(n), 2000) * (r.random(n) < 0.01) * 0.6
    return st((roar + whine + crackle) * env * k)
def launch(r):
    n = ns(2.6); t = tt(2.6); body = lp(colored(n, r, 1.0), 1800) * np.exp(-t * 0.9) * 1.4
    return st(body + hp(lp(r.standard_normal(n), 8000), 800) * np.exp(-t * 1.6) * 0.5)
def explosion(r, far=1.0):
    n = ns(3.0); t = tt(3.0); y = lp(colored(n, r, 1.0), 900 * far) * np.exp(-t * 1.3) * 1.6
    return st(y + boom(1.0, 1.4)[: n] if False else y)
def rotor(dur, r):
    t = tt(dur); y = lp(colored(ns(dur), r, 1.0), 500) * (0.6 + 0.4 * (np.sin(2 * np.pi * 4.6 * t) > 0)) * 0.6
    return st(y * np.clip(t / 1.5, 0, 1))
def night_amb(dur, r):
    n = ns(dur); y = lp(colored(n, r, 1.0), 400) * 0.15
    return st(y) + G.crickets(dur, r) * 0.5 if hasattr(G, "crickets") else st(y)
def radar_hum(dur, r):
    t = tt(dur); return st(0.05 * np.sin(2 * np.pi * 120 * t) + 0.03 * np.sin(2 * np.pi * 240 * t) + lp(colored(ns(dur), r, 1.0), 300) * 0.06)
def ping(r, f=1400): return modal(0.9, [(f, 1.0, 0.6), (f * 1.5, 0.3, 0.4)], r) * 0.4

def coins(dur, r, rate=14.0):
    n = ns(dur); y = np.zeros(n)
    for k in range(int(dur * rate)):
        t0 = r.random() * (dur - 0.15); c = G.clink(r, f0=2400 + r.random() * 2600, dur=0.1, bright=1.2) if True else 0
        i = int(t0 * SR); y[i:i + len(c)] += c[: n - i] * (0.4 + 0.6 * r.random())
    return y
def pop(r, f=900):
    t = tt(0.12); return fades(np.sin(2 * np.pi * f * (1 + 2 * t) * t) * np.exp(-t * 40) * 0.6, 0.002, 0.02)
def stamp(r):
    return thud(r, 1.6) + lp(r.standard_normal(ns(0.08)), 3000)[: ns(0.08)].sum() * 0 + modal(0.25, [(180, 1.0, 0.08), (420, 0.5, 0.05)], r) * 0.9
def town_amb(dur, r):
    return G.breeze(dur, r, level=0.5) + G.bird_chirps(dur, r, density=0.5) * 0.6
def room(dur, r, k=0.12):
    return st(lp(colored(ns(dur), r, 1.0), 300) * k)

def build_sfx():
    r = rng(2024)
    rows = []
    PAD = ns(8.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0, note=""):
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g, note))
    for (a, b_) in [(-0.5, 3.62), (6.45, 8.05), (39.0, 46.55), (49.3, 53.2), (65.05, 72.9)]: put("town air + birds", town_amb(b_ - a, r), a, -14)
    put("coins shimmer", coins(1.6, r), 0.2, -14); put("no thanks", G.whoosh(0.6, r, peak=0.5, f_lo=300, f_hi=1500, tail=0.2), 2.5, -14)
    put("map dive", G.whoosh(2.4, r, peak=0.7, f_lo=200, f_hi=2000, tail=0.3, air=0.4), 3.62, -12); put("pin pop", pop(r, 700), 5.9, -8)
    for (a, b_) in [(8.05, 14.7), (17.8, 26.9), (61.15, 65.05)]: put("studio hum", radar_hum(b_ - a, r), a, -18)
    put("bar rises", slide(1.2, 300, 900, r), 8.1, -14); put("ding", ding(r, 1320), 9.3, -12)
    put("boss slides in", G.whoosh(0.7, r, peak=0.4, f_lo=400, f_hi=2000, tail=0.2), 12.8, -12)
    put("bar collapses", slide(1.4, 700, 120, r), 13.2, -12)
    put("EU plaza air", G.breeze(3.1, r, level=0.5), 14.7, -16); put("flags", G.flag_flutter(3.1, r), 14.7, -18)
    put("number pops", pop(r, 500), 19.6, -6); put("sting", modal(1.2, [(220, 1.0, 0.9), (330, 0.6, 0.7)], r) * 0.6, 19.6, -10)
    put("cash register", ding(r, 2200), 24.5, -10); put("tiny note", pop(r, 1400), 25.2, -14)
    put("high wind", G.breeze(7.7, r, level=0.9, bright=1400), 26.9, -14); put("profits flowing", coins(4.4, r, 10), 27.0, -16)
    put("chair pop", pop(r, 600), 31.6, -8); put("paper falls", G.whoosh(0.6, r, peak=0.3, f_lo=600, f_hi=3000, tail=0.2), 32.8, -10)
    put("paper flap", lp(G.push_thump(r), 1500), 33.3, -10); put("flag pop", pop(r, 800), 33.84, -8); put("blank flag", G.flag_flutter(0.8, r), 33.9, -16)
    put("EU plaza air", G.breeze(4.4, r, level=0.5), 34.6, -16)
    put("STAMP", stamp(r), 37.38, -2)
    put("sack falls", G.whoosh(0.6, r, peak=0.6, f_lo=200, f_hi=1400, tail=0.1), 40.0, -10); put("sack lands", thud(r, 1.4), 40.62, -3); put("coins jingle", coins(0.6, r, 30), 40.65, -12)
    put("record scratch twist", slide(0.35, 1400, 200, r), 44.0, -10)
    for (a, b_) in [(46.55, 49.3), (53.2, 61.15)]: put("court room", room(b_ - a, r), a, -18)
    put("crowd cheer", cheer(3.6, r, 16), 49.4, -10); put("applause", G.applause(3.0, r, people=24), 50.0, -16)
    put("confetti pop", pop(r, 400), 53.3, -6); put("court cheer", cheer(2.4, r, 10), 53.5, -12)
    put("GAVEL", G.hammer_hit(r, big=1.4), 60.25, -1); put("gavel echo", lp(G.hammer_hit(r, big=0.8), 1200), 60.55, -16)
    put("stocks crash", slide(1.4, 900, 90, r), 61.3, -8); put("coins rain", coins(3.4, r, 18), 61.6, -12)
    put("truck engine", st(lp(colored(ns(1.8), r, 1.0), 220) * 0.6), 65.05, -8); put("brakes", slide(0.4, 2600, 1800, r) * 0.5, 66.5, -16)
    put("happy whoop", cheer(1.0, r, 4), 66.3, -16)
    for k, t_ in enumerate((68.6, 68.9, 69.2, 69.5, 69.8, 70.1, 70.5, 70.9)): put("build pop", pop(r, 500 + 90 * k), t_, -10)
    for tw in (3.62, 6.45, 8.05, 14.7, 17.8, 24.2, 26.9, 34.6, 39.0, 46.55, 49.3, 53.2, 55.85, 61.15, 65.05, 68.1, 72.4):
        put("transition whoosh", G.whoosh(0.6, r, peak=0.36, f_lo=300, f_hi=1700, tail=0.25), tw - 0.3, -17)
    out = big[:, PAD:PAD + N].copy(); out[:, :PAD] += big[:, PAD + N:]; out[:, N - PAD:] += big[:, :PAD]  # wrap both ends (loop)
    return out, rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    words = json.load(open(os.path.join(VOICE, "words.json")))
    x, sr = read_wav(os.path.join(VOICE, "voice.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS")
    b = build_score(); m = render_score(b); log("score", f"{lufs(m):.2f}")
    # music about 20 LU under the voice (~10 % of its level), dipping a further 4 dB while he speaks
    m = m * dbg(duck_db(speech_spans(words), depth=-4.0))[None, :]; m *= dbg(vref - 20.0 - lufs(m))
    nomusic = True
    s, rows = build_sfx(); s *= dbg(vref - (9.0 if nomusic else 11.0) - lufs(s)); log("sfx done")
    if nomusic: m = m * 0.0
    mix0 = v + m + s; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    y = fades(y, 0.0, 0.0); write_wav(os.path.join(OUT, "mix_sfx.wav" if nomusic else "mix.wav"), y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Apple short: sound cues\n\nMusic sits ~20 LU under the voice (about 10 %), ducked 4 dB more under speech.\n\n## Score\n" + "".join(f"- {t:6.2f} s  {w}\n" for t, w in sorted(b.cues)))
        f.write("\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB){'  ' + no if no else ''}\n" for t, n, g, no in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
