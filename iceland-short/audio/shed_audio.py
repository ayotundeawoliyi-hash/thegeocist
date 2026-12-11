# Sound for "The shed that became London's best restaurant": Michael's voice + "Fluffing a Duck" (Kevin MacLeod,
# incompetech.com, CC BY 4.0) + quiet SFX, mixed to -14 LUFS.
# Beds per set: the garden by day (sparrows, a blackbird, a light breeze), golden hour (fewer birds), dusk and night
# (crickets), inside the shed (room tone, birds through the wall), the high street (traffic, people). Gags: typing the
# listing + a LISTED ding, the empty fridge womp, foam hiss + camera shutters, chalk on the menu, review pings, the
# crank ratchet and split-flap board, the paint roller, the sign swinging down, the phone buzzing on the table, the #1
# chime, the neon hum, footsteps, crickets at the empty restaurant, the waiting list unrolling, the shed door creak,
# the fairy lights clicking on, chairs, the microwave hum and beeps, a womp for the terrible food.
# SFX are high-passed at 120 Hz and sit 14 LU under the voice (quiet, like Ricks Clips); the music bed sits at voice
# -10 LU, ducked ~3 dB under speech.
# Voice: shed-short/voice/voice_raw.wav (Kokoro am_michael, 48 kHz); timings from src/videos/shed/timing.ts.
# usage: python3 shed_audio.py <out.wav>
import os, re, sys, json, time, subprocess
import numpy as np
import iceland_audio as A
from iceland_audio import sparkle_sfx, shutter, chair_scrape, paper_rustle, boom
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, bp, st, read_wav, write_wav, colored, tt, modal
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur
import yahoo_audio as Y

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "shed-short", "voice")
CUES = os.path.join(HERE, "..", "..", "shed-short", "audio")
CAPS = os.path.join(HERE, "..", "src", "videos", "shed", "timing.ts")
MUSIC = "/root/.claude/uploads/14c48f94-a140-56ed-b6ca-442231532eb8/953a4c17-Fluffing_a_Duck.mp3"
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

# timings straight from the generated captions.ts (LINES, EV, END)
_src = open(CAPS).read()
LINES = json.loads(re.search(r"export const LINES[^=]*=\s*(\[.*?\]);", _src).group(1))
EV = json.loads(re.sub(r"(\w+):", r'"\1":', re.search(r"export const EV = (\{.*?\});", _src).group(1)))
END = float(re.search(r"export const END = ([\d.]+);", _src).group(1))
FPS = 30
TOTAL = round(END * FPS)
TAIL = 51  # Shed.tsx SHED_TAIL_FRAMES: the last shot held for the music's final hit and the fade to black
DUR = (TOTAL + TAIL) / FPS
FADE = (DUR - 0.95, DUR)  # everything fades out with the picture
N = ns(DUR)
A.DUR, A.N = DUR, N
Y.DUR, Y.N = DUR, N

# shots (story.ts): a join just after line n starts
def Aj(n, d=0.1): return round((LINES[n - 1]["s"] + d) * FPS) / FPS
B = [0, Aj(2), Aj(3), Aj(4), Aj(5), Aj(6), Aj(7, 0), Aj(8), Aj(9), Aj(10), Aj(11, 0), Aj(12, 0), Aj(13), Aj(14), Aj(16), Aj(17), Aj(19), Aj(21), Aj(22, 0), DUR]
SET = ["night", "day", "in", "in", "in", "day", "day", "day", "day", "day", "street", "day", "golden", "street", "dusk", "street", "night", "night", "night"]
SHOTS = [(B[i], B[i + 1], SET[i]) for i in range(19)]
HARD = {7, 12, 19}  # hard cuts (no dissolve, no whoosh)

