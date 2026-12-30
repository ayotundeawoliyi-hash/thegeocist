# Sound for "Yahoo said no to $44 billion": Michael's voice + a Funkorama bed + cartoon SFX, mixed to -14 LUFS.
# City air (traffic + a murmuring crowd) in every street shot, a hush in the garage, room tone in the boardroom,
# whooshes on the cuts, footsteps on every walk-in, glock sparkles on the money, cha-chings on the cheques, three
# knocks on the door, the GeoCities collapse, a cheer for 1998, the stamp on "too low", a slide whistle downhill,
# glitch beeps for the hackers, the SALE sticker slap, pops on the question marks.
# Music: "Funkorama" Kevin MacLeod (incompetech.com), CC BY 4.0. Ducked ~3 dB under speech, bed at voice -10 LU.
# Voice: yahoo-short/voice/voice_raw.wav (Kokoro am_michael, 48 kHz), word times in words.json.
# usage: python3 yahoo_audio.py <out.wav>
import os, sys, json, time, subprocess
import numpy as np
import iceland_audio as A
from iceland_audio import body_thud, sparkle_sfx, mx, boom, cash_register, cheer, clap_burst
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, lra, hp, lp, bp, st, read_wav, write_wav, colored, tt, modal
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "yahoo-short", "voice")
CUES = os.path.join(HERE, "..", "..", "yahoo-short", "audio")
MUSIC = "/root/.claude/uploads/14c48f94-a140-56ed-b6ca-442231532eb8/341edd12-Kevin_MacLeod_Funkorama_2.mp3"
TOTAL = 4130
DUR = TOTAL / 30
N = ns(DUR)
A.DUR, A.N = DUR, N
def log(*a): print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

# shot starts (story.ts) and the voice beats (story.ts EV)
CUTS = [1.25, 7.0, 9.1, 13.2, 18.4, 23.5, 26.65, 29.75, 31.45, 36.55, 38.5, 45.05, 50.3, 52.5, 58.75, 60.4, 67.3, 68.2, 72.95,
        76.1, 78.6, 80.3, 84.2, 88.45, 92.0, 97.7, 99.8, 105.2, 110.8, 117.2, 122.7, 125.55, 129.9, 132.0]
EV = dict(google=1.32, facebook=2.06, microsoft=3.92, b44=4.86, no3=7.64, y1998=10.18, internet=12.22, visited=14.26, everyone=16.5,
          howmuch=18.72, students=24.46, m1=28.3, saidno=30.26, found=34.46, wasGoogle=37.82, b36=39.74, shut=43.94, b5=49.06,
          tooExp=52.0, b1=55.54, stock=59.6, walked=63.9, crazy=67.42, knocked=70.16, b44b=70.9, low=77.78, raised=79.32,
          msLeft=82.78, endow=87.16, cheap=92.72, priceless=95.44, downhill=98.84, b11=100.56, sold3=103.56, hackers=106.58,
          broken=107.32, finallySold=113.14, b45=115.5, d350=119.62, b40=131.12, question=133.04, pull=136.06)
# (start, duration) of every walk on screen
WALKS = [(1.25, 0.8), (2.85, 1.0), (13.2, 3.2), (14.6, 3.0), (26.65, 1.3), (30.86, 2.2), (38.5, 1.0), (54.94, 1.0),
         (88.45, 1.2), (99.8, 1.0), (113.34, 1.2)]
STREET = [(0.0, 23.5), (26.65, 76.1), (78.6, DUR)]
GARAGE = (23.5, 26.65)
ROOM = (76.1, 78.6)

def ding(r, f=1760):
    return modal(0.6, [(f, 1.0, 0.35), (f * 2.01, 0.3, 0.2)], r) * 0.35
def pop(r, f=900):
    t = tt(0.12); return fades(np.sin(2 * np.pi * f * (1 + 2 * t) * t) * np.exp(-t * 40) * 0.6, 0.002, 0.02)
def stamp(r):
    return mx(lp(body_thud(r), 900) * 1.2, boom(0.4, 0.5) * 0.6)
