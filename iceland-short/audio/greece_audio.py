# Sound for "Greece 2004": original score + synthesized SFX + mix, built on the Iceland short's audio toolkit
# (iceland_audio.py instruments, SFX generators, ducking, limiter). Voice: greece-short/voice/voice.wav.
import os, json, time
import numpy as np
import iceland_audio as A
from iceland_audio import (Band, stab, oompah, pizz_bounce, melody, snare_pat, roll, kick, boom, render_score, ref_whistle, ball_kick,
                           net_swish, glove_slap, body_thud, sparkle_sfx, paper_rustle, cash_register, crowd_bed, cheer, mx, speech_spans,
                           duck_db, F, RR)
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, bp, st, read_wav, write_wav, colored, tt
import instruments as I
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "greece-short", "voice")
OUT = os.path.join(HERE, "..", "..", "greece-short", "audio")
TOTAL = 2280
DUR = TOTAL / 30
N = ns(DUR)
A.DUR, A.N = DUR, N   # the toolkit's Band / render use module-level length
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

EV = dict(champions=5.62, flash=222 / 30, neverWon=12.75, odds=16.38, plan=21.15, defend=22.72, panic=23.85, setPiece=24.8, net1=25.65,
          ronaldo=29.1, twoOne=31.5, scored=34.4, stars=38.4, oneNil=40.5, header=47.55, net2=47.85, extra=47.9, again=50.9, ownFans=52.9,
          corner=56.9, rises=57.6, goal=58.1, budge=61.75, whistle=63.55, champs2=66.65, eachOther=70.6, upset=73.9)
SHOT_A = [0, 222, 262, 425, 548, 675, 742, 788, 988, 1062, 1190, 1248, 1382, 1478, 1550, 1618, 1668, 1778, 1892, 1942, 2048, 2142, TOTAL]

# Greek colour: a "bouzouki" = fast tremolo-picked plucks, D phrygian dominant (D Eb F# G A Bb C)
PD = [62, 63, 66, 67, 69, 70, 72, 74]
def bouzouki(b, t0, notes, vel=0.5, rate=16.0, p=0.25):
    for (beat, d, m) in notes:
        n = max(1, int(d * 0.5 * rate))
        for k in range(n):
            b.add("pluck", I.pluck(F(m + 12), vel * (0.8 + 0.2 * (k % 2)), RR(), 0.18, 0.75), t0 + beat * 0.5 + k / rate, p)

