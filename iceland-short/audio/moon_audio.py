# Sound for "What If You Took a Free Kick on the Moon?": an original score (a wondering space pad + glock / musicbox
# arpeggios on the Moon, the marimba groove back on Earth, a pulse for the 211 km/h shot, a warm resolve at the end),
# kept low under the voice (about -20 LU, about 10 % of the voice's level, and ducked while he speaks) + SFX.
# On Earth: crowd, vuvuzelas, whistle, kick, net, roar. On the Moon there is no air, so no sound travels: the stadium
# is silent; we hear only what a player would hear inside the helmet: breathing, a suit hum, the radio's beeps, kicks
# and landings as dull thuds felt through the boots, and the crowd as a tinny cheer on the helmet radio.
# Voice: moon-short/voice/voice.wav (Kokoro am_michael), word times in words.json.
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
VOICE = os.path.join(HERE, "..", "..", "moon-short", "voice")
OUT = os.path.join(HERE, "..", "..", "moon-short", "audio")
TOTAL = 2232
DUR = TOTAL / 30
N = ns(DUR)
A.DUR, A.N = DUR, N
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

EV = dict(boot=5.2, v108=5.56, curls=8.44, netE=11.95, moon=12.92, mKick=16.55, noAir=21.46, curve=23.34, dip=24.04, swerve=24.6,
          straight=25.56, gravity=28.18, jump=27.75, rising=32.34, m24=33.76, ten=35.5, sails=38.38, land1=44.25, deg45=47.24, land45=50.0,
          hardest=51.22, kick211=55.3, v211=53.38, twoKm=57.4, land211=60.7, m25=61.6, v30=64.64, pass_=66.95, catch=69.9, always=72.82, leap=71.75)
EARTH = (2.4, 12.8)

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

def build_score():
    b = Band()
    # hook on the Moon: a wondering pad + twinkles
    space(b, 0.0, 2.4, ["Cmaj"], 2.4)
    b.cue(0, "space pad + twinkle arpeggio (hook)")
    # Earth: the stadium groove, a stab on 108, the goal hit
    groove(b, 2.4, 12.8, ["G", "C", "D", "G"])
    for t in np.arange(2.4, 12.6, 0.5): b.add("kick", kick(0.45), t, 0)
    stab(b, EV["v108"], "G", 0.6, 0.3); stab(b, EV["netE"], "D", 0.8, 0.5); b.add("cymbal", I.cymbal(0.6, RR(), 2.0), EV["netE"], 0)
    b.cue(2.4, "Earth: marimba groove, stab on '108', goal hit")
    # the Moon: the space theme, a lift for the long arcs, a pulse for the hardest shot, a warm resolve on 'always wins'
    space(b, 12.8, 46.6, ["Cmaj", "Em", "F", "G", "Am" if "Am" in A.CH else "Em", "F", "Dm", "G"], 2.1)
    stab(b, EV["m24"], "C", 0.45, 0.6)
    space(b, 46.6, 50.8, ["F", "G"], 2.1, vel=0.4)
    space(b, 50.8, 56.0, ["Em", "D"], 2.6, arp=False)
    for t in np.arange(51.2, 55.3, 0.5): b.add("kick", kick(0.5 + 0.1 * (t - 51.2)), t, 0)
    stab(b, EV["kick211"], "Em", 0.85, 0.6); b.add("cymbal", I.cymbal(0.6, RR(), 2.4), EV["kick211"], 0)
    space(b, 56.0, 61.1, ["C", "G"], 2.55)
    space(b, 61.1, DUR, ["F", "C", "G", "C"], 2.4, vel=0.32)
    for k_, (ch, d) in enumerate([("F", 0.3), ("G", 0.3), ("C", 1.6)]): stab(b, EV["always"] - 0.6 + [0, 0.3, 0.6][k_], ch, 0.6, d)
    b.cue(12.8, "Moon: space theme; lift on 45 deg; pulse into the 211 km/h strike; warm F-G-C resolve on 'always wins'")
    return b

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