def knock(r):
    """a knuckle on a wooden door"""
    w = modal(0.25, [(190, 1.0, 0.05), (430, 0.55, 0.035), (870, 0.3, 0.02)], r) * 0.9
    c = lp(r.standard_normal(ns(0.25)), 2500) * np.exp(-tt(0.25) / 0.004) * 0.5
    return fades(w + c, 0.0005, 0.03)
def slap(r):
    """a big sticker slapped flat: a wet smack + a paper flutter"""
    t = tt(0.35)
    return fades(bp(r.standard_normal(len(t)), 300, 4000) * np.exp(-t / 0.018) * 1.1 + lp(r.standard_normal(len(t)), 600) * np.exp(-t / 0.05) * 0.6, 0.0005, 0.05)
def steps(dur, r, rate=2.6, k=1.0):
    """soft cartoon footsteps on paving"""
    n = ns(dur); y = np.zeros(n)
    for i in range(max(1, int(dur * rate))):
        t = tt(0.12); c = (bp(r.standard_normal(len(t)), 250, 2400) * np.exp(-t / 0.018) + np.sin(2 * np.pi * 110 * t) * np.exp(-t / 0.03) * 0.5) * k
        j = int(i / rate * SR); m = min(len(c), n - j)
        if m > 0: y[j:j + m] += c[:m] * (0.7 + 0.3 * r.random())
    return y