def keys(dur, r, rate=9):
    n = ns(dur); y = np.zeros(n)
    for i in range(int(dur * rate)):
        t = tt(0.04); c = bp(r.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.006) * r.uniform(0.4, 0.8) + np.sin(2 * np.pi * 180 * t) * np.exp(-t / 0.01) * 0.2
        j = max(0, int((i / rate + r.uniform(-0.02, 0.02)) * SR)); m = min(len(c), n - j)
        if m > 0: y[j:j + m] += c[:m]
    return y
def flaps(dur, r, rate=42):
    n = ns(dur); y = np.zeros(n)
    for i in range(int(dur * rate)):
        c = G.clink(r, r.uniform(1800, 3800), 0.03, 0.4) * r.uniform(0.15, 0.45); j = int(r.uniform(0, max(1, n - len(c))))
        y[j:j + len(c)] += c[: n - j]
    return lp(y, 7000)
def ratchet(dur, r, rate=11):
    n = ns(dur); y = np.zeros(n)
    for i in range(int(dur * rate)):
        t = tt(0.04); c = (np.sin(2 * np.pi * 1700 * t) * 0.5 + bp(r.standard_normal(len(t)), 1500, 5000) * 0.6) * np.exp(-t / 0.005) * 0.4
        j = int(i / rate * SR); m = min(len(c), n - j)
        if m > 0: y[j:j + m] += c[:m]
    return y
def breeze(dur, r):
    y = lp(colored(ns(dur), r, 1.0), 700) * 0.25
    t = np.arange(len(y)) / SR; y *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t + r.uniform(0, 6)) ** 2
    return fades(y, 0.4, 0.4)
def chalk(r, dur=0.4):
    t = tt(dur); y = bp(r.standard_normal(len(t)), 2500, 7500) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 9 * t)))
    y += np.sin(2 * np.pi * (3100 + 300 * np.sin(2 * np.pi * 7 * t)) * t) * 0.06 * (t < dur * 0.4)
    return fades(y * 0.35, 0.01, 0.06)
def hiss(r, dur=0.9):
    t = tt(dur); return fades(bp(r.standard_normal(len(t)), 2500, 9000) * 0.35 * (1 - 0.4 * t / dur), 0.02, 0.15)
def roller(r, dur=0.7):
    t = tt(dur); return fades(lp(bp(r.standard_normal(len(t)), 200, 2500), 1800) * 0.4 * np.sin(np.pi * t / dur) ** 0.7, 0.02, 0.1)
def vibrate(dur, r):
    """a phone buzzing face-down on a little metal table: on 0.42 s, off 0.25 s"""
    t = tt(dur); on = ((t % 0.67) < 0.42).astype(float); on = lp(on, 40)
    y = (np.sign(np.sin(2 * np.pi * 170 * t)) * 0.18 + bp(r.standard_normal(len(t)), 900, 4000) * 0.05 * np.abs(np.sin(2 * np.pi * 85 * t))) * on
    return fades(lp(y, 3500), 0.005, 0.05)
def neon(dur, r):
    t = tt(dur); y = (np.sin(2 * np.pi * 100 * t) * 0.5 + np.sin(2 * np.pi * 200 * t) * 0.25 + np.sin(2 * np.pi * 300 * t) * 0.1) * 0.12
    y += hp(r.standard_normal(len(t)), 5000) * 0.01
    return fades(y, 0.05, 0.3)
def hum(dur, r):
    t = tt(dur); return fades((np.sin(2 * np.pi * 100 * t) * 0.3 + lp(r.standard_normal(len(t)), 900) * 0.15) * 0.4, 0.05, 0.05)
def beeps(r, n=3, f=2050):
    out = np.zeros(ns(0.2 * n + 0.2))
    for k in range(n):
        t = tt(0.13); x = np.sin(2 * np.pi * f * t) * 0.25 * np.clip(t / 0.004, 0, 1) * np.clip((0.13 - t) / 0.01, 0, 1); j = ns(k * 0.2); out[j:j + len(x)] += x
    return out
