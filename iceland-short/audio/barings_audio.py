# Sound for "The bank sold for one pound" (Barings): Michael's voice + a "Sneaky Snitch" bed + SFX, mixed to -14 LUFS.
# Beds per set: the shouting trading pit (+ 1995 phones) on the floor, London traffic, a quiet panelled room, a deep
# shaft (low cave tone + drips), a Kobe dawn, a terminal hall with a PA chime. Hits: the SOLD stamp, the coin ting,
# the error buzz, typing the account number, a gong for the luckiest number, womps for the losses, LOSS crates
# thudding down the shaft, the earthquake, the crash, the counter ticking to 827 million, the bank sinking, a police
# whistle, the split-flap board clattering into the concept name, the floor dropping on "bet more".
# SFX are high-passed at 120 Hz and sit 14 LU under the voice with big hits a further 5 dB down (quiet, like Ricks Clips, not booming).
# Music: "Sneaky Snitch" Kevin MacLeod (incompetech.com), CC BY 4.0. Ducked ~3 dB under speech, bed at voice -10 LU.
# Voice: barings-short/voice/voice_raw.wav (Kokoro am_michael, 48 kHz), word times in words.json.
# usage: python3 barings_audio.py <out.wav>
import os, sys, json, time, subprocess
import numpy as np
import iceland_audio as A
from iceland_audio import body_thud, sparkle_sfx, mx, boom, cash_register, cheer, clap_burst
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, bp, st, read_wav, write_wav, colored, tt, modal
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur
import yahoo_audio as Y

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "barings-short", "voice")
CUES = os.path.join(HERE, "..", "..", "barings-short", "audio")
MUSIC = "/root/.claude/uploads/14c48f94-a140-56ed-b6ca-442231532eb8/474dd784-Kevin_MacLeod_Sneaky_Snitch_1.mp3"
TOTAL = 2298
DUR = TOTAL / 30
N = ns(DUR)
A.DUR, A.N = DUR, N
Y.DUR, Y.N = DUR, N
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

# shots (story.ts): (start, end, set)
SHOTS = [(0, 2.1, "floor"), (2.1, 5.5, "street"), (5.5, 9.9, "floor"), (9.9, 14.95, "floor"), (14.95, 21.0, "shaft"), (21.0, 25.75, "floor"),
         (25.75, 28.5, "room"), (28.5, 32.2, "shaft"), (32.2, 33.9, "room"), (33.9, 36.5, "kobe"), (36.5, 37.95, "floor"), (37.95, 41.55, "floor"),
         (41.55, 47.1, "shaft"), (47.1, 48.85, "street"), (48.85, 52.6, "air"), (52.6, 57.1, "air"), (57.1, 60.0, "shaft"), (60.0, 62.1, "shaft"),
         (62.1, 65.2, "shaft"), (65.2, 68.2, "room"), (68.2, 70.1, "street"), (70.1, 72.75, "floor"), (72.75, DUR, "shaft")]
EV = dict(money=1.42, sold=3.98, pound=4.5, mistake=9.12, k20=10.18, secret=13.74, n88888=15.42, five=17.12, luckiest=18.68, bets=21.26,
          loses=22.7, double1=24.12, double2=24.76, genius=28.04, loss=29.78, bonus=33.16, quake=34.6, hits=35.16, crashes=36.94,
          everything=38.52, doesnt=40.92, m827=44.14, more=47.22, runs=49.24, caught=50.56, escalation=55.32, called=55.08, admitting=58.84,
          betmore=60.96, nobody=63.46, louisiana=67.14, pound2=69.1, mistake2=72.26, luckiest2=74.26)

def gong(r, f=110, dur=3.0):
    return fades(modal(dur, [(f, 1.0, dur * 0.5), (f * 2.76, 0.55, dur * 0.3), (f * 5.4, 0.3, dur * 0.18), (f * 1.52, 0.4, dur * 0.4)], r) * 0.6, 0.004, 0.4)
def ting(r, f=2637):
    return modal(0.9, [(f, 1.0, 0.4), (f * 2.4, 0.4, 0.2), (f * 3.9, 0.2, 0.1)], r) * 0.3