def slide_whistle(dur=1.6, f0=1700, f1=380):
    t = tt(dur); f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.012 * np.sin(2 * np.pi * 6 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return fades((np.sin(ph) + 0.18 * np.sin(2 * ph)) * 0.35, 0.03, 0.12)
def womp(r):
    """a sad two-note brass slide down (the stock drops)"""
    out = np.zeros(ns(1.3))
    for k, (a, b, d) in enumerate([(311, 277, 0.45), (262, 196, 0.8)]):
        t = tt(d); f = a * (b / a) ** (t / d); ph = 2 * np.pi * np.cumsum(f) / SR
        x = sum(np.sin(ph * h) / h ** 1.2 for h in range(1, 8)) * np.minimum(1, t / 0.03) * np.exp(-t / (d * 1.2)) * 0.3
        j = ns(0.45 * k); out[j:j + len(x)] += lp(x, 2500)[: len(out) - j]
    return out
def glitch(r, dur=1.4):
    """hacker beeps: square blips + bit noise"""
    n = ns(dur); y = np.zeros(n); t0 = 0.0
    while t0 < dur - 0.1:
        d = r.uniform(0.04, 0.09); f = r.choice([880, 1320, 1760, 660, 2200]); t = tt(d)
        b = np.sign(np.sin(2 * np.pi * f * t)) * 0.12 * np.minimum(1, (d - t) / 0.005); j = ns(t0); y[j:j + len(b)] += b[: n - j]
        t0 += d + r.uniform(0.02, 0.1)
    y += hp(r.standard_normal(n), 3000) * 0.02 * (r.random(n) < 0.02)
    return fades(y, 0.005, 0.05)
def rumble(dur, r):
    return fades(lp(colored(ns(dur), r, 1.0), 160) * 0.9, 0.05, 0.6)
def debris(dur, r):
    n = ns(dur); y = np.zeros(n)
    for _ in range(int(dur * 40)):
        c = G.clink(r, r.uniform(500, 2400), 0.08, 0.6) * r.uniform(0.2, 0.7); j = int(r.uniform(0, n - len(c)))
        y[j:j + len(c)] += c
    return lp(y, 5000)
def traffic(dur, r):
    """city bed: engine rumble, tyre hiss, a horn now and then"""
    y = lp(colored(ns(dur), r, 1.0), 250) * 0.5 + hp(lp(r.standard_normal(ns(dur)), 2500), 400) * 0.04
    for _ in range(int(dur / 6)):
        h = modal(0.3, [(380 + r.random() * 120, 1.0, 0.25), (570, 0.5, 0.2)], r) * 0.07; i = ns(r.random() * (dur - 0.5)); y[i:i + len(h)] += h[: len(y) - i]
    return fades(y, 0.3, 0.5)
def murmur(dur, r, people=10):
    n = ns(dur); out = np.zeros(n)
    for _ in range(people):
        b = G.babble(dur, r, r.uniform(110, 230), r.uniform(0.9, 1.2)); b = b if np.ndim(b) == 1 else b.mean(0); out[: len(b)] += b[:n] * r.uniform(0.3, 0.8)
    return fades(lp(out, 2500), 0.3, 0.5)
def crickets(dur, r):
    n = ns(dur); y = np.zeros(n); t0 = 0.0
    while t0 < dur - 0.3:
        for k in range(3):
            t = tt(0.03); c = np.sin(2 * np.pi * 4300 * t) * np.sin(np.pi * t / 0.03) * 0.05; j = ns(t0 + k * 0.045); y[j:j + len(c)] += c[: n - j]
        t0 += r.uniform(0.35, 0.9)
    return y
def room_tone(dur, r):
    t = tt(dur); return st(0.012 * np.sin(2 * np.pi * 60 * t) + lp(colored(ns(dur), r, 1.0), 300) * 0.05)

def build_sfx():
    r = rng(4400); rows = []
    PAD = ns(4.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0):
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g))
    # beds
    for a, b in STREET:
        put("city traffic", st(traffic(b - a, r)), a, -21); put("street murmur", st(murmur(b - a, r)), a, -27)
    put("garage crickets", st(crickets(GARAGE[1] - GARAGE[0], r)), GARAGE[0], -20)
    put("boardroom tone", room_tone(ROOM[1] - ROOM[0], r), ROOM[0], -16)
    # the hook: a boom on the first frame, the flash at 9.0
    put("opening hit", boom(0.8, 1.6), 0.0, -11); put("flash whoosh", G.whoosh(0.6, r, peak=0.3, f_lo=500, f_hi=3000, tail=0.2), 8.8, -15)
    # cuts
    for i, c in enumerate(CUTS):
        put("cut whoosh", G.whoosh(0.5, r, peak=0.25, f_lo=350 + 40 * (i % 4), f_hi=2200, tail=0.2), c - 0.2, -19, 0.25 * ((i % 3) - 1))
    # walk-ins
    for a, d in WALKS: put("footsteps", steps(d, r), a, -17, 0.15)
    # money
    for t in (EV["b44"], EV["b44b"], EV["b1"] + 0.4, EV["b45"]): put("cha-ching", cash_register(r), t, -13)
    for t in (EV["m1"], EV["found"], EV["raised"], EV["priceless"], EV["endow"]): put("sparkle", sparkle_sfx(r, 5), t, -17, 0.2)
    put("sparkle (that was Google)", sparkle_sfx(r, 6), EV["wasGoogle"], -15)
    for k in range(6): put("money flutter", G.whoosh(0.25, r, peak=0.2, f_lo=1500, f_hi=6000, tail=0.1), EV["b36"] + 0.1 + 0.27 * k, -24, 0.5 * (k % 2 * 2 - 1))
    for k in range(4): put("money flutter", G.whoosh(0.25, r, peak=0.2, f_lo=1500, f_hi=6000, tail=0.1), EV["b11"] + 0.1 + 0.3 * k, -24, 0.5 * (k % 2 * 2 - 1))
    # the three suitors turned away
    put("no burst", stamp(r), EV["no3"], -12)
    # 1998: the crowd cheers, Yahoo was the internet
    put("crowd cheer", cheer(3.2, r, 40), 9.4, -16); put("applause", clap_burst(r, 80), 10.2, -18)
    put("sparkle", sparkle_sfx(r, 6), EV["internet"], -18)
    # said no to the students
    put("no stamp", stamp(r), EV["saidno"], -13); put("found ding", ding(r, 1568), EV["found"] + 0.05, -17)
    # GeoCities shut down: rumble, crack, debris
    put("collapse rumble", st(rumble(2.4, r)), EV["shut"] + 0.1, -9); put("collapse boom", boom(0.9, 1.8), EV["shut"] + 0.2, -10)
    put("debris", st(debris(1.6, r)), EV["shut"] + 0.4, -15)
    # five billion burst, too expensive
    put("big pop", pop(r, 700), EV["b5"], -13); put("cha-ching", cash_register(r), EV["b5"] + 0.05, -15)
    # the stock drops
    put("womp womp", womp(r), EV["stock"], -13)
    # Microsoft knocks three times
    for k in (0.0, 0.25, 0.5): put("knock", knock(r), EV["knocked"] + k, -9, 0.2)
    # the board: too low (stamp)
    put("stamp: too low", stamp(r), EV["low"], -10)
    # Microsoft leaves
    put("door slam", mx(knock(r) * 1.4, boom(0.5, 0.6) * 0.5), EV["msLeft"] + 0.9, -13)
    # cheap vs priceless
    put("pop", pop(r, 1100), EV["cheap"], -15)
    # all downhill: the slide
    put("slide whistle", slide_whistle(1.7), EV["downhill"] - 1.0, -15)
    # Tumblr
    put("poof", G.whoosh(0.4, r, peak=0.2, f_lo=300, f_hi=1500, tail=0.2), EV["sold3"], -15); put("womp", womp(r), EV["sold3"] + 0.3, -16)
    # hackers
    put("glitch beeps", glitch(r, 1.6), EV["hackers"], -17, -0.2); put("glitch beeps", glitch(r, 1.2), EV["broken"] + 0.6, -18, 0.2)
    # sold to Verizon
    put("sold stamp", stamp(r), EV["finallySold"], -10); put("sold boom", boom(0.6, 1.2), EV["finallySold"] + 0.02, -14)
    # the SALE sticker
    put("sticker slap", slap(r), EV["d350"], -9); put("sticker boom", boom(0.4, 0.6), EV["d350"] + 0.01, -16)
    # off by 40 billion
    put("pop", pop(r, 800), EV["b40"], -14)
    # the question marks pop in
    for k, t in enumerate((EV["question"] + 0.2, EV["question"] + 0.7, EV["question"] + 1.2, EV["question"] + 1.7)): put("question pop", pop(r, 700 + 150 * k), t, -16, 0.4 * (k % 2 * 2 - 1))
    return big[:, PAD:PAD + N], rows