def click(r):
    t = tt(0.05); return fades(bp(r.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.004) * 0.6 + np.sin(2 * np.pi * 900 * t) * np.exp(-t / 0.01) * 0.2, 0.0005, 0.01)
def cricket_gag(r):
    """three loud, lonely cricket chirps (the empty restaurant)"""
    out = np.zeros(ns(1.4))
    for k in range(3):
        for j in range(3):
            t = tt(0.035); c = np.sin(2 * np.pi * 4500 * t) * np.sin(np.pi * t / 0.035) * 0.3; i = ns(k * 0.45 + j * 0.05); out[i:i + len(c)] += c
    return out
def chime(r):
    out = np.zeros(ns(2.2))
    for k, f in enumerate((1047, 1319, 1568, 2093)):
        x = modal(1.6, [(f, 1.0, 0.7), (f * 2.0, 0.25, 0.35)], r) * 0.22; j = ns(k * 0.07); out[j:j + len(x)] += x[: len(out) - j]
    return out

def build_sfx():
    r = rng(7171); rows = []
    PAD = ns(4.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0):
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g))
    # beds per shot (a little overlap so dissolves carry both)
    for i, (a, b, s) in enumerate(SHOTS):
        d = b - a + 0.3
        if s == "day": put("birds", st(G.bird_chirps(d, r, 0.9, "sparrow")), a, -27); put("blackbird", G.bird_chirps(d, r, 0.25, "black"), a, -31, -0.4); put("breeze", st(breeze(d, r)), a, -28)
        elif s == "golden": put("birds", st(G.bird_chirps(d, r, 0.4, "black")), a, -30); put("breeze", st(breeze(d, r)), a, -27)
        elif s == "dusk": put("crickets", st(Y.crickets(d, r)), a, -27); put("breeze", st(breeze(d, r)), a, -29)
        elif s == "night": put("crickets", st(Y.crickets(d, r)), a, -24); put("breeze", st(breeze(d, r)), a, -30)
        elif s == "in": put("room tone", Y.room_tone(d, r), a, -24); put("birds outside", st(lp(G.bird_chirps(d, r, 0.6, "sparrow"), 2200)), a, -33)
        elif s == "street": put("traffic", st(Y.traffic(d, r)), a, -23); put("people", st(Y.murmur(d, r)), a, -29)
    # soft whooshes on the dissolves
    for i, (a, b, s) in enumerate(SHOTS[1:]):
        if i + 2 in HARD: continue
        put("cut whoosh", G.whoosh(0.5, r, peak=0.25, f_lo=350 + 40 * (i % 4), f_hi=2200, tail=0.2), a - 0.2, -23, 0.25 * ((i % 3) - 1))
    # 1: the night tableau
    put("sparkle", sparkle_sfx(r, 5), EV["shed0"] - 0.1, -24, 0.2)
    # 2: he lists it
    put("typing", keys(1.0, r), EV["lists"] - 0.2, -22, -0.1); put("LISTED ding", Y.ding(r, 1568), EV["restaurant"], -18); put("LISTED pop", Y.pop(r, 900), EV["restaurant"], -20)
    # 3: no kitchen, no chef, no food
    put("pop", Y.pop(r, 700), EV["kitchen"], -21); put("pop", Y.pop(r, 820), EV["chef"], -21)
    put("fridge hum", hum(0.9, r), EV["food"] - 0.25, -27); put("womp", Y.womp(r), EV["food"] + 0.05, -20)
    # 4: the photo shoot: foam, sponges, the flash
    put("foam hiss", hiss(r, 0.9), EV["dishes"], -22, -0.2)
    for t0 in (EV["snaps"], EV["photos"], EV["sponges"] + 0.05): put("camera shutter", shutter(r), t0, -17, -0.2)
    # 5: chalk on the menu, one word at a time
    for k in ("love", "comfort", "contemplation"): put("chalk", chalk(r, 0.45 if k == "contemplation" else 0.32), EV[k] - 0.1, -21, 0.3)
    # 6: the mates post reviews
    put("phone taps", keys(0.6, r, 7), EV["friends"], -26);
    for k in range(3): put("review ping", Y.ding(r, 1760 + 220 * k), EV["fivestar"] + 0.1 + 0.15 * k, -20, (k - 1) * 0.4)
    # 8: dead last, then it climbs
    put("womp", Y.womp(r), EV["dead"], -20)
    put("crank ratchet", ratchet(EV["hundred"] + 0.4 - (EV["climbs"] - 0.2), r), EV["climbs"] - 0.2, -22, 0.3)
    for k in ("ten", "oneK", "hundred"): put("split-flap", st(flaps(0.45, r)), EV[k] - 0.1, -18); put("sparkle", sparkle_sfx(r, 4), EV[k], -25, 0.2)
    # 9: paint over the address, the sign swings down
    put("paint roller", roller(r), EV["address"] - 0.1, -21); put("paint roller", roller(r, 0.5), EV["address"] + 0.45, -23)
    put("sign knock", Y.knock(r), EV["appointment"] - 0.22, -18); put("sign creak", G.creak(0.4, r, rate0=160, rate1=120, scale=1.2) * 0.6, EV["appointment"] - 0.18, -24)
    # 10: the phone won't stop buzzing
    put("phone buzz", vibrate(EV["hi"] - EV["phone"] + 0.2, r), EV["phone"] - 0.1, -19, 0.2)
    # 13: number one
    put("plaque pop", Y.pop(r, 1000), EV["one"] - 0.1, -19); put("#1 chime", chime(r), EV["one"], -17); put("sparkle", sparkle_sfx(r, 6), EV["one"] + 0.2, -23, 0.2)
    put("breeze swell", st(breeze(2.2, r)), EV["nobody"] - 0.2, -24)
    # 14: the high street: the neon hums, the passer copies the crowd
    put("neon hum", st(neon(2.2, r)), EV["social"] - 0.3, -25); put("neon buzz on", click(r), EV["social"] - 0.05, -20)
    put("footsteps", Y.steps(1.1, r, rate=3.4), EV["copy"], -22)
    # 15: scrolling the reviews; the mates
    for k in range(5): put("scroll tick", click(r), EV["reviews2"] - 0.2 + 0.4 * k, -28)
    put("wink sparkle", sparkle_sfx(r, 3), EV["mates"] + 0.1, -24, 0.2)
    # 16: crickets at the empty restaurant, the busy one, the waiting list
    put("lonely crickets", cricket_gag(r), EV["empty"] + 0.05, -20, -0.3)
    put("busy chatter", st(Y.murmur(2.2, r, 14)), EV["busy"] - 0.3, -23)
    put("waiting list unrolls", paper_rustle(r, 1.4), EV["waiting"] - 0.1, -20, 0.2)
    # 17: he opens: the door, the lights, the guests, the microwave
    put("shed door creak", G.creak(0.6, r, rate0=120, rate1=80, scale=1.5) * 0.7, EV["opens"] - 0.32, -19)
    for k in range(4): put("light click", click(r), EV["opens"] - 0.12 + 0.22 * k, -24, 0.5 * (k % 2 * 2 - 1))
    put("sparkle", sparkle_sfx(r, 4), EV["opens"], -25)
    put("footsteps on grass", lp(Y.steps(1.4, r, rate=3.0), 1800), EV["guests"] - 0.4, -23)
    put("chair", chair_scrape(r), EV["guests"] + 0.95, -23, -0.2); put("chair", chair_scrape(r), EV["guests"] + 1.2, -24, 0.2)
    put("microwave hum", hum(EV["microwave"] - EV["serves"] + 0.5, r), EV["serves"] - 0.5, -24, -0.3)
    put("microwave beeps", beeps(r), EV["microwave"], -18, -0.3); put("tray clink", G.clink(r, 2200, 0.08, 0.8) * 0.5, EV["microwave"] + 0.35, -22, -0.3)
    # 18-19: terrible food; the lean
    put("womp", Y.womp(r), EV["terrible"], -19); put("chair creak", G.creak(0.35, r, rate0=140, rate1=110, scale=1.3) * 0.5, EV["leans"], -25)
    return big[:, PAD:PAD + N], rows