def build_score():
    b = Band()
    # A hook: timpani roll + brass swell into the trophy, crash into the flash
    for k in range(14): b.add("timpani", I.timpani(F(38), 0.25 + 0.04 * k, RR(), 0.5), 3.9 + k * 0.12, -0.2)
    stab(b, 0.05, "Dm", 0.5, 1.6, kind="soft"); stab(b, 1.9, "Bb", 0.55, 1.6, kind="soft"); stab(b, 3.8, "A", 0.6, 1.7, kind="soft")
    b.add("cymbal", I.cymbal(0.9, RR(), 2.6), EV["champions"], 0); stab(b, EV["champions"], "D", 1.0, 1.2)
    melody(b, "horn", [(0, 1, 69), (1, 1, 74), (2, 2, 78), (4, 2, 81)], 0.6, EV["champions"] + 0.05, "horn")
    b.add("cymbal", I.cymbal(0.6, RR(), 1.8), EV["flash"] - 0.04, 0)
    b.cue(0, "A hook: timpani roll + brass swell, crash and D tutti on 'champions of Europe'")
    # B 'This is Greece': bouzouki motif
    bouzouki(b, 7.45, [(0, 1, 62), (1, 1, 63), (2, 1, 66), (3, 1, 67), (4, 2, 69)], 0.55)
    # C never won: sad soft brass over a Dm pad
    b.add("pad", I.pad([F(50), F(57), F(62), F(65)], 5.0, 0.4, RR(), att=0.5, rel=0.8), 8.8)
    for k, m in enumerate([69, 67, 65, 64, 62]): b.add("soft", I.brass(F(m), 0.8 if k < 4 else 1.6, 0.55, RR(), "soft", scoop=-20), 9.0 + k * 0.85, 0)
    b.cue(7.45, "B/C bouzouki motif; sad soft brass under 'never won a match'")
    # D bookmaker: comic pizz, ding on '150'
    pizz_bounce(b, 14.2, ["Dm", "A", "Dm", "A", "Dm", "Gm", "A", "Dm"], 0.5, steps=4)
    melody(b, "glock", [(0, 0.5, 86), (0.5, 1, 93)], 0.75, EV["odds"])
    stab(b, EV["odds"] + 0.4, "A", 0.5, 0.2, bass=False)
    # E the plan: determined march, hits on the three rules, cymbal on the header goal
    t0 = 18.3
    oompah(b, t0, ["Dm", "Dm", "Gm", "A"], 0.5)
    snare_pat(b, t0, 4, [3, 0, 1, 1, 2, 0, 1, 0, 3, 0, 1, 1, 2, 0, 1, 0], 0.42)
    stab(b, EV["defend"], "Dm", 0.8, 0.3)
    for k, m in enumerate([62, 65, 69, 72]): b.add("vibes", I.vibes(F(m), 0.5, RR(), 1.2), EV["panic"] + 0.03 * k, -0.3 + 0.2 * k)
    roll(b, 24.6, EV["net1"], 0.3, 0.8); b.add("cymbal", I.cymbal(0.8, RR(), 2.0), EV["net1"], 0); stab(b, EV["net1"], "D", 0.9, 0.4)
    b.cue(18.3, "E the plan: march, stab on 'defend', cool vibes on 'never panic', roll into the set-piece goal")
    # F Portugal: driving ostinato, glock sparkle on the star, 2-1 hit
    for k in range(int((33.0 - 26.4) / 0.25)):
        t = 26.4 + k * 0.25; root = [38, 38, 41, 43][(k // 8) % 4]
        b.add("tuba", I.brass(F(root), 0.15, 0.45 if k % 2 else 0.6, RR(), "tuba", scoop=-30), t, -0.1)
    snare_pat(b, 26.4, 3, [2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1], 0.3)
    for k in range(8): b.add("glock", I.glock(F(86 + 2 * k), 0.35, RR(), 0.8), EV["ronaldo"] + k * 0.035, 0.3)
    b.add("cymbal", I.cymbal(0.8, RR(), 2.0), EV["twoOne"], 0); stab(b, EV["twoOne"], "D", 0.9, 0.3); stab(b, EV["twoOne"] + 0.25, "A", 0.9, 0.6)
    # G scraped through: nervous pizz, relief stab
    pizz_bounce(b, 33.0, ["Dm", "A"], 0.45, steps=4); stab(b, EV["scored"], "D", 0.8, 0.6, kind="horn")
    # H France: pompous fanfare in C, hit on 1-0
    for k, (ch, d) in enumerate([("Cmaj", 0.25), ("Cmaj", 0.25), ("Cmaj", 0.5), ("F", 0.5), ("G", 1.0)]): stab(b, 35.4 + [0, 0.25, 0.5, 1.0, 1.5][k], ch, 0.7, d)
    for k in range(10): b.add("glock", I.glock(F(84 + 2 * k), 0.35, RR(), 0.8), EV["stars"] + k * 0.035, 0.3)
    b.add("cymbal", I.cymbal(0.8, RR(), 2.0), EV["oneNil"], 0); stab(b, EV["oneNil"], "D", 0.95, 0.5)
    b.cue(26.4, "F/G/H Portugal ostinato + 2-1 hit, nervous pizz + relief, French fanfare + 1-0 hit")
    # I Czech: tense drive, roll into the extra-time header
    for k in range(int((47.5 - 41.6) / 0.25)):
        t = 41.6 + k * 0.25; root = [38, 36, 34, 33][(k // 8) % 4]
        b.add("tuba", I.brass(F(root), 0.15, 0.5 if k % 2 else 0.65, RR(), "tuba", scoop=-30), t, -0.1)
    snare_pat(b, 41.6, 3, [2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1], 0.34)
    roll(b, 46.5, EV["net2"], 0.3, 0.95); b.add("cymbal", I.cymbal(0.9, RR(), 2.2), EV["net2"], 0); stab(b, EV["net2"], "D", 1.0, 0.8)
    # J final intro: dark brass
    for k, ch in enumerate(["Dm", "Bb", "Gm", "A"]): stab(b, 49.3 + k * 1.15, ch, 0.65, 1.0, kind="soft")
    bouzouki(b, 52.3, [(0, 1, 69), (1, 1, 70), (2, 1, 69), (3, 1, 66), (4, 2, 67)], 0.45)
    # K 57 minutes: heartbeat, roll into the goal
    for k in range(7): b.add("timpani", I.timpani(F(38), 0.4 + 0.06 * k, RR(), 0.7), 54.0 + k * 0.5, 0)
    roll(b, 57.0, EV["goal"], 0.25, 1.0)
    b.add("cymbal", I.cymbal(1.0, RR(), 2.6), EV["goal"], 0); b.add("boom", boom(0.9, 1.6), EV["goal"], 0); stab(b, EV["goal"], "D", 1.0, 1.0)
    b.cue(41.6, "I Czech drive + extra-time header; J dark brass + bouzouki; K heartbeat, roll into the final goal")
    # L the wall: tense ostinato, 'didn't budge' button
    for k in range(int((63.2 - 59.4) / 0.25)):
        t = 59.4 + k * 0.25; b.add("tuba", I.brass(F([38, 41][(k // 8) % 2]), 0.15, 0.55, RR(), "tuba", scoop=-30), t, -0.1)
    snare_pat(b, 59.4, 2, [2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1], 0.36)
    stab(b, EV["budge"] + 0.05, "Dm", 0.8, 0.2); melody(b, "glock", [(0, 0.5, 74), (0.5, 1, 69)], 0.5, EV["budge"] + 0.1)
    # M champions: anthem
    t0 = 63.8
    b.add("cymbal", I.cymbal(0.7, RR(), 2.0), t0, 0)
    oompah(b, t0, ["D", "G", "A", "D", "G", "A"], 0.55)
    melody(b, "horn", [(0, 1, 69), (1, 1, 74), (2, 1, 76), (3, 1, 78), (4, 2, 81), (6, 1, 78), (7, 1, 76), (8, 3, 74), (11, 1, 76)], 0.62, t0, "horn", -0.1)
    b.add("cymbal", I.cymbal(0.9, RR(), 2.4), EV["champs2"], 0.2); stab(b, EV["champs2"], "D", 0.9, 0.6)
    for i, ch in enumerate(["G", "D", "Bm", "A"]):
        tones, root = A.CH[ch]; b.add("pad", I.pad([F(m) for m in tones] + [F(root + 12)], 1.05, 0.42, RR(), att=0.25, rel=0.5), 68.2 + i * 1.0)
    melody(b, "glock", [(0, 2, 86), (2, 2, 90), (4, 2, 93), (6, 2, 90)], 0.45, 68.3)
    bouzouki(b, 72.0, [(0, 1, 69), (1, 1, 74), (2, 1, 78), (3, 1, 81)], 0.5)
    stab(b, EV["upset"], "D", 1.0, 0.9); b.add("cymbal", I.cymbal(1.0, RR(), 2.6), EV["upset"], 0); b.add("timpani", I.timpani(F(38), 1.0, RR(), 2.0), EV["upset"], 0)
    stab(b, 75.0, "D", 0.8, 0.8, kind="horn")
    b.cue(63.8, "M anthem: oompah + horn tune, crash on 'champions', soft pad under 'each other', bouzouki + D finale on 'upset'")
    return b

def firework(r):
    out = np.zeros(ns(1.6))
    t = tt(0.25); out[:len(t)] += lp(r.standard_normal(len(t)), 600) * np.exp(-t / 0.05) * 0.8      # the bang
    for k in range(40):                                                                         # crackle
        i = ns(0.15 + r.uniform(0, 1.2)); L = ns(0.01)
        out[i:i + L] += hp(r.standard_normal(L), 2500) * r.uniform(0.2, 0.6)
    return out

def build_sfx():
    r = rng(2004)
    out = np.zeros((2, N)); rows = []
    def put(name, x, t, g=0.0, p=0.0, note=""):
        if np.ndim(x) == 1: x = pan(x, p)
        place(out, x, t, dbg(g)); rows.append((t, name, g, note))
    for i in range(1, len(SHOT_A)):
        a, b_ = SHOT_A[i - 1] / 30, SHOT_A[i] / 30; d = b_ - a + 0.25
        if i == 4: put("bookmaker room", crowd_bed(d, r, voices=8), a, -9)
        else:
            env = np.clip(np.minimum(np.arange(ns(d)) / ns(0.15), (ns(d) - np.arange(ns(d))) / ns(0.15)), 0, 1)[None, :]
            put("crowd bed", crowd_bed(d, r, voices=18) * env, a, 2 if i < 14 else 4, note=f"shot {i}")
    put("roar + trophy", cheer(3.0, r, 44), EV["champions"] - 0.05, -2); put("trophy shimmer", sparkle_sfx(r), EV["champions"], -10)
    put("confetti pop", mx(G.whoosh(0.3, r, peak=0.01, f_lo=2000, f_hi=6000, tail=0.1), ball_kick(r) * 0.4), EV["champions"] - 0.1, -6)
    put("flash shing", G.whoosh(0.5, r, peak=0.25, f_lo=1500, f_hi=7000, tail=0.15, air=0.4), EV["flash"] - 0.25, -6)
    put("cash register", cash_register(r), EV["odds"] - 0.02, -6); put("odds shimmer", sparkle_sfx(r), EV["odds"] + 0.05, -12)
    put("marker on the board", paper_rustle(r, 0.7), EV["plan"], -10)
    for tk, th, tn, tag in [(24.75, 25.3, EV["net1"], "set piece"), (46.95, EV["header"], EV["net2"], "extra-time header"), (EV["corner"], 57.75, EV["goal"], "the final goal")]:
        put("corner kick", ball_kick(r), tk, -4, 0.4); put("ball whoosh", G.whoosh(0.5, r, peak=0.3, f_lo=600, f_hi=2800, tail=0.12), tk + 0.05, -10)
        put("header", glove_slap(r), th, -2); put("net swish", net_swish(r), tn, -2); put("keeper dive", body_thud(r), tn + 0.3, -8)
        put("roar", cheer(3.2, r, 50), tn + 0.05, -1 if tag == "the final goal" else -3, note=tag)
    put("star shimmer", sparkle_sfx(r, 8), EV["ronaldo"], -10)
    for tg in (EV["twoOne"], EV["oneNil"]):
        put("board blip", I.glock(F(88), 0.6, r, 0.5) + I.glock(F(93), 0.5, r, 0.5) * 0.7, tg - 0.05, -8); put("Greek cheer", cheer(2.0, r, 30), tg, -5)
    put("relief cheer", cheer(1.8, r, 24), EV["scored"], -6)
    put("French stars shimmer", sparkle_sfx(r, 8), EV["stars"], -10)
    put("Czech attack footsteps", crowd_bed(3.0, r, voices=6), 41.8, -14)
    put("board blip", I.glock(F(88), 0.6, r, 0.5) + I.glock(F(95), 0.5, r, 0.5) * 0.7, EV["extra"], -8)
    put("Portuguese fans", cheer(3.0, r, 50), 51.7, -3)
    put("shot", ball_kick(r), 60.9, -4); put("ball off the wall", body_thud(r), EV["budge"], -2); put("crowd groan", crowd_bed(1.4, r, voices=20), EV["budge"] + 0.1, -6)
    put("final whistle", ref_whistle(r, 1.1, trill=False), EV["whistle"] - 0.05, -4, 0.2, "final whistle")
    put("champions roar", cheer(4.0, r, 60), EV["whistle"] + 0.4, -1); put("confetti pops", G.whoosh(0.3, r, peak=0.01, f_lo=2000, f_hi=6000, tail=0.1), EV["champs2"] - 0.1, -6)
    put("trophy shimmer", sparkle_sfx(r), 68.3, -12)
    for k in range(10): put("firework", firework(r), 71.6 + k * 0.32, -8, r.uniform(-0.7, 0.7))
    put("final roar", cheer(3.6, r, 60), EV["upset"] - 0.2, -3)
    for tw in (5.2, 20.9, 29.0, 37.9, 50.6, 57.3, 61.4, 66.3, 70.2, 72.9):
        put("glide whoosh", G.whoosh(0.75, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), tw - 0.38, -16)
    return out, rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    words = json.load(open(os.path.join(VOICE, "words.json")))
    x, sr = read_wav(os.path.join(VOICE, "voice.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS")
    b = build_score(); m = render_score(b); log("score", f"{lufs(m):.2f}")
    m = m * dbg(duck_db(speech_spans(words)))[None, :]; m *= dbg(vref - 10.0 - lufs(m))
    s, rows = build_sfx(); s *= dbg(vref - 13.0 - lufs(s)); log("sfx done")
    end = ns(DUR - 0.25)
    for y_ in (m, s): y_[:, end:] *= np.linspace(1, 0, N - end)[None, :]
    mix0 = v + m + s; Gm = -15.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 15.0) < 0.03: break
        Gm += -15.0 - L
    y = fades(y, 0.0, 0.03); write_wav(os.path.join(OUT, "mix.wav"), y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Greece 2004: sound cues\n\n## Score\n" + "".join(f"- {t:6.2f} s  {w}\n" for t, w in sorted(b.cues)))
        f.write("\n## SFX\n" + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB){'  ' + no if no else ''}\n" for t, n, g, no in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(os.path.join(OUT, "mix.wav")) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
