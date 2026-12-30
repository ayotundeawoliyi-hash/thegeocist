# Sound for "Why Every Pitch Gets Watered Before Kick-Off": a match-day groove, a cool pad for the X-ray, music kept
# ~20 LU under the voice (about 10 %) and ducked while he speaks; SFX: rotor sprinklers, pop-up clunks, dry roll with
# bobbles vs a wet skid, quick passes, X-ray scans, trickling water, the cube filling, whistle.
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
VOICE = os.path.join(HERE, "..", "..", "water-short", "voice")
OUT = os.path.join(HERE, "..", "..", "water-short", "audio")
TOTAL = 1992
DUR = TOTAL / 30
N = ns(DUR)
A.DUR, A.N = DUR, N
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

def groove(b, t0, t1, chords, vel=0.42):
    k = 0; t = t0
    while t < t1:
        ch = chords[(k // 8) % len(chords)]; tones, root = A.CH[ch]
        if k % 4 == 0: b.add("pluck", I.pluck(F(root + 12), 0.7, RR(), 0.35, 0.3), t, -0.1)
        if k % 4 == 3: b.add("pluck", I.pluck(F(root + 19), 0.5, RR(), 0.25, 0.4), t, -0.1)
        if k % 2 == 1: b.add("vibes", I.vibes(F(tones[(k // 2) % 3] + 12), vel, RR(), 0.4, damp=0.25, trem_depth=0.0), t, 0.3)
        b.add("hat", hat(0.2 if k % 2 else 0.1), t, 0.25)
        k += 1; t += 0.25

def space(b, t0, t1, chords, bar=2.0, arp=True, vel=0.35):
    """slow pads with a twinkling glock / musicbox arpeggio: the lunar theme"""
    t = t0; k = 0
    while t < t1 - 0.2:
        ch = chords[k % len(chords)]; tones, root = A.CH[ch]; L = min(bar, t1 - t)
        b.add("pad", I.pad([F(root), F(tones[0] + 12), F(tones[1] + 12), F(tones[2] + 12)], L + 0.6, 0.34, RR(), att=0.5, rel=0.8), t)
        if arp:
            for j in range(int(L / 0.25)):
                m = [tones[0], tones[1], tones[2], tones[1]][j % 4] + 24 + (12 if j % 8 >= 4 else 0)
                b.add("musicbox" if j % 2 else "glock", (I.musicbox if j % 2 else I.glock)(F(m), vel * (0.8 if j % 4 else 1.0), RR(), 0.5), t + j * 0.25, 0.35 if j % 2 else -0.35)
        t += bar; k += 1

EV = dict(pop=5.4, kdry=11.2, kwet=19.65, friction=13.7, less=21.1, under=33.2, lift=33.6, popup=36.0, sand=38.8, gravel=42.2, heat=46.2, mm3=50.8,
          litres=53.3, tonnes=55.5, half=58.6, fin=61.2, speeding=64.6)
def build_score():
    b = Band()
    groove(b, 0.0, 33.0, ["G", "C", "D", "G", "Em", "C", "D", "G"], 0.4)
    for t in np.arange(0.0, 32.8, 0.5): b.add("kick", kick(0.42), t, 0)
    stab(b, EV["less"], "C", 0.5, 0.3)
    b.cue(0, "match-day groove (marimba, pluck bass, shaker)")
    space(b, 33.0, 49.3, ["Em", "C", "D", "Em"], 2.0, vel=0.3)
    b.cue(33.0, "the X-ray: a cool pad with twinkling arpeggios")
    groove(b, 49.3, DUR, ["G", "C", "D", "G"], 0.4)
    for t in np.arange(49.3, DUR - 0.5, 0.5): b.add("kick", kick(0.45), t, 0)
    stab(b, EV["tonnes"], "G", 0.6, 0.4)
    for k_, (ch, d) in enumerate([("C", 0.3), ("D", 0.3), ("G", 1.6)]): stab(b, EV["speeding"] - 0.6 + [0, 0.3, 0.6][k_], ch, 0.6, d)
    b.cue(49.3, "groove back for the numbers, half time and the finish; C-D-G button on 'speeding up the game'")
    return b

def sprinkler(dur, r, k=1.0):
    """rotor sprinklers: a hiss of spray plus the tk-tk-tk of the rotor arm"""
    n = ns(dur); t = tt(dur)
    hiss = hp(lp(r.standard_normal(n), 7000), 1500) * 0.18
    ticks = np.zeros(n)
    for tk in np.arange(0, dur, 0.11): i = ns(tk); ticks[i:i + 60] += np.exp(-np.arange(min(60, n - i)) / 9) * 0.5 * (0.6 + 0.4 * r.random())
    return st((hiss + hp(ticks, 1200) * 0.25) * k)
def roll_rumble(dur, r, k=1.0, bob=False):
    n = ns(dur); t = tt(dur); y = lp(colored(n, r, 1.0), 400) * 0.5 * np.clip(1 - t / dur, 0, 1)
    if bob:
        for tb in np.arange(0.1, dur * 0.8, 0.35): i = ns(tb); y[i:i + 800] += lp(r.standard_normal(min(800, n - i)), 300)[: min(800, n - i)] * 0.5 * np.exp(-np.arange(min(800, n - i)) / 200)
    return st(y * k)
def skid(dur, r):
    n = ns(dur); t = tt(dur); return st(hp(lp(r.standard_normal(n), 5000), 1200) * 0.12 * np.clip(1 - t / dur, 0, 1) ** 0.7)
def scan(r, dur=1.2):
    t = tt(dur); f = 300 * (8 ** (t / dur)); return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.12 + 0.03 * hp(r.standard_normal(len(t)), 3000), 0.05, 0.3)

def build_sfx():
    r = rng(305)
    out = np.zeros((2, N)); rows = []
    def put(name, x, t, g=0.0, p=0.0, note=""):
        if np.ndim(x) == 1: x = pan(x, p)
        place(out, x, t, dbg(g)); rows.append((t, name, g, note))
    put("stadium ambience", crowd_bed(DUR, r, voices=6), 0.0, -24)
    put("sprinklers", sprinkler(3.6, r), 0.0, -10)
    put("pop-up clunk", modal(0.3, [(420, 1.0, 0.12), (900, 0.4, 0.08)], r) * 0.6, EV["pop"] - 0.3, -6)
    put("sprinklers", sprinkler(2.0, r), EV["pop"], -8)
    put("valve wheel squeak", G.swing_squeak(r) if hasattr(G, "swing_squeak") else ding(r, 900), 4.4, -14)
    put("kick (dry)", ball_kick(r), EV["kdry"], -3); put("dry roll + bobbles", roll_rumble(5.0, r, 1.0, bob=True), EV["kdry"] + 0.05, -8)
    put("hud pop", ding(r, 900), EV["friction"] - 0.2, -12)
    put("kick (wet)", mx(ball_kick(r), hp(lp(r.standard_normal(ns(0.3)), 4000), 1000) * 0.2), EV["kwet"], -3); put("wet skid", skid(5.0, r), EV["kwet"] + 0.05, -8)
    put("hud pop", ding(r, 1568), EV["less"] - 0.2, -12)
    for k in range(12): put("quick pass", ball_kick(r) * 0.55, 25.5 + k * 0.62, -9, -0.3 + 0.06 * k)
    for t_ in (EV["under"] - 0.1,): put("dive whoosh", G.whoosh(0.9, r, peak=0.4, f_lo=300, f_hi=2400, tail=0.3), t_, -9)
    put("slab lifts out", mx(lp(colored(ns(1.4), r, 1.0), 200) * 0.4, scan(r, 1.4)), EV["lift"], -8)
    for t_ in (EV["popup"], EV["sand"], EV["gravel"], EV["heat"]): put("x-ray scan", scan(r, 0.8), t_ - 0.3, -12); put("hud pop", ding(r, 1320), t_ - 0.2, -13)
    put("trickle", hp(lp(r.standard_normal(ns(3.0)), 6000), 2500) * 0.05 * (np.random.default_rng(3).random(ns(3.0)) < 0.004).astype(float) * 6, 39.0, -10)
    put("heat hum", st(lp(colored(ns(4.5), r, 1.0), 300) * 0.4), 44.6, -16)
    put("hud pop", ding(r, 1175), EV["mm3"] - 0.2, -12)
    put("water fills the cube", mx(lp(r.standard_normal(ns(1.2)), 1500) * 0.3, G.splash_big(r) if hasattr(G, "splash_big") else boom(0.5, 0.6)), 52.8, -8)
    put("hud pop", ding(r, 1320), EV["litres"] - 0.2, -12); put("big hud pop", mx(ding(r, 1568), boom(0.5, 0.6)), EV["tonnes"] - 0.2, -8)
    put("half-time whistle", ref_whistle(r, 0.9), 57.3, -10, 0.3)
    put("sprinklers", sprinkler(2.0, r), 57.9, -9)
    put("sprinklers", sprinkler(4.0, r), 59.8, -10)
    put("fast pass", ball_kick(r), EV["fin"], -3); put("fast skid", skid(1.0, r), EV["fin"] + 0.05, -8)
    put("sparkles", sparkle_sfx(r, 8), EV["speeding"] - 0.1, -12)
    for tw in (3.5, 9.9, 17.7, 25.3, 32.9, 35.9, 49.3, 52.5, 57.1, 59.8):
        put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), tw - 0.35, -17)
    return out, rows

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

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    words = json.load(open(os.path.join(VOICE, "words.json")))
    x, sr = read_wav(os.path.join(VOICE, "voice.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS")
    b = build_score(); m = render_score(b); log("score", f"{lufs(m):.2f}")
    # music about 20 LU under the voice (~10 % of its level), dipping a further 4 dB while he speaks
    m = m * dbg(duck_db(speech_spans(words), depth=-4.0))[None, :]; m *= dbg(vref - 20.0 - lufs(m))
    s, rows = build_sfx(); s *= dbg(vref - 11.0 - lufs(s)); log("sfx done")
    mix0 = v + m + s; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    y = fades(y, 0.0, 0.004); write_wav(os.path.join(OUT, "mix.wav"), y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Water short: sound cues\n\nMusic sits ~20 LU under the voice (about 10 %), ducked 4 dB more under speech.\n\n## Score\n" + "".join(f"- {t:6.2f} s  {w}\n" for t, w in sorted(b.cues)))
        f.write("\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB){'  ' + no if no else ''}\n" for t, n, g, no in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
