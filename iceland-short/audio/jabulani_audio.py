# Sound for "The Ball Every Goalkeeper Hated": an original score (marimba / pluck-bass / shaker groove with a South
# African lilt, studio glock, lab pad, final fanfare) + synthesized SFX (vuvuzela horns, crowd, kicks, nets, slide
# whistles for the dip / rise / swerve, heat sizzle, panel pops, supermarket chime and scanner beeps, wind-tunnel roar
# that turns turbulent, altitude whoosh, gold shimmer, the catch) + mix on the Iceland toolkit.
# Voice: jabulani-short/voice/voice.wav (Kokoro am_michael), word times in words.json.
import os, json, time
import numpy as np
import iceland_audio as A
from iceland_audio import (Band, stab, pizz_bounce, melody, kick, hat, boom, roll, render_score, ball_kick, net_swish, glove_slap, body_thud,
                           sparkle_sfx, crowd_bed, cheer, mx, speech_spans, duck_db, F, RR, ref_whistle)
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, st, read_wav, write_wav, colored, tt, modal
import instruments as I
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "jabulani-short", "voice")
OUT = os.path.join(HERE, "..", "..", "jabulani-short", "audio")
TOTAL = 2103
DUR = TOTAL / 30
N = ns(DUR)
A.DUR, A.N = DUR, N
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

EV = dict(ball=4.0, jab=5.42, celebrate=8.24, notCel=10.18, n32=12.72, glued=16.0, heat=17.14, rounder=17.88, smoother=18.7, perfect=19.42,
          paper=20.12, kick1=22.15, dipped=22.48, rose=23.52, swerved=24.4, goal1=25.45, supermarket=29.44, nasa=31.4, tunnel=32.52,
          swirls=37.1, steady=38.58, v70=42.14, v80=42.86, wild=45.84, kick2=51.2, goal2=52.25, worse=52.4, high=54.44, kick3=57.3,
          goal3=59.3, gold=61.88, spain=62.78, oneNil=63.8, six=67.4, catch=68.95)
SHOT_A = [0, 148, 204, 280, 343, 438, 628, 795, 912, 1011, 1188, 1410, 1566, 1716, 1811, 1880, 1938, 2058, TOTAL]
PLACE = ["stadium"] * 4 + ["studio"] * 2 + ["stadium", "market", "lab", "lab", "lab", "stadium", "stadium", "stadium", "studio", "stadium", "studio", "stadium"]

