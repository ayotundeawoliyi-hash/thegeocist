# Sound for "The Fake Paris of World War I": the user's Cartesia voice + the same music as the drive short
# ("Fluffing a Duck", Kevin MacLeod, incompetech.com, CC BY 4.0) + SFX. Same mix rules as the drive short: music bed at
# voice - 10 LU with a 3 dB dip under speech, SFX at voice - 15 LU, final mix -14 LUFS. The music stops dead with a
# record scratch on "Wait," and comes back on "So why would this even work?".
import os, time, json, subprocess
import numpy as np
import balls_audio as B
import sfx_gen as G
import drive_audio as D
from iceland_audio import bell
from dsp import SR, ns, rng, pan, place, fades, dbg, integrated, true_peak, hp, lp, bp, st, read_wav, write_wav, colored, tt, modal
from mix import limiter, lufs

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, "..", "..", "fakeparis-short", "voice")
OUT = os.path.join(HERE, "..", "..", "fakeparis-short", "audio")
MUSIC = os.path.join(HERE, "..", "..", "drive-short", "audio", "music.mp3")
TOTAL = 1998
DUR = TOTAL / 30
N = ns(DUR)
WAIT, RESUME = 31.10, 35.30
CUTS = [1.42, 2.38, 3.46, 4.58, 7.0, 8.9, 10.4, 12.98, 14.6, 15.96, 17.5, 18.7, 20.22, 22.04, 24.34, 26.74, 27.66, 29.4, 31.16, 33.3, 35.34,
        36.98, 38.06, 40.08, 42.14, 44.08, 46.3, 47.92, 49.58, 51.34, 52.64, 54.66, 55.34, 58.14, 60.86, 63.22, 64.58]

def mono(x): return x.mean(0) if np.ndim(x) == 2 else x

# ---- WWI bits ----
def bomber(dur, r, k=1.0):
    """two big six-cylinder engines, slightly detuned: a throbbing drone + prop wash"""
    t = tt(dur); y = 0
    for f0, ph in ((31.0, 0.0), (32.3, 1.3)):
        f = f0 * (1 + 0.006 * np.sin(2 * np.pi * 0.4 * t + ph)); p = 2 * np.pi * np.cumsum(f) / SR
        y = y + sum(np.sin(p * h + r.random() * 6) / h ** 0.9 for h in range(1, 10))
    wash = bp(colored(len(t), r, 0.8), 120, 1400) * 0.5 * (1 + 0.3 * np.sin(2 * np.pi * 31.6 * 2 * t))
    return fades(lp(y * 0.16 + wash * 0.5, 1800) * k, 0.2, 0.3)
def wind(dur, r, k=1.0): return fades(bp(colored(ns(dur), r, 1.2), 150, 2500) * 0.4 * k * (1 + 0.3 * np.sin(2 * np.pi * 0.3 * tt(dur))), 0.3, 0.4)
def whistle(r, dur):
    """a falling bomb: a descending whistle with a little vibrato"""
    t = tt(dur); f = 1900 * (0.32 / 1.9) ** (t / dur) * (1 + 0.01 * np.sin(2 * np.pi * 7 * t)); y = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return fades(y * 0.16 * (0.4 + 0.6 * t / dur) + hp(r.standard_normal(len(t)), 3000) * 0.02, 0.05, 0.02)
def boom(r, far=1.0): return mono(B.explosion(r, far)) if True else 0
def clunk(r): y = np.zeros(ns(0.4)); c = B.thud(r, 0.7)[: ns(0.35)] * 0.7; y[: len(c)] += c; p = B.pop(r, 1300) * 0.6; y[: len(p)] += p; return y
def switch(r): return B.pop(r, 2200) * 0.6
def bulb_pop(r): return B.pop(r, r.uniform(2600, 3400)) * 0.35
def hum(dur, r, f=100, k=1.0):
    t = tt(dur); y = sum(np.sin(2 * np.pi * f * h * t) / h for h in (1, 2, 3)) * 0.05 + bp(r.standard_normal(len(t)), 2000, 6000) * 0.01
    return fades(y * k, 0.05, 0.1)