def keys(dur, r, rate=9):
    n = ns(dur); y = np.zeros(n)
    for i in range(int(dur * rate)):
        t = tt(0.04); c = bp(r.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.006) * r.uniform(0.4, 0.8) + np.sin(2 * np.pi * 180 * t) * np.exp(-t / 0.01) * 0.2
        j = int((i / rate + r.uniform(-0.02, 0.02)) * SR); j = max(0, j); m = min(len(c), n - j)
        if m > 0: y[j:j + m] += c[:m]
    return y
def phone(r):
    """a 1995 desk phone trill: two short warbling bursts"""
    out = np.zeros(ns(1.2))
    for k in range(2):
        t = tt(0.4); w = np.sign(np.sin(2 * np.pi * 20 * t)); f = np.where(w > 0, 1300, 1050)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.12; x = lp(x, 3500); j = ns(k * 0.55); out[j:j + len(x)] += x
    return fades(out, 0.005, 0.05)
def buzz(r, dur=0.45):
    t = tt(dur); return fades(np.sign(np.sin(2 * np.pi * 140 * t)) * 0.22 * (0.7 + 0.3 * np.sign(np.sin(2 * np.pi * 9 * t))), 0.005, 0.05)
def whistle(r, dur=0.9):
    t = tt(dur); f = 2900 + 260 * np.sign(np.sin(2 * np.pi * 28 * t)); return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 + hp(r.standard_normal(len(t)), 4000) * 0.02, 0.01, 0.15)
def flaps(dur, r, rate=42):
    n = ns(dur); y = np.zeros(n)
    for i in range(int(dur * rate)):
        c = G.clink(r, r.uniform(1800, 3800), 0.03, 0.4) * r.uniform(0.15, 0.45); j = int(r.uniform(0, max(1, n - len(c))))
        y[j:j + len(c)] += c
    return lp(y, 7000)
def ticks(dur, r, rate=14):
    n = ns(dur); y = np.zeros(n)
    for i in range(int(dur * rate)):
        t = tt(0.03); c = np.sin(2 * np.pi * 2200 * t) * np.exp(-t / 0.004) * 0.3; j = int(i / rate * SR); m = min(len(c), n - j)
        if m > 0: y[j:j + m] += c[:m]
    return y
def chime(r):
    """airport PA: ding-dong"""
    out = np.zeros(ns(1.6))
    for k, f in enumerate((784, 622)):
        x = modal(1.1, [(f, 1.0, 0.5), (f * 2, 0.25, 0.3)], r) * 0.25; j = ns(k * 0.45); out[j:j + len(x)] += x[: len(out) - j]
    return out
def pit(dur, r):
    """the trading pit: dozens of shouting voices, louder and brighter than a street murmur"""
    n = ns(dur); out = np.zeros(n)
    for _ in range(18):
        b = G.babble(dur, r, r.uniform(140, 270), r.uniform(0.95, 1.2), rate=5.5, active=0.9);b = b if np.ndim(b) == 1 else b.mean(0); out[: len(b)] += b[:n] * r.uniform(0.4, 1.0)
    return fades(bp(out, 250, 3500), 0.15, 0.3)
def cave(dur, r):
    y = lp(colored(ns(dur), r, 1.0), 120) * 0.6
    for _ in range(int(dur * 1.2)):
        d = modal(0.4, [(r.uniform(900, 1500), 1.0, 0.12)], r) * 0.08; i = ns(r.random() * (dur - 0.5)); y[i:i + len(d)] += d[: len(y) - i]
    return fades(y, 0.2, 0.3)
def hall(dur, r):
    return fades(lp(colored(ns(dur), r, 1.0), 400) * 0.15 + hp(lp(r.standard_normal(ns(dur)), 1500), 300) * 0.02, 0.2, 0.3)

