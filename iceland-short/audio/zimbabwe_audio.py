# Sound for the Zimbabwe hyperinflation short: original score + synthesized SFX + mix on the Iceland toolkit.
# Voice: zimbabwe-short/voice/voice_titan.wav (user's ElevenLabs recording), word times in words.json.
import os, json, time
import numpy as np
import iceland_audio as A
from iceland_audio import (Band, stab, oompah, pizz_bounce, melody, snare_pat, roll, kick, hat, boom, render_score, ball_kick,
                           glove_slap, body_thud, sparkle_sfx, paper_rustle, cash_register, crowd_bed, cheer, mx, speech_spans, duck_db, F, RR)
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, st, read_wav, write_wav, colored, tt, modal
import instruments as I
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "zimbabwe-short", "voice")
OUT = os.path.join(HERE, "..", "..", "zimbabwe-short", "audio")
TOTAL = 2094
DUR = TOTAL / 30
N = ns(DUR)
A.DUR, A.N = DUR, N
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

EV = dict(offer=2.3, quadrillion=4.33, oneUSD=7.77, one=9.77, flash=322 / 30, worthMore=13.73, happened=16.4, collapsed=17.83, closed=19.13,
          outOfMoney=21.53, printed=23.0, moreMoney=24.67, higher=27.37, print1=30.23, evenMore=33.03, change=[35.17, 35.97, 36.53], bricks=38.4,
          vanish=42.77, doubling0=45.57, note=49.27, zeros=52.17, worthless=56.77, trust=59.73, gone=61.67, paper=62.97, souvenir=66.33, moreThan=67.5)
SHOT_A = [0, 98, 290, 322, 470, 520, 563, 605, 668, 725, 853, 940, 1040, 1132, 1235, 1336, 1452, 1643, 1737, 1917, 2040, TOTAL]
PLACE = ["town"] + ["bank"] * 2 + ["town"] * 4 + ["bank"] * 2 + ["town"] + ["bank"] * 2 + ["town"] * 4 + ["bank"] + ["town"] * 2 + ["bank"] + ["town"]

def marimba(b, t0, notes, vel=0.5, p=0.1):
    for (beat, d, m) in notes:
        b.add("vibes", I.vibes(F(m), vel, RR(), 0.5, damp=0.32, trem_depth=0.0), t0 + beat * 0.5, p)