def build_sfx():
    r = rng(1969)
    out = np.zeros((2, N)); rows = []
    def put(name, x, t, g=0.0, p=0.0, note=""):
        if np.ndim(x) == 1: x = pan(x, p)
        place(out, x, t, dbg(g)); rows.append((t, name, g, note))
    # Earth
    a, b_ = EARTH
    put("crowd", crowd_bed(b_ - a + 0.3, r, voices=22), a, -10); put("vuvuzelas", A.crowd_bed(b_ - a, r, roar=0.2, voices=10), a, -16)
    put("ref whistle", ref_whistle(r, 0.5, trill=False), 3.1, -10, 0.3)
    for k in range(6): put("run-up step", lp(ball_kick(r), 600) * 0.3, 3.9 + k * 0.22, -16, -0.2)
    put("kick", ball_kick(r), EV["boot"], -2)
    put("whoosh", G.whoosh(1.2, r, peak=0.4, f_lo=500, f_hi=3200, tail=0.3, air=0.4), EV["curls"], -8)
    put("keeper dive", body_thud(r), 11.45, -8); put("net", net_swish(r), EV["netE"], -4); put("goal roar", cheer(1.6, r, 40), EV["netE"], -4)
    # into space
    put("space whoosh", G.whoosh(1.6, r, peak=0.8, f_lo=150, f_hi=2400, tail=0.8, air=0.6), 12.2, -6)
    put("radio static", radio_static(0.5, r), 12.85, -12); put("quindar", quindar(), 13.2, -14, 0.2)
    # the Moon: helmet ambience everywhere except the Earth shots
    for (s0, s1) in [(0.0, 2.4), (12.8, DUR)]:
        put("helmet breathing", breathing(s1 - s0, r), s0, -20); put("suit hum", suit_hum(s1 - s0, r), s0, -24)
    put("quindar", quindar(), 0.15, -14, 0.2)
    put("moon kick (felt)", thud(r), EV["mKick"], -3)
    put("hud pop", ding(r, 1568), 16.75, -14)
    put("radio quindar", quindar(2525, 0.2), 20.9, -16)
    put("no air: hush", G.whoosh(1.0, r, peak=0.15, f_lo=2000, f_hi=300, tail=0.6, air=0.1), EV["noAir"] - 0.3, -14)
    for t_, f_ in [(EV["curve"], 1320), (EV["dip"], 1480), (EV["swerve"], 1660)]: put("cross-out ding", ding(r, f_), t_ - 0.05, -12)
    put("laser line", slide(1.4, 900, 1800, r), EV["straight"] - 0.1, -16)
    put("gravity pop", ding(r, 1175), EV["gravity"] - 0.1, -12)
    put("floaty jump", slide(2.0, 300, 700, r), EV["jump"], -14, -0.2)
    put("long rise", slide(3.8, 400, 1400, r), 30.3, -16, 0.2)
    for k in range(10): put("crossbar tick", ding(r, 1200 + 60 * k) * 0.6, EV["ten"] - 0.2 + k / 9, -16)
    put("radio crowd ooh", tinny(cheer(1.8, r, 30)), EV["sails"] + 1.2, -14)
    put("landing (felt)", thud(r, 0.8), EV["land1"], -6); put("dust hiss", hp(lp(r.standard_normal(ns(1.2)), 2500), 800) * fades(np.ones(ns(1.2)), 0.02, 1.0) * 0.06, EV["land1"] + 0.05, -16)
    put("hud tick", ding(r, 1760) * 0.5, 46.0, -14)
    put("moon kick 45 (felt)", thud(r, 0.9), 47.0, -4); put("landing far", thud(r, 0.5), 50.05, -10)
    put("power build", G.whoosh(2.0, r, peak=0.9, f_lo=150, f_hi=1200, tail=0.1, air=0.3), 53.3, -12)
    put("monster kick (felt)", mx(thud(r, 1.4), boom(0.8, 0.9)), EV["kick211"], 0)
    put("hud pop", ding(r, 1568), EV["v211"] - 0.15, -12)
    put("climb", slide(2.1, 300, 1600, r), 56.0, -16)
    t = 58.1
    while t < 59.8: put("clock tick", ding(r, 2400) * 0.25, t, -18); t += 0.18
    put("yawn (radio)", tinny(G.whoa(r)), 58.6, -16)
    put("landing 2 km (felt, faint)", thud(r, 0.4), EV["land211"], -14)
    put("hud pop", ding(r, 1320), EV["m25"], -14); put("hud pop", ding(r, 1568), EV["v30"], -14)
    put("gentle pass (felt)", thud(r, 0.35), EV["pass_"], -8)
    t = EV["pass_"] + 0.1
    while t < EV["catch"]: put("clock tick", ding(r, 2200) * 0.22, t, -18); t += 0.5
    put("catch (felt)", mx(lp(glove_slap(r), 900), lp(body_thud(r), 400) * 0.6), EV["catch"], -2)
    put("radio crowd cheer", tinny(cheer(3.0, r, 50)), EV["catch"] + 0.2, -10)
    put("floaty leap", slide(2.4, 300, 800, r), EV["leap"], -14)
    put("sparkles", sparkle_sfx(r, 10), EV["always"] - 0.1, -12)
    for tw in (2.4, 15.15, 20.85, 30.15, 42.45, 46.65, 61.1):
        put("transition whoosh", G.whoosh(0.7, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), tw - 0.35, -17)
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
    nomusic = os.environ.get("NOMUSIC") == "1"
    s, rows = build_sfx(); s *= dbg(vref - (9.0 if nomusic else 11.0) - lufs(s)); log("sfx done")
    if nomusic: m = m * 0.0
    mix0 = v + m + s; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    y = fades(y, 0.0, 0.004); write_wav(os.path.join(OUT, "mix_sfx.wav" if nomusic else "mix.wav"), y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Moon short: sound cues\n\nMusic sits ~20 LU under the voice (about 10 %), ducked 4 dB more under speech.\n\n## Score\n" + "".join(f"- {t:6.2f} s  {w}\n" for t, w in sorted(b.cues)))
        f.write("\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB){'  ' + no if no else ''}\n" for t, n, g, no in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