def duck_env(words, depth=-3.0, pre=0.08, post=0.12, att=0.07, rel=0.45, merge=0.3):
    sp = []
    for w in words:
        a, b = float(w["s"]), float(w["e"])
        if sp and a - sp[-1][1] < merge: sp[-1][1] = max(sp[-1][1], b)
        else: sp.append([a, b])
    ctrl = 1000; nc = int(DUR * ctrl) + 2; va = np.zeros(nc)
    for a, b in sp: va[max(0, int((a - pre) * ctrl)): int((b + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl)); env = np.zeros(nc); e = 0.0
    for i in range(nc):
        e += (va[i] - e) * (ka if va[i] > e else kr); env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth * env)

def build_music(vref):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", MUSIC, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    m0 = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.astype(np.float64)
    m = np.zeros((2, N)); n = min(N, m0.shape[1]); m[:, :n] = m0[:, :n]
    words = json.load(open(os.path.join(VOICE, "words.json")))
    m *= dbg(duck_env(words))[None, :]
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
    s, rows = build_sfx(); s *= dbg(vref - 7.0 - lufs(s)); log(f"sfx {lufs(s):.2f} LUFS")
    m = build_music(vref); log(f"music {lufs(m):.2f} LUFS")
    mix0 = v + s + m; Gm = -14.0 - lufs(mix0)
    for _ in range(6):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    y = fades(y, 0.0, 0.004); write_wav(out, y)
    log(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, LRA {lra(y):.1f}")
    with open(os.path.join(CUES, "cues.md"), "w") as f:
        f.write('# Yahoo short: sound cues\n\nVoice (Kokoro am_michael) + "Funkorama" Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 (bed at voice -10 LU, ducked 3 dB under speech) + SFX, mixed to -14 LUFS.\n\n## SFX\n'
                + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows, key=lambda r_: r_[0])))
        f.write("\n```\n" + ffmpeg_ebur(out) + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
