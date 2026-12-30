# Sound for "Why He Dumped 96 Million Balls Into a Lake": voice + SFX only (the music is added in the edit).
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
VOICE = os.path.join(HERE, "..", "..", "balls-short", "voice")
OUT = os.path.join(HERE, "..", "..", "balls-short", "audio")
TOTAL = 3735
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

def pour(dur, r, rate=60.0):
    """plastic balls tumbling: dense hollow low pops"""
    n = ns(dur); y = np.zeros(n)
    for k in range(int(dur * rate)):
        t0 = r.random() * (dur - 0.15); c = pop(r, 180 + r.random() * 420) * (0.3 + 0.7 * r.random()); i = int(t0 * SR); y[i:i + len(c)] += c[: n - i]
    return fades(lp(y, 2500), 0.15, 0.4)
def rumble(dur, r): return st(fades(lp(colored(ns(dur), r, 1.0), 160) * 0.9, 0.4, 0.5))
def screech(r):
    t = tt(1.0); f = 2400 - 600 * t; y = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15 + hp(r.standard_normal(len(t)), 1500) * 0.08
    return fades(y * np.exp(-t * 1.2), 0.02, 0.2)
def buzzer(r):
    t = tt(0.7); return fades(np.tanh(np.sin(2 * np.pi * 110 * t) * 4) * 0.25, 0.01, 0.05)
def quack(r, f=520):
    t = tt(0.22); y = np.tanh(np.sin(2 * np.pi * f * (1 - 0.3 * t) * t) * 5) * np.exp(-t * 9); return lp(hp(y, 500), 2200) * 0.5
def hiss(dur, r): return st(fades(hp(lp(r.standard_normal(ns(dur)), 5000), 1200) * 0.08, 0.6, 0.8))
def build_sfx():
    r = rng(96)
    rows = []
    PAD = ns(8.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0, note=""):
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g, note))
    put("desert wind", G.breeze(DUR, r, level=0.6, bright=800), 0, -20)
    put("truck rumble", rumble(4.6, r), 0, -14); put("balls pouring", pour(4.6, r), 0, -10)
    put("prize ding", ding(r, 1320), 9.5, -12); put("catch thud", thud(r, 1.0), 12.2, -8); put("fail buzzer", buzzer(r), 15.5, -14)
    put("chlorine sting", modal(1.0, [(220, 1.0, 0.8), (330, 0.6, 0.6)], r) * 0.6, 19.9, -12)
    put("shiny", ding(r, 2637), 26.8, -14); put("shiny 2", ding(r, 3136), 27.0, -16)
    put("snip", pop(r, 1800), 30.0, -8); put("ribbon cheer", cheer(1.6, r, 8), 30.2, -14); put("applause", G.applause(1.4, r, people=12), 30.2, -18)
    put("car pass", jet_roar(2.8, r, 0.5), 30.6, -18); put("brake screech", screech(r), 33.3, -10); put("ball pit sting", modal(1.2, [(196, 1.0, 0.9), (294, 0.5, 0.7)], r) * 0.6, 34.8, -10)
    put("radio click", pop(r, 2400), 36.9, -10); put("radio static", radio_static(2.6, r), 38.0, -18); put("crew laugh", cheer(1.6, r, 6), 40.9, -14)
    put("balls pour", pour(2.0, r), 46.3, -12); put("truck rumble", rumble(2.0, r), 46.3, -16)
    put("paper rustle", G.whoosh(0.4, r, peak=0.3, f_lo=900, f_hi=4000, tail=0.1), 50.3, -12); put("gulp", slide(0.4, 600, 200, r), 51.2, -10)
    put("cash register", ding(r, 2200), 52.6, -10); put("on toys sting", modal(0.9, [(250, 1.0, 0.6)], r) * 0.6, 54.7, -10)
    put("camera flash", pop(r, 3000), 57.2, -10); put("crew laugh", cheer(2.4, r, 8), 61.7, -12)
    put("quack", quack(r, 520), 63.9, -6, -0.3); put("quack 2", quack(r, 600), 64.6, -6, 0.3); put("quack 3", quack(r, 470), 65.0, -8)
    put("sun shimmer", slide(1.6, 500, 1800, r) * 0.5, 67.3, -16); put("ding", ding(r, 1760), 75.9, -12)
    put("bromide pop", pop(r, 500), 81.8, -8); put("chlorine pop", pop(r, 700), 83.6, -8); put("chlorine pop 2", pop(r, 760), 83.8, -8)
    put("sunbeam", slide(0.8, 800, 2400, r), 84.6, -12); put("bromate sting", modal(1.4, [(146, 1.0, 1.1), (155, 0.8, 1.0)], r) * 0.7, 86.8, -8)
    for k, t_ in enumerate((89.5, 90.4, 91.1)): put("poison thud", thud(r, 1.0 + 0.3 * k), t_, -8)
    put("FAILED buzzer", buzzer(r), 92.2, -4)
    for k in range(5): put("alarm", ping(r, 880), 92.5 + k * 0.4, -14)
    put("steam hiss", hiss(6.0, r), 93.4, -12)
    put("perfect ding", ding(r, 1760), 109.3, -10); put("perfect ding 2", ding(r, 2349), 110.3, -10)
    put("crew cheer", cheer(3.0, r, 10), 111.8, -10); put("ball splash", pour(1.6, r, 80), 112.2, -10)
    put("soft ding", ding(r, 1320), 115.6, -16)
    put("trucks arrive", rumble(3.0, r), 118.1, -12); put("brakes hiss", hiss(0.8, r), 120.0, -14); put("balls pour big", pour(3.6, r, 90), 121.0, -6)
    for tw in (4.9, 9.4, 12.1, 17.2, 22.1, 26.7, 28.4, 30.6, 34.8, 36.4, 41.3, 46.3, 49.1, 52.6, 55.6, 60.4, 63.3, 65.5, 67.3, 69.6, 72.5, 76.8, 78.8, 89.5, 92.2, 93.4, 99.7, 105.5, 109.2, 111.8, 114.3, 118.1, 120.9):
        put("transition whoosh", G.whoosh(0.6, r, peak=0.36, f_lo=300, f_hi=1700, tail=0.25), tw - 0.3, -18)
    out = big[:, PAD:PAD + N].copy()
    return out, rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    words = json.load(open(os.path.join(VOICE, "words.json")))
    x, sr = read_wav(os.path.join(VOICE, "voice48.wav")); assert sr == SR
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
        f.write("# Ball pit short: sound cues\n\nMusic sits ~20 LU under the voice (about 10 %), ducked 4 dB more under speech.\n\n## Score\n" + "".join(f"- {t:6.2f} s  {w}\n" for t, w in sorted(b.cues)))
        f.write("\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB){'  ' + no if no else ''}\n" for t, n, g, no in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