def build_sfx():
    r = rng(5150); rows = []
    PAD = ns(4.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0):
        if any(k in name for k in ("boom", "rumble", "debris", "stamp", "hit")): g -= 5.0  # big hits sit back, Ricks-style
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g))
    # beds per shot
    for a, b, s in SHOTS:
        d = b - a
        if s == "floor":
            put("trading pit", st(pit(d, r)), a, -22)
            for k in range(int(d / 1.6)): put("desk phone", phone(r), a + 0.3 + k * 1.6 + r.uniform(0, 0.6), -27, r.uniform(-0.7, 0.7))
        elif s == "street": put("city traffic", st(Y.traffic(d, r)), a, -21); put("street murmur", st(Y.murmur(d, r)), a, -28)
        elif s == "room": put("room tone", Y.room_tone(d, r), a, -17)
        elif s == "shaft": put("shaft tone", st(cave(d, r)), a, -19)
        elif s == "kobe": put("dawn street", st(Y.traffic(d, r)), a, -26)
        elif s == "air": put("terminal hall", st(hall(d, r)), a, -18); put("terminal murmur", st(Y.murmur(d, r, 8)), a, -27)
    # cuts
    for i, (a, b, s) in enumerate(SHOTS[1:]):
        put("cut whoosh", G.whoosh(0.5, r, peak=0.25, f_lo=350 + 40 * (i % 4), f_hi=2200, tail=0.2), a - 0.2, -19, 0.25 * ((i % 3) - 1))
    # hook: hit, the notes flying, the SOLD banner, the coin, the flash
    put("opening hit", boom(0.8, 1.6), 0.0, -11)
    for k in range(6): put("money flutter", G.whoosh(0.25, r, peak=0.2, f_lo=1500, f_hi=6000, tail=0.1), 0.15 + 0.3 * k, -23, 0.5 * (k % 2 * 2 - 1))
    put("SOLD stamp", Y.stamp(r), EV["sold"], -10); put("banner whoosh", G.whoosh(0.4, r, peak=0.2, f_lo=300, f_hi=1800, tail=0.15), EV["sold"] - 0.15, -18)
    put("coin ting", ting(r), EV["pound"], -14); put("flash whoosh", G.whoosh(0.6, r, peak=0.3, f_lo=500, f_hi=3000, tail=0.2), EV["pound"] - 0.1, -16)
    # the mistake, twenty thousand, typing the account
    put("error buzz", buzz(r), EV["mistake"], -15); put("pop", Y.pop(r, 700), EV["k20"], -15)
    put("typing", keys(1.2, r), EV["secret"] - 0.2, -19, -0.2); put("typing 88888", keys(0.9, r, 6), EV["n88888"], -17, -0.2)
    put("drop whoosh", G.whoosh(1.2, r, peak=0.5, f_lo=200, f_hi=1500, tail=0.3), EV["five"] - 0.1, -17)
    put("lucky gong", gong(r), EV["luckiest"], -12); put("sparkle", sparkle_sfx(r, 6), EV["luckiest"] + 0.3, -18, 0.2)
    # bets and losses
    put("bet pop", Y.pop(r, 900), EV["bets"], -16); put("womp", Y.womp(r), EV["loses"], -14)
    put("double pop", Y.pop(r, 1000), EV["double1"], -15); put("double pop", Y.pop(r, 1250), EV["double2"], -14)
    # London: the bosses applaud, a bonus
    put("applause", clap_burst(r, 60), EV["genius"] - 0.1, -18); put("genius ding", Y.ding(r, 1568), EV["genius"], -17)
    for k in range(10): put("crate thud", lp(body_thud(r), 1200), 29.4 + k * 0.31, -19, r.uniform(-0.3, 0.3))
    put("cha-ching", cash_register(r), EV["bonus"], -13); put("applause", clap_burst(r, 60), EV["bonus"] + 0.1, -19)
    # Kobe: the earthquake
    put("quake rumble", st(Y.rumble(2.4, r)), EV["quake"] - 0.2, -8); put("quake boom", boom(0.9, 1.8), EV["hits"], -11); put("debris", st(Y.debris(1.4, r)), EV["hits"] + 0.1, -16)
    # the crash, all in, it doesn't
    put("crash boom", boom(0.7, 1.4), EV["crashes"], -12); put("womp", Y.womp(r), EV["crashes"] + 0.15, -15)
    put("all-in whoosh", G.whoosh(0.6, r, peak=0.35, f_lo=300, f_hi=2600, tail=0.2), EV["everything"] - 0.1, -17)
    put("stamp: it doesn't", Y.stamp(r), EV["doesnt"], -12); put("slide whistle", Y.slide_whistle(1.1, 1500, 420), EV["doesnt"] + 0.2, -18)
    # the hole: falling, the counter, the bank sinks
    put("fall whoosh", G.whoosh(2.0, r, peak=0.6, f_lo=150, f_hi=1200, tail=0.4), 41.6, -17)
    put("counter ticks", ticks(1.9, r), EV["m827"], -19); put("counter stamp", Y.stamp(r), EV["m827"] + 1.95, -13)
    put("sink rumble", st(Y.rumble(1.8, r)), EV["more"] - 0.1, -9); put("sink boom", boom(0.8, 1.5), EV["more"] + 0.05, -11); put("debris", st(Y.debris(1.2, r)), EV["more"] + 0.2, -16)
    # Frankfurt: PA chime, running, police whistle, the board
    put("PA chime", chime(r), 49.0, -20); put("running", Y.steps(1.6, r, rate=5.0), 48.9, -16, -0.2)
    put("police whistle", whistle(r), EV["caught"] - 0.05, -15, 0.3); put("caught stamp", Y.stamp(r), EV["caught"], -14)
    put("split-flap board", st(flaps(1.8, r)), EV["called"] - 0.2, -14)
    # the shaft: quitting, bet more (the floor drops), nobody has to know
    put("hmm", Y.pop(r, 500), EV["admitting"], -18)
    put("floor drop rumble", st(Y.rumble(1.2, r)), EV["betmore"] - 0.05, -10); put("floor drop boom", boom(0.7, 1.2), EV["betmore"], -12); put("debris", st(Y.debris(0.9, r)), EV["betmore"] + 0.1, -17)
    put("wink sparkle", sparkle_sfx(r, 4), EV["nobody"], -19, 0.3)
    # 1803 and the ending
    put("sparkle", sparkle_sfx(r, 5), EV["louisiana"], -18); put("coin ting", ting(r, 2349), EV["pound2"] - 0.4, -16); put("coin ting", ting(r, 2637), EV["pound2"] + 0.25, -14)
    put("pop", Y.pop(r, 800), EV["mistake2"], -17)
    put("lucky gong", gong(r, 98, 3.4), EV["luckiest2"], -12); put("sparkle", sparkle_sfx(r, 6), EV["luckiest2"] + 0.4, -18, -0.2)
    return big[:, PAD:PAD + N], rows