def groove(b, t0, t1, chords, vel=0.45, shaker=True, bass=True):
    k = 0; t = t0
    while t < t1:
        ch = chords[(k // 8) % len(chords)]; tones, root = A.CH[ch]
        if bass and k % 4 == 0: b.add("pluck", I.pluck(F(root + 12), 0.7, RR(), 0.35, 0.3), t, -0.1)
        if bass and k % 4 == 3: b.add("pluck", I.pluck(F(root + 19), 0.5, RR(), 0.25, 0.4), t, -0.1)
        if k % 2 == 1: b.add("vibes", I.vibes(F(tones[(k // 2) % 3] + 12), vel, RR(), 0.4, damp=0.25, trem_depth=0.0), t, 0.3)
        if k % 8 == 6: b.add("vibes", I.vibes(F(tones[2] + 19), vel * 0.8, RR(), 0.35, damp=0.25, trem_depth=0.0), t, -0.3)
        if shaker: b.add("hat", hat(0.22 if k % 2 else 0.12), t, 0.25)
        k += 1; t += 0.25

def build_score():
    b = Band()
    # A 2010, South Africa: a bright marimba groove in G, stab on "ball", glock on "Jabulani", lift on "celebrate"
    groove(b, 0.0, 10.0, ["G", "C", "D", "G"], 0.45)
    for t in np.arange(0.0, 10.0, 0.5): b.add("kick", kick(0.45), t, 0)
    stab(b, EV["ball"], "G", 0.7, 0.35)
    melody(b, "glock", [(0, 0.5, 79), (0.5, 0.5, 83), (1, 1, 86)], 0.7, EV["jab"] - 0.05)
    melody(b, "glock", [(0, 0.5, 86), (0.5, 0.5, 88), (1, 1.5, 91)], 0.6, EV["celebrate"] - 0.3)
    b.add("tuba", I.brass(F(43), 0.9, 0.75, RR(), "tuba", scoop=-30, fall=-1.0), EV["notCel"] + 0.05, 0)
    b.cue(0, "A marimba groove in G, stab on 'ball', glock on 'Jabulani', lift on 'celebrate', deflating tuba on 'did not celebrate'")
    # B the studio: light pizzicato + glock; a ding for every tick on the blueprint, a sour note on "paper"
    pizz_bounce(b, 11.2, ["C", "G", "D", "G", "C", "G", "Em", "D", "C"], 0.4, steps=4)
    stab(b, EV["n32"], "C", 0.6, 0.3)
    for k, t in enumerate([EV["rounder"], EV["smoother"], EV["perfect"]]): b.add("glock", I.glock(F(86 + 3 * k), 0.75, RR(), 0.9), t, 0.2)
    b.add("soft", I.brass(F(58), 0.5, 0.45, RR(), "soft", scoop=-30, fall=-0.5), EV["paper"] + 0.05, 0)
    b.cue(11.2, "B studio pizzicato, stab on the exploding panels, three glock dings for the ticks, sour trombone on 'paper'")
    # C the match: driving groove with kicks; stabs on dipped / rose / swerved; goal hit
    groove(b, 20.9, 26.4, ["Em", "C", "D", "Em"], 0.45)
    for t in np.arange(20.9, 25.4, 0.5): b.add("kick", kick(0.7), t, 0)
    for t, ch in [(EV["dipped"], "C"), (EV["rose"], "D"), (EV["swerved"], "Em")]: stab(b, t, ch, 0.7, 0.25)
    stab(b, EV["goal1"], "G", 0.9, 0.5); b.add("cymbal", I.cymbal(0.7, RR(), 2.0), EV["goal1"], 0)
    # D the supermarket: lounge vibes
    for k, ch in enumerate(["Cmaj", "Em", "F", "G"]):
        tones, root = A.CH[ch]
        b.add("pad", I.pad([F(m) for m in tones], 1.0, 0.25, RR(), att=0.1, rel=0.4), 26.5 + k * 1.0)
        b.add("vibes", I.vibes(F(tones[1] + 12), 0.4, RR(), 0.9, damp=0.3), 26.5 + k * 1.0 + 0.5, 0.2)
    b.cue(20.9, "C match groove with stabs on dipped/rose/swerved and a goal hit; D supermarket lounge vibes")
    # E the lab: a mysterious pad, a ticking pulse that speeds up with the speed dial, a dissonant cluster on "wild"
    b.add("pad", I.pad([F(50), F(57), F(62), F(65)], 9.0, 0.38, RR(), att=1.0, rel=1.2), 30.5)
    b.add("pad", I.pad([F(52), F(59), F(64), F(67)], 8.0, 0.36, RR(), att=0.8, rel=1.0), 39.4)
    t = 33.7
    while t < 47.0:
        b.add("glock", I.glock(F(98), 0.18, RR(), 0.15), t, 0.4); t += 0.5 if t < 41.0 else 0.25 if t < 44.5 else 0.125
    for m in (61, 62, 66, 67): b.add("vibes", I.vibes(F(m + 12), 0.5, RR(), 1.2, damp=0.4, trem_depth=0.6), EV["wild"], 0.0)
    b.add("boom", boom(0.7, 1.2), EV["wild"], 0)
    b.cue(30.5, "E lab pad, ticking that speeds up with the dial, dissonant cluster on 'went wild'")
    # F free kick + altitude + the long shot: the groove returns, a low boom on "it got worse"
    groove(b, 47.0, 60.2, ["Em", "C", "D", "B" if "B" in A.CH else "D"], 0.45)
    for t in np.arange(47.0, 52.2, 0.5): b.add("kick", kick(0.65), t, 0)
    b.add("boom", boom(0.9, 1.6), EV["worse"], 0)
    for t in np.arange(56.9, 60.2, 0.25): b.add("kick", kick(0.55), t, 0)
    stab(b, EV["goal2"], "Em", 0.8, 0.3); stab(b, EV["goal3"], "G", 0.8, 0.4)
    # G the final: a brass fanfare in D, cymbal, shimmer for the gold ball
    for k, (ch, d) in enumerate([("D", 0.25), ("D", 0.25), ("G", 0.5), ("A", 0.5), ("D", 1.4)]): stab(b, EV["spain"] - 0.25 + [0, 0.25, 0.5, 0.95, 1.4][k], ch, 0.85, d)
    b.add("cymbal", I.cymbal(0.9, RR(), 2.6), EV["spain"], 0)
    melody(b, "glock", [(0, 0.5, 86), (0.5, 0.5, 90), (1, 1, 93), (2, 1, 98)], 0.6, EV["gold"] - 0.3)
    # H four years later: the opening groove again, so the end runs back into the start when the short loops
    groove(b, 64.6, DUR, ["G", "C", "D", "G"], 0.45)
    for t in np.arange(64.6, DUR, 0.5): b.add("kick", kick(0.45), t, 0)
    stab(b, EV["catch"], "G", 0.75, 0.3)
    b.cue(47.0, "F groove for the free kick / altitude / long shot, boom on 'it got worse'; G fanfare + gold shimmer; H opening groove back for the loop")
    return b

# ---------------- SFX ----------------
def vuvuzelas(dur, r, horns=26, f0=233.0):
    """a stand of vuvuzelas: detuned buzzy saws around B-flat 3, each blown in breaths of 1-3 s"""
    n = ns(dur); out = np.zeros((2, n)); t = tt(dur)
    for k in range(horns):
        f = f0 * 2 ** (r.uniform(-0.25, 0.25) / 12) * (2 if r.random() < 0.08 else 1)
        ph = 2 * np.pi * np.cumsum(f * (1 + 0.004 * np.sin(2 * np.pi * r.uniform(4, 7) * t + r.uniform(0, 6)))) / SR
        saw = sum(np.sin(h * ph) / h ** 0.9 for h in range(1, 12))
        env = np.zeros(n); p = r.uniform(-0.5, 0.5)
        tb = r.uniform(-1.0, 0.5)
        while tb < dur:
            L = r.uniform(0.9, 3.0); a, z = max(0, ns(tb)), min(n, ns(tb + L))
            if z > a:
                seg = np.ones(z - a); ra = min(len(seg), ns(0.08)); seg[:ra] = np.linspace(0, 1, ra); seg[-ra:] = np.minimum(seg[-ra:], np.linspace(1, 0, ra))
                env[a:z] = seg * r.uniform(0.5, 1.0)
            tb += L + r.uniform(0.2, 1.2)
        out += pan(saw * env * 0.05, p)
    y = hp(lp(out, 3200), 180)
    return y
def slide(dur, f0, f1, r, wob=0.0):
    """slide-whistle glide f0 -> f1 (with an optional wobble)"""
    t = tt(dur); f = f0 * (f1 / f0) ** (t / dur) * (1 + wob * np.sin(2 * np.pi * 9 * t))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.15 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return fades(y * 0.25 + 0.02 * r.standard_normal(len(t)), 0.03, 0.05)
def sizzle(dur, r):
    n = ns(dur); y = hp(r.standard_normal(n), 3000) * (0.3 + 0.7 * (r.random(n) < 0.02))
    return fades(y * 0.25, 0.1, 0.3)
def beep(f=2200, dur=0.12):
    t = tt(dur); return fades(np.sign(np.sin(2 * np.pi * f * t)) * 0.12, 0.004, 0.01)
def chime(r):
    a = modal(1.4, [(660, 1.0, 1.2), (1320, 0.3, 0.6)], r) * 0.5; b2 = modal(1.6, [(523, 1.0, 1.4), (1046, 0.3, 0.7)], r) * 0.5
    out = np.zeros(ns(2.2)); out[: len(a)] += a; out[ns(0.45): ns(0.45) + len(b2)] += b2[: len(out) - ns(0.45)]
    return out
def tunnel_roar(dur, r, wild_from=None, k_speed=None):
    n = ns(dur); t = tt(dur)
    body = lp(colored(n, r, 1.0), 900) * 0.6 + hp(lp(r.standard_normal(n), 2500), 600) * 0.15
    spd = k_speed(t) if k_speed else np.ones(n)
    y = body * (0.4 + 0.6 * spd)
    fan = np.sin(2 * np.pi * np.cumsum(60 + 90 * spd) / SR) * 0.08
    y = y + fan
    if wild_from is not None:
        w = np.clip((t - wild_from) / 0.8, 0, 1)
        y = y * (1 + w * 0.6 * np.sin(2 * np.pi * 7.5 * t) * np.sin(2 * np.pi * 1.3 * t)) + w * 0.15 * hp(r.standard_normal(n), 1500) * (np.sin(2 * np.pi * 11 * t) > 0.3)
    return st(y)

def build_sfx():
    r = rng(2010)
    out = np.zeros((2, N)); rows = []
    def put(name, x, t, g=0.0, p=0.0, note=""):
        if np.ndim(x) == 1: x = pan(x, p)
        place(out, x, t, dbg(g)); rows.append((t, name, g, note))
    for i in range(1, len(SHOT_A)):
        a, b_ = SHOT_A[i - 1] / 30, SHOT_A[i] / 30; d = b_ - a + 0.3; pl = PLACE[i - 1]
        if pl == "stadium":
            put("crowd", crowd_bed(d, r, voices=20), a, -10)
            put("vuvuzelas", vuvuzelas(d, r, horns=22 if i != 4 else 30), a, -9 if i in (3, 4) else -13)
        elif pl == "studio": put("studio hum", st(lp(colored(ns(d), r, 1.0), 300) * 0.25), a, -22)
        elif pl == "market": put("store tone", crowd_bed(d, r, voices=4), a, -22)
    # studio
    put("panels pop apart", mx(G.whoosh(0.7, r, peak=0.08, f_lo=900, f_hi=5000, tail=0.3), modal(0.4, [(1800, 0.5, 0.1), (2600, 0.3, 0.08)], r) * 0.4), EV["n32"] - 0.05, -6)
    for k in range(8): put("panel click", G.clink(r, f0=1400 + 120 * k, dur=0.08), 16.25 + k * 0.1, -12, -0.4 + 0.1 * k)
    put("heat sizzle", sizzle(1.6, r), 16.3, -10)
    put("whoosh to blueprint", G.whoosh(0.6, r, peak=0.35, f_lo=600, f_hi=3000, tail=0.2), EV["rounder"] - 0.5, -12)
    put("paper flutter", A.paper_rustle(r, 0.5), EV["paper"] - 0.1, -10)
    # the match
    put("ref whistle", ref_whistle(r, 0.6), 21.0, -10, 0.4)
    put("kick", ball_kick(r), EV["kick1"], -2)
    put("slide down", slide(0.5, 1400, 600, r), EV["dipped"] - 0.1, -12, -0.2)
    put("slide up", slide(0.6, 600, 1600, r), EV["rose"] - 0.15, -12, 0.0)
    put("slide wobble", slide(0.9, 1500, 900, r, wob=0.12), EV["swerved"] - 0.1, -12, 0.2)
    put("keeper dive", body_thud(r), 25.2, -8); put("net", net_swish(r), EV["goal1"], -4)
    put("goal roar", cheer(3.0, r, 40), EV["goal1"], -4)
    # supermarket
    put("store chime", chime(r), 26.6, -10, 0.3); put("scanner beep", beep(), 27.9, -16, -0.4); put("scanner beep", beep(), EV["supermarket"] + 0.05, -12, -0.4)
    # lab: roar rising with the dial, turbulent on "wild"
    def spd(tl, base=0.0): return np.clip(tl / 1.0, 0, 1) * 0.5
    put("tunnel roar", tunnel_roar(SHOT_A[10] / 30 - 30.4 + 0.3, r, k_speed=lambda tl: 0.45 + 0 * tl), 30.4, -12)
    put("tunnel roar", tunnel_roar(SHOT_A[11] / 30 - SHOT_A[10] / 30 + 0.3, r, wild_from=EV["wild"] - SHOT_A[10] / 30,
        k_speed=lambda tl: np.clip(0.4 + 0.6 * (tl - (EV["v70"] - 1.0 - SHOT_A[10] / 30)) / 2.0, 0.4, 1.0)), SHOT_A[10] / 30, -9)
    put("fan switch", G.clink(r, f0=900, dur=0.1), 30.7, -10)
    put("wobble rattle", G.rattle(1.2, r, heavy=False), EV["wild"], -10)
    # free kick, altitude, long shot
    put("ref whistle", ref_whistle(r, 0.4, trill=False), 49.6, -12, 0.3)
    put("kick", ball_kick(r), EV["kick2"], -2); put("knuckle wobble", slide(0.9, 900, 1300, r, wob=0.2), EV["kick2"] + 0.1, -14)
    put("net", net_swish(r), EV["goal2"], -4)
    put("altitude rise", G.whoosh(3.0, r, peak=0.6, f_lo=200, f_hi=1400, tail=0.8, air=0.4), 52.6, -8)
    put("high wind", G.breeze(4.0, r, level=1.0), 53.2, -10)
    put("kick", ball_kick(r), EV["kick3"], -2); put("fast whoosh", G.whoosh(1.6, r, peak=0.5, f_lo=500, f_hi=3500, tail=0.3, air=0.5), EV["kick3"] + 0.1, -6)
    put("keeper dive", body_thud(r), 59.0, -8); put("net", net_swish(r), EV["goal3"], -4); put("goal roar", cheer(1.4, r, 30), EV["goal3"], -6)
    # final
    put("gold shimmer", sparkle_sfx(r, 10), EV["gold"] - 0.1, -6); put("gold shimmer", sparkle_sfx(r, 6), EV["gold"] + 0.3, -10)
    put("final whistle", ref_whistle(r, 0.9), 62.3, -10, -0.3); put("final roar", cheer(3.0, r, 50), EV["spain"] - 0.1, -2)
    # 2014 ball + the catch
    put("panels pop", modal(0.4, [(1600, 0.6, 0.1), (2400, 0.3, 0.08)], r) * 0.5, EV["six"] - 0.2, -8)
    put("panels click back", G.clink(r, f0=1700, dur=0.1), EV["six"] + 0.95, -10)
    put("kick", ball_kick(r) * 0.6, 68.5, -8)
    put("glove catch", mx(glove_slap(r), body_thud(r) * 0.6), EV["catch"], 0)
    for tw in (4.6, 11.3, 20.8, 26.4, 30.3, 47.0, 52.1, 60.3, 64.5):
        put("transition whoosh", G.whoosh(0.75, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), tw - 0.38, -15)
    return out, rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    words = json.load(open(os.path.join(VOICE, "words.json")))
    x, sr = read_wav(os.path.join(VOICE, "voice.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS")
    b = build_score(); m = render_score(b); log("score", f"{lufs(m):.2f}")
    m = m * dbg(duck_db(speech_spans(words)))[None, :]; m *= dbg(vref - 11.0 - lufs(m))
    nomusic = os.environ.get("NOMUSIC") == "1"
    s, rows = build_sfx(); s *= dbg(vref - (10.0 if nomusic else 12.0) - lufs(s)); log("sfx done")
    if nomusic: m = m * 0.0; log("music off: voice + sfx only")
    mix0 = v + m + s; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    y = fades(y, 0.0, 0.004); write_wav(os.path.join(OUT, "mix_sfx.wav" if nomusic else "mix.wav"), y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Jabulani short: sound cues\n\n## Score\n" + "".join(f"- {t:6.2f} s  {w}\n" for t, w in sorted(b.cues)))
        f.write("\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB){'  ' + no if no else ''}\n" for t, n, g, no in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