def groove(b, t0, t1, chords, vel=0.45, shaker=True):
    k = 0; t = t0
    while t < t1:
        ch = chords[(k // 8) % len(chords)]; tones, root = A.CH[ch]
        if k % 4 == 0: b.add("pluck", I.pluck(F(root + 12), 0.7, RR(), 0.35, 0.3), t, -0.1)
        if k % 4 == 3: b.add("pluck", I.pluck(F(root + 19), 0.5, RR(), 0.25, 0.4), t, -0.1)
        if k % 2 == 1: b.add("vibes", I.vibes(F(tones[(k // 2) % 3] + 12), vel, RR(), 0.4, damp=0.25, trem_depth=0.0), t, 0.3)
        if shaker: b.add("hat", hat(0.22 if k % 2 else 0.12), t, 0.25)
        k += 1; t += 0.25

def build_score():
    b = Band()
    # A the offer: sneaky pizz, stab on 'quadrillion', ding on 'one US dollar', a deflating tuba on "One."
    pizz_bounce(b, 0.0, ["Dm", "A", "Dm", "A", "Dm", "Gm", "A", "Dm", "Gm", "A"], 0.45, steps=4)
    stab(b, EV["quadrillion"], "Bb", 0.75, 0.5)
    melody(b, "glock", [(0, 0.5, 86), (0.5, 1, 93)], 0.7, EV["oneUSD"] + 0.02)
    b.add("tuba", I.brass(F(38), 0.9, 0.7, RR(), "tuba", scoop=-30, fall=-1.0), EV["one"] + 0.05, 0)
    b.add("cymbal", I.cymbal(0.6, RR(), 1.8), EV["flash"] - 0.04, 0)
    b.cue(0, "A the offer: pizzicato, stab on 'quadrillion', ding on 'one US dollar', deflating tuba on 'One.'")
    # B 1980: warm marimba groove in D, glock on 'worth more'
    groove(b, 10.8, 16.3, ["D", "G", "A", "D"], 0.42)
    melody(b, "glock", [(0, 1, 81), (1, 1, 86), (2, 2, 90)], 0.6, EV["worthMore"])
    # C decline: minor walk down, booms on 'collapsed' and 'closed', sad trombone on 'out of money'
    for k, m in enumerate([45, 43, 41, 40, 38]): b.add("tuba", I.brass(F(m), 0.42, 0.55, RR(), "tuba"), 16.4 + k * 0.5, -0.1)
    b.add("boom", boom(0.8, 1.2), EV["collapsed"], 0); b.add("boom", boom(0.9, 1.2), EV["closed"], 0)
    for k, m in enumerate([55, 54, 53, 52]): b.add("soft", I.brass(F(m), 0.3 if k < 3 else 0.8, 0.65, RR(), "soft", scoop=-30, fall=-0.6 if k == 3 else 0.0), 21.0 + k * 0.32, 0)
    b.cue(10.8, "B 1980 marimba groove; C minor walk down, booms on the farm and the factory gate, sad trombone on 'out of money'")
    # D printing: a machine beat that keeps getting faster and fuller
    for (a, z, kick_every, vel) in [(22.8, 24.6, 0.5, 0.7), (24.6, 30.1, 0.5, 0.8), (30.1, 34.6, 0.25, 0.85)]:
        t = a
        while t < z: b.add("kick", kick(vel), t, 0); t += kick_every
    groove(b, 22.8, 34.6, ["Dm", "Dm", "Bb", "A"], 0.4)
    for tm in (EV["printed"], EV["print1"], EV["evenMore"]): stab(b, tm, "Dm", 0.85, 0.3)
    stab(b, EV["higher"], "E", 0.8, 0.2); stab(b, EV["higher"] + 0.3, "A", 0.85, 0.5)
    roll(b, 32.0, EV["evenMore"], 0.25, 0.8)
    b.cue(22.8, "D printing: kick beat + marimba ostinato speeding up, stabs on each 'print', rising hit on 'higher prices'")
    # E chaos: frantic pizz, blips on the price changes, a falling glissando on 'vanish', climbing blips while prices double
    pizz_bounce(b, 34.6, ["Dm", "A", "Dm", "A", "Gm", "A", "Dm", "A", "Dm", "A", "Gm", "A", "Dm", "A", "Dm", "A"], 0.48, steps=4)
    for tc in EV["change"]: b.add("glock", I.glock(F(93), 0.6, RR(), 0.5), tc, 0.3)
    for k in range(10): b.add("glock", I.glock(F(98 - 2 * k), 0.4, RR(), 0.7), EV["vanish"] + k * 0.06, 0.3)
    for k in range(int((48.9 - EV["doubling0"]) / 0.33)): b.add("glock", I.glock(F(74 + k), 0.45 + 0.02 * k, RR(), 0.4), EV["doubling0"] + k * 0.33, 0.2)
    roll(b, 47.6, EV["note"], 0.3, 0.9)
    # F the note: pompous fanfare, counting ticks over the zeros, sad trombone on 'worthless'
    for k, (ch, d) in enumerate([("D", 0.25), ("D", 0.25), ("D", 0.5), ("G", 0.5), ("A", 1.2)]): stab(b, EV["note"] + [0, 0.25, 0.5, 1.0, 1.5][k], ch, 0.8, d)
    b.add("cymbal", I.cymbal(0.8, RR(), 2.2), EV["note"], 0)
    for k in range(14): b.add("glock", I.glock(F(86 + (k % 2) * 5), 0.35, RR(), 0.3), EV["zeros"] + 0.2 + k * 0.17, 0.2)
    for k, m in enumerate([60, 59, 58, 57]): b.add("soft", I.brass(F(m), 0.32 if k < 3 else 0.9, 0.7, RR(), "soft", scoop=-30, fall=-0.6 if k == 3 else 0.0), EV["worthless"] - 0.4 + k * 0.33, 0)
    b.cue(34.6, "E frantic pizz + price blips + doubling climb; F fanfare for the note, counting ticks, sad trombone on 'worthless'")
    # G trust: soft pad + music box, a sour chord on 'gone', a flutter for the paper plane
    b.add("pad", I.pad([F(50), F(57), F(62), F(66)], 3.6, 0.42, RR(), att=0.5, rel=0.8), 57.8)
    melody(b, "musicbox", [(0, 1, 74), (1, 1, 78), (2, 2, 81), (4, 1, 78), (5, 1, 76)], 0.5, 58.0, "musicbox")
    stab(b, EV["gone"], "Eb", 0.6, 0.6, kind="soft")
    for k in range(8): b.add("glock", I.glock(F(88 + 2 * k), 0.3, RR(), 0.5), EV["paper"] + k * 0.05, -0.3 + 0.08 * k)
    # H souvenir: the marimba groove again, then the opening pizzicato comes back on the beat grid
    # so the last note leads straight into the first one when the short loops
    groove(b, 63.9, 67.8, ["D", "G", "A", "D"], 0.42)
    melody(b, "glock", [(0, 1, 86), (1, 1, 90), (2, 2, 93)], 0.5, EV["moreThan"])
    pizz_bounce(b, DUR - 2.0, ["D", "A"], 0.45, steps=4)
    b.cue(57.8, "G soft pad + music box, sour chord on 'gone', glock flutter for the plane; H marimba reprise, D button")
    return b

def press_clatter(dur, r, rate):
    n = ns(dur); out = np.zeros(n); t = 0.0
    while t < dur:
        i = ns(t); L = ns(0.05)
        if i + L >= n: break
        out[i:i + L] += lp(r.standard_normal(L), 3000) * np.exp(-np.arange(L) / SR / 0.012) * 0.7
        t += 1 / rate
    return out + 0.15 * lp(colored(n, r, 1.0), 400)

def build_sfx():
    r = rng(1980)
    out = np.zeros((2, N)); rows = []
    def put(name, x, t, g=0.0, p=0.0, note=""):
        if np.ndim(x) == 1: x = pan(x, p)
        place(out, x, t, dbg(g)); rows.append((t, name, g, note))
    for i in range(1, len(SHOT_A)):
        a, b_ = SHOT_A[i - 1] / 30, SHOT_A[i] / 30; d = b_ - a + 0.25
        if PLACE[i - 1] == "bank": put("bank room tone", crowd_bed(d, r, voices=5), a, -14)
        else:
            put("town air", G.breeze(d, r, level=0.8), a, -6)
            for k in range(int(d / 2.5)): put("bird", G.bird_chirps(0.8, r, 0.8), a + 0.5 + k * 2.5, -16, r.uniform(-0.6, 0.6))
    # the market chart: a rising whistle as the line climbs, then it bursts through the top of the screen
    tt_ = tt(1.85); f_ = 400 + 2600 * (tt_ / 1.85) ** 3
    put("chart rising whistle", fades(np.sin(2 * np.pi * np.cumsum(f_) / SR) * 0.25 * np.clip(tt_ / 1.85, 0, 1), 0.02, 0.02), 2.6, -12, -0.4)
    put("chart explosion", mx(boom(1.0, 1.4), G.whoosh(0.8, r, peak=0.03, f_lo=800, f_hi=6000, tail=0.4, air=0.5)), EV["quadrillion"] + 0.12, -2, -0.3, "the chart explodes")
    put("glass crack", mx(hp(r.standard_normal(ns(0.25)), 2500) * np.exp(-tt(0.25) / 0.04), modal(0.8, [(2900, 0.5, 0.25), (4100, 0.3, 0.15)], r) * 0.5), EV["quadrillion"] + 0.14, -6, -0.3)
    put("note flick", paper_rustle(r, 0.3), EV["oneUSD"], -6); put("ding shimmer", sparkle_sfx(r), EV["one"], -10)
    put("flash shing", G.whoosh(0.5, r, peak=0.25, f_lo=1500, f_hi=7000, tail=0.15, air=0.4), EV["flash"] - 0.25, -6)
    put("scale clank", modal(1.0, [(820, 1.0, 0.25), (1460, 0.5, 0.15)], r) * 0.6, EV["worthMore"] + 0.25, -6)
    put("crops wilt", G.whoosh(0.9, r, peak=0.3, f_lo=200, f_hi=900, tail=0.4), EV["collapsed"] - 0.1, -6)
    put("gate slam", mx(boom(0.7, 0.8), G.rattle(0.6, r, heavy=True)), EV["closed"] + 0.35, -2)
    put("safe door creak", G.creak(0.7, r, rate0=90, rate1=60, scale=1.4), 20.6, -6); put("moth flutter", G.flag_flutter(1.2, r) * 0.5, 21.2, -12)
    for (t0, d, rate) in [(23.0, 1.0, 10), (30.2, 1.0, 18), (31.3, 2.8, 26)]: put("press clatter", press_clatter(d, r, rate), t0, -6, 0.4)
    put("button click", glove_slap(r), EV["print1"] - 0.05, -4)
    put("notes rustle", paper_rustle(r, 2.0), 30.4, -8); put("notes rustle", paper_rustle(r, 2.5), 31.5, -6)
    put("cash register", cash_register(r), EV["higher"], -8)
    for tc in EV["change"]: put("price card flip", paper_rustle(r, 0.25), tc - 0.05, -6)
    for k in range(9): put("footstep", G.stroll_step(r), 37.75 + k * 0.36, -10, -0.5 + k * 0.12)
    put("savings fly away", mx(G.whoosh(1.4, r, peak=0.5, f_lo=600, f_hi=3500, tail=0.4), paper_rustle(r, 1.4)), EV["vanish"] - 0.1, -6)
    put("big note shimmer", sparkle_sfx(r, 8), EV["note"] + 0.1, -10)
    put("note into the bin", body_thud(r), EV["worthless"] + 0.05, -8)
    put("heart crack", mx(hp(r.standard_normal(ns(0.2)), 2000) * np.exp(-tt(0.2) / 0.03), modal(0.6, [(2300, 0.6, 0.2), (3400, 0.4, 0.1)], r) * 0.5), EV["gone"], -6)
    put("paper plane", G.whoosh(1.4, r, peak=0.4, f_lo=700, f_hi=3200, tail=0.5, air=0.3), EV["paper"] - 0.1, -6)
    put("kid giggle", cheer(0.6, r, 3, kids=True) * 0.5, EV["paper"] + 0.2, -10)
    put("laptop click", glove_slap(r) * 0.4, EV["souvenir"], -10); put("sparkle", sparkle_sfx(r), EV["moreThan"], -10)
    for tw in (7.4, 13.3, 24.9, 30.0, 32.7, 42.4, 51.8, 53.3, 62.6, 67.1):
        put("glide whoosh", G.whoosh(0.75, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), tw - 0.38, -16)
    return out, rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    words = json.load(open(os.path.join(VOICE, "words.json")))
    x, sr = read_wav(os.path.join(VOICE, "voice_titan.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS")
    b = build_score(); m = render_score(b); log("score", f"{lufs(m):.2f}")
    m = m * dbg(duck_db(speech_spans(words)))[None, :]; m *= dbg(vref - 10.0 - lufs(m))
    s, rows = build_sfx(); s *= dbg(vref - 13.0 - lufs(s)); log("sfx done")
    # no fade out: the short loops, so the end runs straight into the start
    mix0 = v + m + s; Gm = -15.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 15.0) < 0.03: break
        Gm += -15.0 - L
    y = fades(y, 0.0, 0.004); write_wav(os.path.join(OUT, "mix.wav"), y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Zimbabwe short: sound cues\n\n## Score\n" + "".join(f"- {t:6.2f} s  {w}\n" for t, w in sorted(b.cues)))
        f.write("\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB){'  ' + no if no else ''}\n" for t, n, g, no in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