def shimmer(r, dur=1.0, up=True):
    """a magical rising (or falling) glint for lights coming on"""
    t = tt(dur); y = np.zeros(len(t))
    for k in range(int(dur * 22)):
        f = (900 + 2600 * (k / (dur * 22))) if up else (3400 - 2600 * (k / (dur * 22))); c = modal(0.25, [(f * r.uniform(0.97, 1.03), 1.0, 0.18)], r) * 0.12
        i = int(k / 22 * SR); n = min(len(c), len(y) - i); y[i:i + n] += c[:n]
    return fades(y, 0.02, 0.2)
def power_down(r, dur=0.9):
    t = tt(dur); f = 220 * (0.25) ** (t / dur); y = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.14 * (1 - t / dur)
    return fades(lp(y, 1500), 0.01, 0.1)
def roar(dur, r): return fades(lp(colored(ns(dur), r, 1.4), 500) * 0.6 + G.rattle(dur, r, 40) * 0.08, 0.3, 0.4)
def scribble(r, dur=0.55):
    t = tt(dur); env = 0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 6 * t)); return fades(bp(r.standard_normal(len(t)), 1800, 6000) * env * 0.12, 0.02, 0.05)
def chug(dur, r, rate=4.0):
    y = np.zeros(ns(dur))
    for k in range(int(dur * rate)): c = bp(r.standard_normal(ns(0.12)), 200, 1800) * np.exp(-tt(0.12) * 30) * 0.3; i = ns(k / rate); n = min(len(c), len(y) - i); y[i:i + n] += c[:n]
    return y
def train_whistle(r, dur=0.9):
    t = tt(dur); y = sum(np.sin(2 * np.pi * f * t) for f in (587, 740, 880)) * 0.1 + bp(r.standard_normal(len(t)), 500, 3000) * 0.04
    return fades(y, 0.08, 0.25)
def cheer(dur, r, people=12):
    y = mono(G.applause(dur, r, people)) * 0.5
    for k in range(4): h = mono(G.hurrah(r, r.uniform(130, 220), r.uniform(0.9, 1.15))); i = ns(r.uniform(0.0, dur * 0.5)); n = min(len(h), len(y) - i); y[i:i + n] += h[:n] * 0.6
    return y

def load_music():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", MUSIC, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    m = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.astype(np.float64)
    out = np.zeros((2, N)); n = min(N, m.shape[1]); out[:, :n] = m[:, :n]; return out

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
    m = load_music(); words = json.load(open(os.path.join(VOICE, "words.json")))
    m *= dbg(duck_env(words))[None, :]
    g = vref - 10.0 - lufs(m[:, : ns(WAIT)]); m *= dbg(g)
    # "Wait," - a record scratch stops the music; it comes back on "So why would this even work?"
    a, b = ns(WAIT), ns(RESUME); fo = ns(0.04); m[:, a - fo:a] *= np.linspace(1, 0, fo)[None, :]; m[:, a:b] = 0; fi = ns(0.35); m[:, b:b + fi] *= np.linspace(0, 1, fi)[None, :]
    m[:, :ns(0.2)] *= np.linspace(0, 1, ns(0.2))[None, :]
    e = ns(DUR - 0.9); m[:, e:] *= np.linspace(1, 0, N - e)[None, :]
    return m