def build_music(vref):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", MUSIC, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    m0 = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.astype(np.float64)
    m = np.zeros((2, N)); n = min(N, m0.shape[1]); m[:, :n] = m0[:, :n]
    words = json.load(open(os.path.join(VOICE, "words.json")))
    m *= dbg(Y.duck_env(words))[None, :]
    m[:, :ns(0.15)] *= np.linspace(0, 1, ns(0.15))[None, :]
    fo = ns(2.2); m[:, N - fo:] *= np.linspace(1, 0, fo)[None, :] ** 1.5
    return m * dbg(vref - 10.0 - lufs(m))

def main():
    t0 = time.time(); out = sys.argv[1]; os.makedirs(CUES, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice_raw.wav"))
    v1 = x[0] if x.shape[0] == 1 else x.mean(0)
    assert sr == SR, sr
    vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS")
    s, rows = build_sfx(); s = hp(s, 120, order=4)  # no sub boom
    s *= dbg(vref - 14.0 - lufs(s)); log(f"sfx {lufs(s):.2f} LUFS")
    m = build_music(vref); log(f"music {lufs(m):.2f} LUFS")
    mix0 = v + s + m; Gm = -14.0 - lufs(mix0)
    for _ in range(6):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    y = fades(y, 0.0, 0.004); write_wav(out, y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(CUES, "cues.md"), "w") as f:
        f.write('# Barings short: sound cues\n\nVoice (Kokoro am_michael) + "Sneaky Snitch" Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 (bed at voice -10 LU, ducked 3 dB under speech) + quiet SFX (high-passed 120 Hz, voice -14 LU, big hits -5 dB), mixed to -14 LUFS.\n\n## SFX\n'
                + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(out) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
