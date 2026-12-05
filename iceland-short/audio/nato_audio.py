# Sound for "Why Did America's Invisible Jet Lose to a 1960s Missile?": voice + SFX only (the music is added in the edit).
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
VOICE = os.path.join(HERE, "..", "..", "nato-short", "voice")
OUT = os.path.join(HERE, "..", "..", "nato-short", "audio")
TOTAL = 2506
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

def build_sfx():
    r = rng(1999)
    out = np.zeros((2, N)); rows = []
    PAD = ns(8.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0, note=""):
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g, note))
    put("F-16 formation pass (rises over the loop point)", jet_roar(3.4, r, 1.3), -1.0, 0)
    put("second pass", jet_roar(2.2, r, 0.8), 0.5, -4, 0.3)
    put("missile streak", G.whoosh(2.0, r, peak=0.9, f_lo=500, f_hi=4000, tail=0.2, air=0.6), 2.7, -6)
    put("airburst", explosion(r), 4.75, 0); put("debris", G.rattle(1.2, r, heavy=False), 4.95, -12)
    put("map room", st(lp(colored(ns(6.9), r, 1.0), 250) * 0.15), 5.7, -20)
    for t_ in (9.0, 14.1, 20.7, 23.2, 27.8, 32.5, 48.3, 62.4, 72.1, 74.2, 77.2, 79.6): put("hud ping", ding(r, 1320), t_, -14)
    put("F-117 overhead", jet_roar(7.0, r, 0.6), 12.8, -8)
    for (a, b_) in [(19.9, 25.5), (30.0, 44.2), (48.3, 57.5)]: put("night", night_amb(b_ - a, r), a, -12)
    for t_ in np.arange(25.6, 30.0, 0.6): put("radar pulse", ping(r, 2600) * 0.4, t_, -16)
    put("P-18 hum", radar_hum(7.4, r), 30.0, -10)
    for t_ in np.arange(30.2, 37.4, 1.4): put("long echo", ping(r, 700), t_, -14)
    for k in range(20): put("radar tick", ding(r, 2200) * 0.25, 38.0 + k * 0.17, -18)
    put("radar off clunk", modal(0.4, [(300, 1.0, 0.15)], r), 41.3, -6); put("trucks", st(lp(colored(ns(2.8), r, 1.0), 200) * 0.5), 41.4, -8)
    put("night after night", G.whoosh(1.2, r, peak=0.5, f_lo=200, f_hi=1200, tail=0.5), 44.4, -14)
    put("scope blip", ping(r, 1800), 52.3, -8)
    put("launch 1", launch(r), 53.6, -1); put("launch 2", launch(r), 54.25, -2, 0.3)
    put("distant airburst", explosion(r, 0.6), 56.3, -5)
    put("eject rocket", G.whoosh(1.0, r, peak=0.15, f_lo=300, f_hi=5000, tail=0.4, air=0.8), 59.25, -4)
    put("eject bang", explosion(r), 59.3, -10)
    put("canopy snap", G.whoosh(0.4, r, peak=0.1, f_lo=150, f_hi=900, tail=0.2), 60.0, -8)
    put("parachute wind", G.breeze(3.0, r, level=0.8), 60.0, -12)
    put("crash far", explosion(r), 63.2, -16)
    put("helicopter", rotor(3.6, r), 62.1, -5)
    put("street crowd", crowd_bed(5.6, r, voices=10), 65.5, -14); put("laughs", cheer(1.2, r, 12), 70.0, -16)
    put("museum room", st(lp(colored(ns(3.2), r, 1.0), 300) * 0.12), 79.6, -20)
    for tw in (1.9, 5.7, 12.6, 19.9, 25.5, 44.2, 48.3, 57.5, 65.5, 71.0, 79.6, 82.75):
        put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), tw - 0.35, -16)
    out = big[:, PAD:PAD + N].copy(); out[:, :PAD] += big[:, PAD + N:]; out[:, N - PAD:] += big[:, :PAD]  # wrap both ends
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
        f.write("# NATO short: sound cues\n\nMusic sits ~20 LU under the voice (about 10 %), ducked 4 dB more under speech.\n\n## Score\n" + "".join(f"- {t:6.2f} s  {w}\n" for t, w in sorted(b.cues)))
        f.write("\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB){'  ' + no if no else ''}\n" for t, n, g, no in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