def build_sfx():
    r = rng(57); rows = []
    PAD = ns(8.0); big = np.zeros((2, N + 2 * PAD))
    def put(name, x, t, g=0.0, p=0.0):
        x = mono(x) if np.ndim(x) == 2 and False else x
        if np.ndim(x) == 1: x = pan(x, p)
        place(big, x, t + PAD / SR, dbg(g)); rows.append((t, name, g))
    # ---- beds ----
    for a, b in [(0, 2.38), (17.5, 22.04), (51.34, 54.66)]: put("field breeze", G.breeze(b - a + 0.3, r, 0.7), a, -24)
    put("field birds", G.bird_chirps(4.5, r, 1.2, "sparrow"), 17.5, -26)
    for a, b in [(2.38, 7.0), (8.9, 12.98), (38.06, 44.08), (49.58, 51.34)]:
        put("bomber drone", bomber(b - a + 0.3, r), a, -14); put("slipstream", wind(b - a + 0.3, r), a, -22)
    put("high altitude wind", wind(5.3, r, 0.8), 44.08, -22)
    for a, b in [(12.98, 17.5), (35.34, 38.06)]: put("dugout room", B.room(b - a + 0.3, r, 0.2), a, -24); put("lamp hum", hum(b - a, r, 100, 0.6), a, -28)
    for a, b in [(7.0, 8.9), (22.04, 27.66), (29.4, 35.34), (52.64, 54.66), (58.14, 66.6)]: put("night crickets", G.crickets(b - a + 0.3, r, 3), a, -26)
    put("golden quay birds", G.bird_chirps(2.9, r, 1.5, "sparrow"), 55.34, -24); put("river lap", D.waves(2.9, r), 55.34, -28)
    # ---- 0-2.4: building the fake Paris ----
    for k, th in enumerate([0.12, 0.51, 0.9, 1.29, 1.68, 2.07]): put("hammer", G.hammer_hit(r, 0.8), th, -12, -0.2)
    put("plank creak", G.creak(0.6, r, 110, 150) * 2.0, 0.3, -18, 0.3); put("reveal whoosh", G.whoosh(0.6, r, peak=0.5, f_lo=300, f_hi=1500, tail=0.2), 1.3, -16)
    put("fake sting", modal(0.5, [(988, 1.0, 0.35), (1319, 0.5, 0.3)], r) * 0.3, 1.8, -18)
    # ---- 2.4-7: the bombers ----
    for k in range(4): put("bomb release", clunk(r) * 0.6, 2.95 + k * 0.07, -12)
    for k in range(4): put("bomb whistle", whistle(r, 1.3), 2.95 + k * 0.07, -10 - 2 * k, -0.3 + 0.2 * k)
    for k in range(4): put("bomb burst", B.explosion(r, 0.7 + 0.1 * k), 4.25 + k * 0.07, -8 - k, -0.3 + 0.2 * k)
    # ---- 7-9: Paris goes dark ----
    for k in range(6): put("window switch", switch(r), 7.25 + k * 0.17, -16, -0.4 + 0.15 * k)
    put("street lamps out", power_down(r), 8.22, -14)
    # ---- 13-17.5: HQ ----
    put("map slide", D.paper_slide(r, 0.5), 13.0, -16); put("pointer tap", B.pop(r, 1100) * 0.5, 13.85, -16)
    put("pointer slide", D.paper_slide(r, 1.1) * 0.6, 14.7, -20); put("pencil circle", scribble(r, 0.55), 16.0, -12)
    put("second paris ding", modal(0.8, [(1568, 1.0, 0.5), (2093, 0.5, 0.4)], r) * 0.35, 16.6, -16)
    # ---- 17.5-22: fake streets, factories, station ----
    for k in range(4): put("hammer 2", G.hammer_hit(r, 0.7), 17.9 + k * 0.39, -16, 0.3)
    for k in range(4): put("hammer 3", G.hammer_hit(r, 0.8), 18.85 + k * 0.39, -15, -0.3)
    put("station reveal whoosh", G.whoosh(0.6, r, peak=0.4, f_lo=300, f_hi=1700, tail=0.2), 20.2, -16)
    put("train whistle", train_whistle(r), 20.85, -18, 0.3); put("wow sting", D.sting(r, 0.8), 20.9, -18)
    # ---- 22-31: the glow, bulbs, furnaces ----
    put("bulb lift", G.whoosh(0.4, r, peak=0.4, f_lo=800, f_hi=2600, tail=0.1), 22.8, -20)
    put("city glows", shimmer(r, 0.9), 23.55, -14); put("electric hum", hum(3.6, r, 100, 1.0), 23.62, -24)
    for k in range(18): put("bulb pop", bulb_pop(r), 24.55 + k * 0.08 + r.uniform(-0.02, 0.02), -14, r.uniform(-0.6, 0.6))
    put("light train chug", chug(1.0, r, 9.0), 26.74, -18); put("light train whistle", train_whistle(r, 0.6), 27.0, -22)
    put("furnace roar", roar(3.6, r), 27.66, -14); put("furnace crackle", G.rattle(3.4, r, 25) * 0.4, 27.8, -18)
    # ---- 31: "Wait," ----
    put("record scratch", D.scratch(r), WAIT - 0.04, -8)
    put("war? sting", modal(0.8, [(233, 1.0, 0.6), (220, 0.8, 0.6)], r) * 0.35, 34.2, -18)
    # ---- 38-46: pilotage ----
    put("no radar bonk", D.boing(r) * 0.8, 40.25, -18); put("no gps buzz", B.buzzer(r), 41.15, -22)
    put("look down whoosh", G.whoosh(0.7, r, peak=0.4, f_lo=300, f_hi=1500, tail=0.2), 42.1, -18)
    for tw, f in ((44.08, 1046), (44.9, 1318), (45.52, 1568)): put("highlight ding", modal(0.7, [(f, 1.0, 0.5), (f * 2, 0.3, 0.3)], r) * 0.35, tw, -14)
    # ---- 46-51: blackout, light up the fake, bombs ----
    put("paris blackout", power_down(r, 1.1), 46.35, -10); put("fake lights on", shimmer(r, 0.9), 47.95, -12)
    for k in range(4): put("bomb release 2", clunk(r) * 0.6, 49.7 + k * 0.07, -14)
    for k in range(4): put("bomb whistle 2", whistle(r, 1.3), 49.7 + k * 0.07, -11 - 2 * k, -0.3 + 0.2 * k)
    for k in range(4): put("wrong city bursts", B.explosion(r, 0.7 + 0.1 * k), 51.0 + k * 0.07, -8 - k, -0.3 + 0.2 * k)
    # ---- 51-55: one problem, the lever, the war ends ----
    put("one problem sting", modal(0.9, [(196, 1.0, 0.7), (185, 0.8, 0.7)], r) * 0.35, 51.4, -16)
    put("reach creak", G.creak(0.5, r, 90, 130) * 1.5, 53.4, -20); put("lever clunk", clunk(r), 54.3, -12)
    put("armistice bell", bell(r, 392) * 0.7, 54.66, -10); put("armistice bell 2", bell(r, 523) * 0.6, 55.0, -12)
    put("cheer", cheer(1.0, r), 54.66, -12); put("confetti pop", B.pop(r, 700), 54.66, -10)
    # ---- 55-66.6: Paris lit up, the tower, the ad ----
    for k in range(9): put("footstep", G.stroll_step(r) * 0.45, 55.5 + k * 0.28, -20)
    put("bulbs clink", G.rattle(2.6, r, 12) * 0.25, 55.5, -22)
    put("big switch", clunk(r), 58.2, -10); put("paris lights on", shimmer(r, 1.4), 58.3, -12); put("crowd ooh", G.babble(2.4, r, 180, 1.0) * 0.5, 58.6, -22)
    put("tower lights race", shimmer(r, 1.8), 60.9, -10); put("tower hum", hum(5.6, r, 100, 1.2), 60.9, -22)
    put("crowd cheer", cheer(3.2, r, 20), 63.3, -14)
    for i in range(5): put("letter on", modal(0.6, [(784 * 2 ** (i / 5), 1.0, 0.4), (1568 * 2 ** (i / 5), 0.4, 0.3)], r) * 0.35, 64.6 + i * 0.16, -14)
    put("final sting", D.sting(r, 1.2), 65.45, -14)
    # ---- shot transitions ----
    for tw in CUTS: put("transition whoosh", G.whoosh(0.4, r, peak=0.36, f_lo=300, f_hi=1700, tail=0.2), tw - 0.2, -24)
    return big[:, PAD:PAD + N].copy(), rows