def build_music(vref):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", MUSIC, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    m0 = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.astype(np.float64)
    m0 = extend_music(m0)
    m = np.zeros((2, N)); n = min(N, m0.shape[1]); m[:, :n] = m0[:, :n]
    words = json.load(open(os.path.join(VOICE, "words.json")))
    m *= dbg(Y.duck_env(words))[None, :]
    m[:, :ns(0.15)] *= np.linspace(0, 1, ns(0.15))[None, :]
    return m * dbg(vref - 10.0 - lufs(m))

def extend_music(m0):
    """Loop-edit the track 3 bars longer (one seam where two bars sound alike), so its final da-da-DUM
    (the hit at 61.04 s in the file) lands just after the last line instead of under "The food is terrible"."""
    t1, L = 34.551, 5.9008  # 3 bars = 12 beats of 0.4917 s (onset autocorrelation); seam where 1 s of spectrum matches 3 bars on
    mono = m0.mean(0); a, w, lag = ns(t1), ns(0.5), ns(0.003)
    ref = mono[a - w: a + w]
    best = max(range(-lag, lag + 1), key=lambda k: float(np.dot(ref, mono[a + ns(L) + k - w: a + ns(L) + k + w])))
    l = ns(L) + best
    # quietest point in +-0.1 s, so the 40 ms crossfade sits between notes
    e = np.convolve(mono[a - ns(0.1): a + ns(0.1)] ** 2, np.ones(ns(0.01)), "same"); s1 = a - ns(0.1) + int(np.argmin(e)); s2 = s1 + l
    xf = ns(0.04); g = np.sin(np.linspace(0, np.pi / 2, xf)) ** 2
    seam = m0[:, s2: s2 + xf] * (1 - g) + m0[:, s1: s1 + xf] * g
    out = np.concatenate([m0[:, :s2], seam, m0[:, s1 + xf:]], axis=1)
    log(f"music loop-edit: {s1 / SR:.3f} s repeats from {s2 / SR:.3f} s (+{l / SR:.3f} s), final hit at {61.04 + l / SR:.2f} s")
    return out

def main():
    t0 = time.time(); out = sys.argv[1]; os.makedirs(CUES, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice_raw.wav"))
    v1 = x[0] if x.shape[0] == 1 else x.mean(0)
    assert sr == SR, sr
    vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); log(f"voice {vref:.2f} LUFS, {DUR:.2f} s, shots at {[round(b, 2) for b in B[1:-1]]}")
    s, rows = build_sfx(); s = hp(s, 120, order=4)
    s *= dbg(vref - 14.0 - lufs(s)); log(f"sfx {lufs(s):.2f} LUFS")
    m = build_music(vref); log(f"music {lufs(m):.2f} LUFS")
    mix0 = v + s + m; Gm = -14.0 - lufs(mix0)
    for _ in range(6):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    a, b = ns(FADE[0]), ns(FADE[1]); y[:, a:b] *= (np.cos(np.linspace(0, np.pi, b - a)) * 0.5 + 0.5)[None, :] ** 1.3; y[:, b:] = 0
    y = fades(y, 0.0, 0.004); write_wav(out, y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(CUES, "cues.md"), "w") as f:
        f.write('# Shed short: sound cues\n\nVoice (Kokoro am_michael) + "Fluffing a Duck" Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 (bed at voice -10 LU, ducked 3 dB under speech, loop-edited 3 bars longer so its final hit lands after the last line; all fades out with the picture over the last 0.95 s) + quiet SFX (high-passed 120 Hz, voice -14 LU), mixed to -14 LUFS.\n\n## SFX\n'
                + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(out) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