def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True)
    x, sr = read_wav(os.path.join(VOICE, "voice48.wav")); assert sr == SR
    v1 = x[0] if x.shape[0] == 1 else x.mean(0); vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]; v = st(vv)
    vref = integrated(v); print(f"voice {vref:.2f} LUFS")
    s, rows = build_sfx(); s *= dbg(vref - 15.0 - lufs(s))
    mu = build_music(vref); print(f"music {lufs(mu[:, :ns(WAIT)]):.2f} LUFS")
    mix0 = v + s + mu; Gm = -14.0 - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm)); L = lufs(y)
        if abs(L + 14.0) < 0.03: break
        Gm += -14.0 - L
    write_wav(os.path.join(OUT, "mix.wav"), y)
    with open(os.path.join(OUT, "cues.md"), "w") as f:
        f.write("# Fake Paris short: SFX cues (music: Fluffing a Duck, Kevin MacLeod, CC BY 4.0; ducked -3 dB under speech, bed at voice -10 LU, stopped by a record scratch at %.2f s, back at %.2f s)\n\n" % (WAIT, RESUME)
                + "".join(f"- {t:6.2f} s  {n} ({g:+.0f} dB)\n" for t, n, g in sorted(rows)))
    print(f"mix {lufs(y):.2f} LUFS, TP {true_peak(y):.2f}, done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
