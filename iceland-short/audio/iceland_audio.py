# Sound for "The Country Whose Coach Was a Dentist": an original score (composed here, synthesized with the template's
# additive instruments) whose sections follow the picture, a synthesized SFX stem from an event table timed to the
# picture (story.ts EV / BALLS / shots), and the final mix: voice unchanged, music ducked under speech at the
# standard level (+3 dB music vs the old -13 LU bed), SFX -6 dB, master to -15 LUFS with a true-peak limiter.
# Output: mix.wav (48 kHz stereo 24-bit, exactly TOTAL / 30 s), stem_voice/music/sfx.wav, cues.md.
import os
import json
import time
import numpy as np
from scipy import ndimage
from dsp import (SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, momentary, short_term, lra, true_peak,
                 lp, hp, bp, st, read_wav, write_wav, colored, reson, tt, modal, widen, smooth_noise)
import instruments as I
import sfx_gen as G
from mix import limiter, lufs, ffmpeg_ebur

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FPS, TOTAL = 30, 2144
DUR = TOTAL / FPS
N = ns(DUR)
Q = 0.5                     # 120 bpm
F = I.m2f
R0 = rng(2016)
def RR():
    return rng(int(R0.integers(1 << 30)))
def log(*a):
    print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

# story times (story.ts EV)
EV = dict(hookDentist=2.55, flash=100 / 30, pop330=5.3, city0=7.3, city1=8.3, firstTime=11.4, smallest=12.62, partTime=15.38,
          fixing=18.0, save=19.55, director=20.07, eurovision=23.05, oneAll1=27.5, hungary=28.33, oneAll2=29.8, winner=32.42,
          through=35.1, millionaire=37.7, superstars=38.1, engGoal=39.75, iceGoal1=41.62, iceGoal2=43.86, twoOne=44.72,
          lostMind=47.48, neverHome=49.18, wholeCountry=52.1, clapUp=55.1, huh=56.64, resigned=58.45, paper0=59.95,
          paper1=61.0, humiliated=61.5, dentistPhoto=63.45, stopped=65.1, heroes=68.1, backToWork=70.0)
SHOT_A = [0, 100, 212, 270, 432, 498, 570, 636, 724, 774, 920, 1022, 1092, 1176, 1236, 1306, 1376, 1532, 1614, 1730, 1798, 1934, 2016, 2074, TOTAL]
PLACE = ["stadium", "village", "village", "stadium", "stadium", "clinic", "stadium", "stage", "stadium", "stadium", "stadium", "stadium", "stadium",
         "stadium", "stadium", "stadium", "stadium", "village", "stadium", "press", "press", "stadium", "village", "clinic"]
def shot_span(i):  # 1-based
    return SHOT_A[i - 1] / FPS, SHOT_A[i] / FPS

# ================================================================ score
CH = {  # chord tones (midi), bass root
    "D": ([62, 66, 69], 38), "G": ([62, 67, 71], 43), "A": ([61, 64, 69], 45), "Bm": ([62, 66, 71], 47), "Em": ([64, 67, 71], 40),
    "F#m": ([61, 66, 69], 42), "A7": ([61, 64, 67], 45), "Dm": ([62, 65, 69], 38), "Bb": ([62, 65, 70], 46), "F": ([60, 65, 69], 41),
    "C": ([60, 64, 67], 36), "Gm": ([62, 67, 70], 43), "E": ([64, 68, 71], 40), "Cmaj": ([60, 64, 67], 48), "Eb": ([63, 67, 70], 39),
}

class Band:
    def __init__(self):
        self.tr, self.send, self.cues = {}, {}, []
    def add(self, name, x, t, p=0.0, g=1.0, send=0.18):
        if t >= DUR or t < -1:
            return
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N)); self.send[name] = send
        place(self.tr[name], pan(x, p) if np.ndim(x) == 1 else x, max(0.0, t), g)
    def cue(self, t, what):
        self.cues.append((t, what))

def stab(b, t, ch, vel=0.8, dur=0.22, kind="stab", oct_=0, name="stab", bass=True):
    tones, root = CH[ch]
    for k, m in enumerate(tones):
        b.add(name, I.brass(F(m + oct_), dur, vel, RR(), kind, scoop=-14), t + 0.003 * k, 0.35 - 0.3 * k)
    if bass:
        b.add("tuba", I.brass(F(root), dur + 0.05, vel * 0.9, RR(), "tuba"), t, -0.1)

def oompah(b, t0, chords, vel=0.55, beats=4):
    for i, ch in enumerate(chords):
        tones, root = CH[ch]
        for beat in range(beats):
            t = t0 + (i * beats + beat) * Q
            b.add("tuba", I.brass(F(root + (7 if beat % 2 else 0) - (12 if root + 7 > 52 and beat % 2 else 0)), 0.26, vel * (1 if beat % 2 == 0 else 0.85), RR(), "tuba"), t, -0.1)
            for k, m in enumerate(tones):
                b.add("pah", I.brass(F(m), 0.13, vel * 0.62, RR(), "horn", scoop=-12), t + Q / 2 + 0.004 * k, 0.3 - 0.15 * k)

def pizz_bounce(b, t0, chords, vel=0.55, steps=8):
    """staccato pizzicato: root-fifth bass on beats, chord tones on the off-beats (comic sneak)"""
    for i, ch in enumerate(chords):
        tones, root = CH[ch]
        for s in range(steps):
            t = t0 + (i * steps + s) * Q / 2
            if s % 2 == 0:
                b.add("pluck", I.pluck(F(root + 12 + (7 if s % 4 == 2 else 0)), vel, RR(), 0.5, 0.45), t, -0.2)
            else:
                m = tones[(s // 2) % 3] + 12
                b.add("pluck", I.pluck(F(m), vel * 0.7, RR(), 0.35, 0.6), t, 0.25)

def melody(b, name, notes, vel=0.6, t0=0.0, fn="glock", p=0.1, oct_=0):
    for (beat, d, m) in notes:
        t = t0 + beat * Q
        f = F(m + oct_)
        if fn == "glock": x = I.glock(f, vel, RR(), 1.4)
        elif fn == "vibes": x = I.vibes(f, vel, RR(), max(0.6, d * Q + 0.6))
        elif fn == "musicbox": x = I.musicbox(f, vel, RR(), 1.6)
        elif fn == "horn": x = I.brass(f, d * Q * 0.92, vel, RR(), "horn", scoop=-16)
        elif fn == "soft": x = I.brass(f, d * Q * 0.95, vel, RR(), "soft", scoop=-10)
        elif fn == "pluck": x = I.pluck(f, vel, RR(), 0.6, 0.55)
        else: x = I.fife(f, d * Q * 0.9, vel, RR())
        b.add(name, x, t, p)

def snare_pat(b, t0, bars, pat, vel=0.5, cres=0.0):
    for bar in range(bars):
        for s, a in enumerate(pat):
            if a:
                v = vel * (0.55 + 0.22 * a) * (1 + cres * (bar * 16 + s) / (bars * 16))
                b.add("snare", I.snare(min(1.0, v), RR(), 0.25), t0 + bar * 4 * Q + s * Q / 4, 0.1)

def roll(b, t0, t1, v0, v1):
    for (t, v) in I.snare_roll(t0, t1, v0, v1, RR()):
        b.add("snare", I.snare(v, RR(), 0.18, buzz=True), t, 0.1)

def kick(vel=0.9, dur=0.45):
    t = tt(dur)
    f = 45 + 95 * np.exp(-t / 0.035)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16)
    y += hp(R0.standard_normal(len(t)), 2000) * np.exp(-t / 0.002) * 0.3
    return fades(y * vel, 0.0005, 0.05)

def hat(vel=0.4, open_=False):
    d = 0.22 if open_ else 0.06
    t = tt(d)
    return fades(hp(R0.standard_normal(len(t)), 7000) * np.exp(-t / (0.06 if open_ else 0.015)) * vel, 0.0005, 0.01)

def boom(vel=1.0, dur=1.6):
    """big low drum (thunderclap / impacts): timpani + kick sub + skin noise"""
    t = tt(dur)
    f = 38 + 50 * np.exp(-t / 0.06)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.5)
    y += lp(R0.standard_normal(len(t)), 900) * np.exp(-t / 0.08) * 0.5
    return fades(y * vel, 0.001, 0.1)

def build_score():
    b = Band()
    # ---- A hook (0 - 3.33): sneaky-proud pizzicato in D, glock "ding-ding" on "dentist", crash into the flash
    pizz_bounce(b, 0.0, ["D", "G", "A", "D"][:3], 0.55, steps=4)
    pizz_bounce(b, 1.5, ["Bm", "A"], 0.6, steps=4)
    melody(b, "glock", [(0, 1, 74), (1, 1, 78), (2, 2, 81)], 0.5, 0.0)
    melody(b, "glock", [(0, 0.5, 86), (0.5, 1, 90)], 0.75, EV["hookDentist"] - 0.02)
    b.add("cymbal", I.cymbal(0.7, RR(), 2.2), EV["flash"] - 0.04, 0.0)
    stab(b, EV["flash"] - 0.02, "D", 0.85, 0.35)
    b.cue(0, "A hook: pizzicato + glock, ding-ding on 'dentist', crash into the flash")
    # ---- B village (3.33 - 9.0): Nordic pad Dm-Bb-F-C, music box tune; city rise = timpani roll + tuba swell
    t0 = EV["flash"] + 0.05
    for i, ch in enumerate(["Dm", "Bb", "F", "C", "Dm"]):
        tones, root = CH[ch]
        b.add("pad", I.pad([F(m) for m in tones] + [F(root + 12)], 1.25, 0.45, RR(), att=0.35, rel=0.6), t0 + i * 1.0)
    melody(b, "musicbox", [(0, 1, 74), (1, 1, 77), (2, 1, 81), (3, 1, 79), (4, 2, 77), (6, 1, 76), (7, 1, 74), (8, 2, 72)], 0.55, t0, "musicbox")
    b.add("triangle", I.triangle(0.5, RR(), 1.4), EV["pop330"] - 0.03, 0.4)
    for k in range(12):  # rising tuba + timpani crescendo as the towers grow
        tk = EV["city0"] + k * 0.085
        b.add("timpani", I.timpani(F(38), 0.25 + 0.05 * k, RR(), 0.4), tk, -0.2)
    b.add("tuba", I.brass(F(38), 1.0, 0.8, RR(), "tuba", scoop=-120, fall=-0.0), EV["city0"], 0)
    stab(b, EV["city1"], "Bb", 0.9, 0.5, kind="stab", oct_=-12)
    b.add("cymbal", I.cymbal(0.45, RR(), 1.6), EV["city1"], 0.3)
    b.cue(3.33, "B village: Nordic pad + music box; city rise: timpani roll + tuba swell, stab")
    # ---- C qualified (9.0 - 14.5): heroic oompah D-G-A-D + snare march + horn tune; crane-out swell
    t0 = 9.0
    oompah(b, t0, ["D", "G", "A", "D", "G", "A"], 0.55)
    snare_pat(b, t0, 6, [3, 0, 1, 1, 2, 0, 1, 0, 3, 0, 1, 1, 2, 0, 1, 1], 0.45)
    melody(b, "horn", [(0, 1, 69), (1, 1, 74), (2, 1, 76), (3, 1, 78), (4, 2, 81), (6, 1, 78), (7, 1, 76), (8, 3, 74), (11, 1, 76), (12, 2, 78), (14, 2, 81)], 0.6, t0, "horn", -0.1)
    b.add("cymbal", I.cymbal(0.6, RR(), 2.0), EV["firstTime"], 0.2)
    stab(b, EV["smallest"], "G", 0.7, 1.6, kind="soft")
    roll(b, EV["smallest"], EV["smallest"] + 1.6, 0.2, 0.55)
    b.add("timpani", I.timpani(F(43), 0.8, RR(), 2.0), EV["smallest"] + 1.65, 0)
    b.cue(9.0, "C qualified: oompah + snare + horn tune, crash on 'first time', swell on the crane-out")
    # ---- D coaches + clinic (14.5 - 19.0): comic pizz in G, glock 'ding' on the mirror
    t0 = 14.5
    pizz_bounce(b, t0, ["G", "D", "Em", "A", "G", "D", "A", "D", "G"], 0.5, steps=4)
    melody(b, "glock", [(0, 0.5, 86), (0.5, 1, 93)], 0.7, EV["partTime"] + 0.02)
    b.cue(14.5, "D coaches/clinic: comic pizzicato, glock ding on the mirror")
    # ---- E keeper (19.0 - 21.2): pizz continues, snare hit on the save, cool vibes chord on 'director'
    pizz_bounce(b, 19.0, ["Bm", "G"], 0.5, steps=4)
    b.add("snare", I.snare(0.8, RR(), 0.3), EV["save"], 0.1)
    for k, m in enumerate([62, 66, 69, 73]):
        b.add("vibes", I.vibes(F(m), 0.55, RR(), 1.6), EV["director"] + 0.03 * k, -0.3 + 0.2 * k)
    # ---- F Eurovision (21.2 - 24.2): four-on-the-floor, off-beat hats, octave bass, glitter vibes arps
    t0 = 21.2
    for k in range(int((24.2 - t0) / Q)):
        t = t0 + k * Q
        b.add("kick", kick(0.85), t, 0.0)
        b.add("hat", hat(0.35, open_=True), t + Q / 2, 0.3)
        ch = ["Bm", "G", "D", "A"][(k // 2) % 4]
        root = CH[ch][1] + 12
        b.add("pluck", I.pluck(F(root), 0.7, RR(), 0.3, 0.3), t, -0.1)
        b.add("pluck", I.pluck(F(root + 12), 0.5, RR(), 0.25, 0.4), t + Q / 2, 0.1)
        for j, m in enumerate(CH[ch][0]):
            b.add("vibes", I.vibes(F(m + 12), 0.32, RR(), 0.6), t + j * Q / 6, 0.4 - 0.3 * j)
    b.add("cymbal", I.cymbal(0.55, RR(), 1.8, bright=1.3), EV["eurovision"], 0.3)
    b.cue(21.2, "F Eurovision: disco kick/hats/octave bass + vibes arpeggios, crash on 'Eurovision'")
    # ---- G nobody expected (24.2 - 25.9): sad trombone wah-wah
    for k, m in enumerate([55, 54, 53, 52]):
        b.add("soft", I.brass(F(m), 0.32 if k < 3 else 0.9, 0.7, RR(), "soft", scoop=-30, fall=-0.6 if k == 3 else 0.0), 24.3 + k * 0.38, 0)
    b.cue(24.2, "G 'nobody expected anything': sad trombone")
    # ---- H group games (25.9 - 34.0): steady march in Dm, 'meh' stings on 'one all', Austria tension roll, winner tutti
    t0 = 25.9
    oompah(b, t0, ["Dm", "Gm", "A", "Dm", "Bb", "A", "Dm", "Gm"][:6], 0.5)
    snare_pat(b, t0, 3, [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 1, 0], 0.4)
    for tm in (EV["oneAll1"], EV["oneAll2"]):
        stab(b, tm - 0.02, "Bb", 0.55, 0.16, bass=False); stab(b, tm + 0.28, "A", 0.5, 0.42, bass=False)
    t0 = 30.7
    oompah(b, t0, ["Dm", "A"], 0.55)
    roll(b, 31.2, EV["winner"] - 0.02, 0.25, 0.9)
    b.add("cymbal", I.cymbal(0.95, RR(), 2.6), EV["winner"], 0.0)
    b.add("timpani", I.timpani(F(38), 1.0, RR(), 2.0), EV["winner"], -0.2)
    stab(b, EV["winner"], "D", 1.0, 0.9)
    b.cue(25.9, "H group games: Dm march, 'meh' stings on both 'one all', roll into the winner tutti")
    # ---- I through (34.0 - 36.4): triumphant horns + glock
    t0 = 33.9
    oompah(b, t0, ["D", "G", "A", "D"][:2] + ["A"], 0.6)
    melody(b, "horn", [(0, 1, 74), (1, 1, 78), (2, 1, 81), (3, 2, 86)], 0.7, t0, "horn")
    melody(b, "glock", [(0, 1, 86), (1, 1, 90), (2, 1, 93), (3, 2, 98)], 0.5, t0)
    b.add("cymbal", I.cymbal(0.7, RR(), 2.0), EV["through"], 0.2)
    # ---- J England (36.4 - 39.2): pompous fanfare in C, timpani, cheesy chord + glissando
    t0 = 36.35
    for k, (ch, d) in enumerate([("Cmaj", 0.25), ("Cmaj", 0.25), ("Cmaj", 0.5), ("F", 0.5), ("G", 1.0)]):
        stab(b, t0 + [0, 0.25, 0.5, 1.0, 1.5][k], ch, 0.75, d)
    for k in range(6):
        b.add("timpani", I.timpani(F(36), 0.4 + 0.08 * k, RR(), 0.5), 37.1 + k * 0.1, -0.2)
    stab(b, EV["millionaire"] - 0.02, "Eb", 0.8, 0.9, kind="horn")
    for k in range(10):
        b.add("glock", I.glock(F(84 + 2 * k), 0.4, RR(), 0.9), EV["superstars"] + k * 0.035, 0.3)
    b.cue(36.35, "J England: pompous fanfare, timpani roll, glock glissando on 'superstars'")
    # ---- K goals (39.2 - 45.8): action ostinato in Dm; low sting on England's goal, rising hits on Iceland's
    t0 = 39.0
    for k in range(int((45.8 - t0) / (Q / 2))):
        t = t0 + k * Q / 2
        root = [38, 38, 41, 43][(k // 8) % 4]
        b.add("tuba", I.brass(F(root), 0.16, 0.45 if k % 2 else 0.6, RR(), "tuba", scoop=-30), t, -0.1)
    snare_pat(b, t0, 3, [2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1], 0.33)
    stab(b, EV["engGoal"], "Dm", 0.85, 0.25, oct_=-12); stab(b, EV["engGoal"] + 0.3, "Dm", 0.7, 0.6, oct_=-12)
    for tg in (EV["iceGoal1"], EV["iceGoal2"]):
        b.add("cymbal", I.cymbal(0.85, RR(), 2.2), tg, 0.1)
        stab(b, tg, "D", 0.9, 0.3); stab(b, tg + 0.25, "G", 0.85, 0.3); stab(b, tg + 0.5, "A", 0.9, 0.6)
    stab(b, EV["twoOne"], "D", 1.0, 0.8)
    b.add("timpani", I.timpani(F(38), 0.9, RR(), 1.6), EV["twoOne"], 0)
    b.cue(39.0, "K goals: Dm ostinato + drive snare; low sting on 1-0, rising D-G-A hits on 1-1 and 2-1")
    # ---- L commentator (45.8 - 51.1): frenzy, crash on 'lost his mind', held tutti on 'never going home'
    t0 = 45.9
    oompah(b, t0, ["D", "A", "D"], 0.6)
    roll(b, 46.4, EV["lostMind"], 0.3, 0.8)
    b.add("cymbal", I.cymbal(0.9, RR(), 2.0), EV["lostMind"], 0)
    stab(b, EV["lostMind"], "D", 0.95, 0.4)
    roll(b, 48.4, EV["neverHome"], 0.3, 0.9)
    stab(b, EV["neverHome"] + 0.02, "G", 1.0, 0.3); stab(b, 49.62, "A", 1.0, 0.3); stab(b, 49.88, "D", 1.0, 1.1)
    b.add("cymbal", I.cymbal(1.0, RR(), 2.6), 49.88, 0)
    melody(b, "glock", [(0, 1, 86), (1, 1, 90), (2, 2, 93)], 0.6, EV["neverHome"])
    b.cue(45.9, "L commentator: frenzy, crash on 'lost his mind', G-A-D tutti on 'never going home'")
    # ---- M village watching (51.1 - 53.7): tense pad + heartbeat
    b.add("pad", I.pad([F(50), F(57), F(62), F(65)], 2.8, 0.45, RR(), att=0.5, rel=0.8), 51.15)
    for k in range(5):
        b.add("timpani", I.timpani(F(38), 0.45 + 0.07 * k, RR(), 0.8), 51.3 + k * 0.5, 0)
    # ---- N thunderclap (53.7 - 57.4): two slow drum strokes, silence, the HUH tutti
    for k, tb in enumerate([53.8, 54.75]):
        b.add("boom", boom(0.6 + 0.15 * k, 1.2), tb, 0)
    b.add("pad", I.pad([F(38), F(45), F(50), F(53)], 1.5, 0.5, RR(), att=0.8, rel=0.3), 55.0)
    b.add("boom", boom(1.0, 2.0), EV["huh"], 0)
    stab(b, EV["huh"], "Dm", 1.0, 0.6, oct_=-12)
    b.cue(53.7, "N thunderclap: slow drum strokes, held breath, HUH tutti")
    # ---- O manager resigns (57.4 - 59.8): comic-sad tuba walk down
    for k, m in enumerate([45, 43, 41, 40, 38]):
        b.add("tuba", I.brass(F(m), 0.36, 0.55, RR(), "tuba"), 57.55 + k * 0.45, -0.1)
    # ---- P newspaper (59.8 - 64.3): pizz staccato tension, stab on 'humiliated', ding-ding on 'dentist' (hook callback)
    pizz_bounce(b, 59.8, ["Dm", "Dm", "Gm", "A", "Dm", "A", "Dm", "Dm", "A"], 0.5, steps=4)
    stab(b, EV["humiliated"] - 0.02, "Eb", 0.7, 0.25, bass=False)
    melody(b, "glock", [(0, 0.5, 86), (0.5, 1, 90)], 0.8, EV["dentistPhoto"] + 0.05)
    b.add("cymbal", I.cymbal(0.5, RR(), 1.6), EV["dentistPhoto"] + 0.3, 0.3)
    b.cue(59.8, "P newspaper: tense pizzicato, stab on 'humiliated', ding-ding on 'dentist' (hook callback)")
    # ---- Q ending (64.3 - 71.47): warm heroic reprise of the C tune, crash on 'heroes', button on 'work'
    t0 = 64.3
    for i, ch in enumerate(["Bm", "G", "D", "A", "G", "A", "D"]):
        tones, root = CH[ch]
        b.add("pad", I.pad([F(m) for m in tones] + [F(root + 12)], 1.0, 0.4, RR(), att=0.25, rel=0.5), t0 + i * 1.0)
    oompah(b, 66.3, ["G", "A", "D", "G"], 0.5)
    melody(b, "horn", [(0, 1, 69), (1, 1, 74), (2, 1, 76), (3, 1, 78), (4, 3, 81), (7, 1, 78), (8, 2, 81), (10, 1, 83), (11, 3, 86)], 0.62, 66.3, "horn", -0.1)
    melody(b, "glock", [(4, 2, 93), (8, 2, 93), (11, 3, 98)], 0.45, 66.3)
    b.add("cymbal", I.cymbal(0.8, RR(), 2.4), EV["heroes"], 0.2)
    pizz_bounce(b, 69.15, ["G", "A"], 0.45, steps=4)
    stab(b, 70.82, "D", 0.75, 0.35)
    melody(b, "glock", [(0, 0.5, 86), (0.5, 1, 90)], 0.6, 70.84)
    b.cue(64.3, "Q ending: warm pad, horn reprise, crash on 'heroes', D button with ding-ding on 'work'")
    return b

TARGET = {"stab": -3.0, "tuba": -3.0, "pah": -8.0, "pluck": -4.0, "glock": -5.0, "horn": -2.0, "snare": -6.0, "cymbal": -10.0,
          "timpani": -5.0, "pad": -5.0, "musicbox": -3.0, "vibes": -4.0, "triangle": -14.0, "kick": -3.0, "hat": -12.0, "soft": -2.0, "boom": -2.0}

def render_score(b, ref=-20.0):
    hall = make_ir(1.6, 7, pre=0.018, hf=1.4)
    dry, wet = np.zeros((2, N)), np.zeros((2, N))
    for k, x in b.tr.items():
        L = integrated(x)
        if not np.isfinite(L):
            continue
        x = x * dbg(ref + TARGET.get(k, -6) - L)
        dry += x; wet += b.send[k] * x
    out = dry + 0.7 * convolve_st(wet.mean(0), hall)
    return hp(out, 30, 2)

# ================================================================ SFX
SFX = []  # (t, name, gain dB, pan, note)
def ev(t, name, g=0.0, p=0.0, note=""):
    SFX.append((t, name, g, p, note))

def ref_whistle(r, dur=0.55, trill=True):
    t = tt(dur)
    f = 3150 + (180 * np.sign(np.sin(2 * np.pi * 26 * t)) if trill else 0)
    y = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.004 * np.sin(2 * np.pi * 5 * t))) / SR)
    y += 0.3 * hp(r.standard_normal(len(t)), 2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 26 * t))
    env = np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.06, 0, 1)
    return fades(y * env * 0.5, 0.002, 0.03)
def ball_kick(r):
    t = tt(0.25)
    f = 70 + 110 * np.exp(-t / 0.012)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05)
    y += reson(r.standard_normal(len(t)), 900, 2) * np.exp(-t / 0.008) * 0.6
    return fades(y, 0.0003, 0.03)
def net_swish(r):
    y = G.whoosh(0.7, r, peak=0.06, f_lo=1500, f_hi=5000, width=0.9, tail=0.25, air=0.3)
    t = tt(0.7)
    y = y + 0.4 * bp(r.standard_normal(len(t)), 2000, 7000) * np.exp(-t / 0.12) * np.clip(t / 0.03, 0, 1)
    return y
def glove_slap(r):
    t = tt(0.18)
    return fades(reson(r.standard_normal(len(t)), 600, 1.5) * np.exp(-t / 0.02) + 0.5 * hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.006), 0.0003, 0.03)
def body_thud(r):
    t = tt(0.4)
    return fades(lp(r.standard_normal(len(t)), 500) * np.exp(-t / 0.06) * 1.2 + np.sin(2 * np.pi * 60 * t) * np.exp(-t / 0.08), 0.0005, 0.05)
def drill(r, dur, pitch=1.0):
    t = tt(dur)
    f = (5200 * pitch) * (1 + 0.015 * np.sin(2 * np.pi * 6 * t)) * np.clip(0.6 + t / 0.15, 0, 1)
    y = 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
    y += 0.25 * bp(r.standard_normal(len(t)), 3000, 9000)
    env = np.clip(t / 0.08, 0, 1) * np.clip((dur - t) / 0.12, 0, 1)
    return fades(y * env * 0.35, 0.005, 0.05)
def sparkle_sfx(r, n=6):
    out = np.zeros(ns(1.2))
    for k in range(n):
        x = I.glock(F(96 + [0, 4, 7, 12, 16, 19][k % 6]), 0.4, r, 0.7)
        place_m(out, x, k * 0.05)
    return out
def mx(*xs):
    n = max(x.shape[-1] for x in xs)
    out = np.zeros(xs[0].shape[:-1] + (n,))
    for x in xs: out[..., : x.shape[-1]] += x
    return out
def place_m(buf, x, t):
    i = ns(t); j = min(len(buf), i + len(x)); buf[i:j] += x[: j - i]
def shutter(r):
    t = tt(0.5)
    y = hp(r.standard_normal(len(t)), 1500) * (np.exp(-t / 0.004) + 0.6 * np.exp(-np.maximum(t - 0.07, 0) / 0.004) * (t > 0.07))
    y += 0.15 * np.sin(2 * np.pi * np.cumsum(2500 + 4000 * t) / SR) * np.exp(-t / 0.2) * (t > 0.05)   # flash whine
    return fades(y * 0.6, 0.0003, 0.05)
def chair_scrape(r):
    return G.creak(0.45, r, rate0=180, rate1=120, scale=1.6) * 0.8
def paper_rustle(r, dur=0.6):
    t = tt(dur)
    y = bp(r.standard_normal(len(t)), 1500, 8000) * (0.3 + 0.7 * np.abs(smooth_noise(len(t), r, 30)))
    return fades(y * np.clip((dur - t) / 0.1, 0, 1) * 0.4, 0.01, 0.05)
def cash_register(r):
    out = np.zeros(ns(1.4))
    t = tt(0.12)
    place_m(out, hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.01) * 0.6, 0.0)        # key clack
    place_m(out, lp(r.standard_normal(ns(0.2)), 2000) * np.exp(-tt(0.2) / 0.03) * 0.8, 0.12)  # drawer
    place_m(out, modal(1.2, [(2350, 1.0, 0.5), (3520, 0.5, 0.3), (5880, 0.25, 0.15)], r) * 0.6, 0.1)  # bell "ching"
    return out
def gull(r):
    d = 0.55
    t = tt(d)
    f = 1700 + 900 * np.sin(np.pi * np.clip(t / d, 0, 1)) - 600 * (t / d)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
    return fades(y * np.sin(np.pi * t / d) ** 0.6 * 0.25, 0.01, 0.05)
def baa(r):
    d = 0.75
    n = ns(d); t = np.arange(n) / SR
    f0 = 330 * (1 + 0.06 * np.sin(2 * np.pi * 7.5 * t)) * (1 - 0.1 * t)
    forms = G.vowel_track(n, [(0, "E"), (0.15, "a"), (d, "a")])
    amp = np.clip(t / 0.05, 0, 1) * np.clip((d - t) / 0.2, 0, 1) * (0.7 + 0.3 * np.sin(2 * np.pi * 7.5 * t))
    return G.vox(f0, forms, amp, r, 1.25, tilt=1.0, breath=0.2) * 0.8
def bell(r, f):
    return modal(3.0, [(f, 1.0, 1.4), (f * 2.0, 0.5, 0.9), (f * 2.4, 0.4, 0.7), (f * 3.0, 0.25, 0.5), (f * 4.2, 0.15, 0.3)], r) * 0.5
def huh_shout(r, voices=40):
    out = np.zeros((2, ns(0.9)))
    for k in range(voices):
        d = r.uniform(0.28, 0.4)
        n = ns(d); t = np.arange(n) / SR
        base = r.uniform(95, 150)
        f0 = base * (1.35 - 0.35 * t / d)
        forms = G.vowel_track(n, [(0, "U"), (d * 0.3, "a"), (d, "a")])
        amp = np.clip(t / 0.03, 0, 1) * np.clip((d - t) / 0.12, 0, 1)
        y = G.vox(f0, forms, amp, r, r.uniform(0.9, 1.1), tilt=0.85, breath=0.35)
        y = np.concatenate([hp(r.standard_normal(ns(0.03)), 1500) * 0.3, y])   # the breathy "h"
        x = pan(y, r.uniform(-0.8, 0.8))
        i = ns(r.uniform(0, 0.025)); j = min(out.shape[1], i + x.shape[1]); out[:, i:j] += x[:, : j - i]
    return out
def clap_burst(r, people=120):
    """thousands clapping on one beat (the thunderclap)"""
    out = np.zeros((2, ns(0.4)))
    for p in range(people):
        L = ns(0.06); tl = np.arange(L) / SR
        c = reson(r.standard_normal(L), r.uniform(900, 2600), 1.4) * np.exp(-tl / r.uniform(0.005, 0.01))
        c += 0.4 * reson(r.standard_normal(L), r.uniform(400, 700), 4) * np.exp(-tl / 0.012)
        x = pan(c, r.uniform(-0.9, 0.9)); i = ns(abs(r.normal(0, 0.012))); out[:, i:i + L] += x * r.uniform(0.6, 1.0)
    return out
def crowd_bed(dur, r, roar=0.0, voices=26, seed_base=120):
    """stadium crowd: babble voices + filtered noise body; roar adds a vowel-ish rise"""
    n = ns(dur)
    out = np.zeros((2, n))
    for k in range(voices):
        y = G.babble(dur, r, r.uniform(100, 220), r.uniform(0.9, 1.15), rate=r.uniform(3.4, 5.0), active=0.8)
        out += pan(y, r.uniform(-0.9, 0.9)) * 0.25
    body = lp(colored(n, r, 1.0), 1600) * 0.35
    out += st(body)
    return out
def cheer(dur, r, people=30, kids=False):
    """a swell of cheering: hurrahs scattered over the first ~70 % + applause + roar body"""
    n = ns(dur)
    out = np.zeros((2, n))
    for k in range(people):
        y = G.hurrah(r, r.uniform(110, 240) * (1.6 if kids and k % 3 == 0 else 1), r.uniform(0.9, 1.2), kid=kids and k % 3 == 0)
        x = pan(y, r.uniform(-0.9, 0.9)); i = ns(r.uniform(0, dur * 0.7)); j = min(n, i + x.shape[1]); out[:, i:j] += x[:, : j - i] * r.uniform(0.4, 1.0)
    env = np.clip(np.arange(n) / ns(0.15), 0, 1) * np.clip((n - np.arange(n)) / ns(dur * 0.5), 0, 1)
    out += G.applause(dur, r, people=24, env=env) * 0.6
    body = lp(colored(n, r, 1.0), 2200) * env * 0.8
    out += widen(body, r)
    return out

GEN = {}
def build_sfx(v_ref):
    r = rng(71)
    out = np.zeros((2, N))
    rows = []
    def put(name, x, t, g_db=0.0, p=0.0, note=""):
        if np.ndim(x) == 1: x = pan(x, p)
        place(out, x, t, dbg(g_db)); rows.append((t, name, g_db, note))
    # ---- beds per place (stadium crowd / village wind + gulls + waves / clinic room tone / stage hall / press murmur)
    for i in range(1, 25):
        a, b_ = shot_span(i)
        pl, d = PLACE[i - 1], b_ - a + 0.25
        if pl == "stadium":
            put("crowd bed", crowd_bed(d, r, voices=18) * np.clip(np.minimum(np.arange(ns(d)) / ns(0.15), (ns(d) - np.arange(ns(d))) / ns(0.15)), 0, 1)[None, :], a, 2 if i not in (17,) else -4, note=f"shot {i}")
        elif pl == "village":
            x = G.breeze(d, r, level=0.8) + 0.5 * G.water_bed(d, r, close=0.3) if hasattr(G, "water_bed") else G.breeze(d, r)
            put("village air + fjord", x, a, -2, note=f"shot {i}")
            for k in range(int(d / 1.8)): put("gull", gull(r), a + 0.4 + k * 1.8 + r.uniform(0, 0.6), -16, r.uniform(-0.7, 0.7))
        elif pl == "clinic":
            put("room tone", st(lp(colored(ns(d), r, 1.0), 700) * 0.12), a, -6, note=f"shot {i}")
        elif pl == "stage":
            put("hall crowd", crowd_bed(d, r, voices=12), a, -3)
        else:
            put("press murmur", crowd_bed(d, r, voices=8), a, -9)
    # ---- hook
    put("confetti pop", mx(G.whoosh(0.3, r, peak=0.01, f_lo=2000, f_hi=6000, tail=0.1), ball_kick(r) * 0.4), 0.02, -6)
    put("cheer", cheer(3.4, r, 40), 0.0, -4, note="Iceland celebrate")
    put("flash shing", G.whoosh(0.5, r, peak=0.25, f_lo=1500, f_hi=7000, tail=0.15, air=0.4), EV["flash"] - 0.25, -6)
    # ---- village
    put("baa", baa(r), 4.25, -6, 0.4); put("baa", baa(r), 6.2, -8, -0.5)
    put("crowd waves 'hey'", cheer(1.6, r, 14, kids=True), EV["pop330"] - 0.05, -10)
    put("city rumble", st(lp(colored(ns(1.4), r, 2.0), 180) * np.clip(np.arange(ns(1.4)) / ns(1.0), 0, 1) * 1.5), EV["city0"], -4)
    put("city whoosh", G.whoosh(1.1, r, peak=0.85, f_lo=200, f_hi=1500, tail=0.3), EV["city0"], -6)
    put("city thud", boom(0.9, 1.2), EV["city1"] + 0.02, -6)
    put("villagers gasp", cheer(0.9, r, 10) * 0.6, EV["city0"] + 0.35, -14)
    # ---- qualified / crane-out
    put("confetti pop", G.whoosh(0.3, r, peak=0.01, f_lo=2000, f_hi=6000, tail=0.1), 9.18, -8)
    put("cheer", cheer(5.2, r, 36), 9.0, -6)
    put("crane whoosh", G.whoosh(1.4, r, peak=0.6, f_lo=300, f_hi=1800, tail=0.4), EV["smallest"] - 0.1, -8)
    # ---- coaches / mirror
    put("mirror shimmer", sparkle_sfx(r), EV["partTime"] + 0.05, -12, 0.3)
    put("glide whoosh", G.whoosh(0.7, r, peak=0.35), EV["partTime"] - 0.4, -14)
    # ---- clinic drill
    put("drill", drill(r, 2.2), 16.7, -17, 0.2, "drill in the patient's mouth")
    for k in range(3): put("drill burst", drill(r, 0.3, 1.15), EV["fixing"] + k * 0.33, -14, 0.2)
    put("patient 'aah'", G.whoa(r) * 0.5 if hasattr(G, "whoa") else np.zeros(10), 17.1, -14, -0.2)
    # ---- keeper
    put("ball kick", ball_kick(r), 18.95, -6, 0.3); put("ball whoosh", G.whoosh(0.6, r, peak=0.5, f_lo=600, f_hi=2600, tail=0.1), 19.0, -10)
    put("glove slap", glove_slap(r), EV["save"], -4); put("dive thud", body_thud(r), EV["save"] + 0.35, -8)
    put("crowd 'ooh'", cheer(1.5, r, 16), EV["save"] + 0.05, -10)
    put("director shimmer", sparkle_sfx(r), EV["director"] + 0.05, -12, 0.3)
    # ---- Eurovision
    put("hall applause", G.applause(3.0, r, people=40), 21.3, -12)
    put("glitter", sparkle_sfx(r, 10), EV["eurovision"], -10)
    # ---- nobody expected: crickets + a yawn
    put("crickets", G.crickets(1.7, r) if hasattr(G, "crickets") else np.zeros(10), 24.2, -10)
    # ---- group games
    for tb in (EV["oneAll1"] - 0.05, EV["oneAll2"] - 0.05):
        put("board blip", I.glock(F(88), 0.6, r, 0.5) + I.glock(F(93), 0.5, r, 0.5) * 0.7, tb, -8)
        put("crowd 'meh' murmur", crowd_bed(1.2, r, voices=10), tb + 0.1, -10)
    # ---- Austria winner
    put("whistle", ref_whistle(r, 0.3, trill=False), 30.85, -16, 0.6)
    put("ball kick", ball_kick(r), 32.15, -2, 0.2); put("ball whoosh", G.whoosh(0.4, r, peak=0.25, f_lo=600, f_hi=3000, tail=0.1), 32.17, -8)
    put("net swish", net_swish(r), EV["winner"], -2)
    put("keeper dive thud", body_thud(r), 32.62, -6)
    put("roar", cheer(3.6, r, 50), EV["winner"] + 0.05, -1, note="the last-minute winner")
    put("final whistle", ref_whistle(r, 0.9), 33.75, -10, 0.4)
    put("cheer", cheer(2.4, r, 30), 34.1, -6)
    # ---- England
    put("cash register", cash_register(r), EV["millionaire"], -6, 0.2)
    put("superstar sparkles", sparkle_sfx(r, 10), EV["superstars"], -8)
    put("penalty whistle", ref_whistle(r, 0.35, trill=False), 38.85, -12, 0.5)
    put("run-up steps", sum_steps(r, 38.95, 39.42, 0.16), 0.0, -12)
    put("ball kick", ball_kick(r), 39.48, -2); put("ball whoosh", G.whoosh(0.35, r, peak=0.2, f_lo=700, f_hi=3200, tail=0.08), 39.5, -8)
    put("net swish", net_swish(r), EV["engGoal"], -3); put("keeper dive thud", body_thud(r), 39.82, -6)
    put("England fans cheer", cheer(2.0, r, 26), EV["engGoal"] + 0.05, -6)
    put("ball kick", ball_kick(r), 41.34, -2); put("net swish", net_swish(r), EV["iceGoal1"], -2)
    put("roar", cheer(2.8, r, 50), EV["iceGoal1"] + 0.04, -2, note="equaliser")
    put("ball kick", ball_kick(r), 43.55, -2); put("net swish", net_swish(r), EV["iceGoal2"], -2)
    put("roar", cheer(3.4, r, 54), EV["iceGoal2"] + 0.04, -1, note="2-1")
    put("board blip", I.glock(F(88), 0.7, r, 0.6) + I.glock(F(95), 0.6, r, 0.6), EV["twoOne"] - 0.06, -7)
    # ---- commentator
    put("desk bang", body_thud(r), EV["lostMind"] - 0.02, -6); put("paper rustle", paper_rustle(r, 1.4), EV["lostMind"], -10)
    put("crowd roar", cheer(4.0, r, 40), 46.0, -8)
    # ---- village watching
    put("TV crowd", hp(lp(crowd_bed(2.6, r, voices=12), 3000), 300), 51.2, -14)
    put("villagers cheer", cheer(1.8, r, 26, kids=True), 52.85, -8)
    put("baa", baa(r), 52.4, -10, 0.5)
    put("crane whoosh", G.whoosh(1.0, r, peak=0.5), EV["wholeCountry"] - 0.45, -14)
    # ---- thunderclap
    put("crowd hush", crowd_bed(1.5, r, voices=20) * np.linspace(1, 0.1, ns(1.5))[None, :], 53.9, -10)
    put("thunderclap", clap_burst(r, 140), EV["huh"] - 0.01, 2)
    put("HUH", huh_shout(r, 48), EV["huh"] + 0.01, 0)
    put("clap boom", boom(1.0, 1.4), EV["huh"], -4)
    # ---- press room
    for tf in (57.85, 58.3, 58.55, 59.05, 59.4): put("shutter + flash", shutter(r), tf, -8, r.uniform(-0.6, 0.6))
    put("chair scrape", chair_scrape(r), EV["resigned"], -10)
    put("footsteps", sum_steps(r, 58.95, 59.9, 0.45, hard=False), 0.0, -12)
    # ---- newspaper
    put("paper spin whoosh", G.whoosh(1.1, r, peak=0.9, f_lo=500, f_hi=3500, tail=0.15, air=0.3), EV["paper0"], -4)
    put("paper rustle", paper_rustle(r, 0.9), EV["paper0"], -10)
    put("paper slap", glove_slap(r), EV["paper1"] - 0.02, -6)
    put("dentist ding shimmer", sparkle_sfx(r), EV["dentistPhoto"] + 0.05, -12)
    # ---- France
    put("French roar", cheer(2.6, r, 40), 64.5, -6)
    put("final whistle", ref_whistle(r, 0.9), 66.1, -12, -0.4)
    # ---- parade + bells
    put("parade cheer", cheer(3.6, r, 40, kids=True), 67.2, -6)
    put("confetti pops", G.whoosh(0.3, r, peak=0.01, f_lo=2000, f_hi=6000, tail=0.1), EV["heroes"] - 0.2, -6)
    for k, f in enumerate([523.25, 392.0, 440.0, 329.63, 523.25, 392.0]): put("church bell", bell(r, f), 67.3 + k * 0.38, -16, 0.5)
    put("baa", baa(r), 68.6, -10, -0.5)
    # ---- back to work
    put("drill", drill(r, 0.85), 69.15, -17, 0.2)
    put("wink shimmer", sparkle_sfx(r), EV["backToWork"] + 0.05, -10)
    # ---- whooshes on the bigger camera moves
    for tw in (0.6, 4.8, 7.45, 11.0, 17.7, 22.6, 46.9, 60.95, 62.9, 67.75, 69.7):
        put("glide whoosh", G.whoosh(0.75, r, peak=0.38, f_lo=300, f_hi=1700, tail=0.3), tw - 0.38, -16)
    return out, rows

def sum_steps(r, t0, t1, every, hard=True):
    out = np.zeros((2, N)); t = t0; k = 0
    while t < t1:
        x = G.stroll_step(r) if hasattr(G, "stroll_step") and not hard else ball_kick(r) * 0.25
        place(out, pan(x, 0.1 * (-1) ** k), t, 0.8); t += every; k += 1
    return out

# ================================================================ mix
def speech_spans(words, merge=0.3):
    sp = []
    for w in words:
        s, e = float(w["s"]), float(w["e"])
        if sp and s - sp[-1][1] < merge: sp[-1][1] = max(sp[-1][1], e)
        else: sp.append([s, e])
    return sp

def duck_db(spans, depth=-3.0, pre=0.08, post=0.12, att=0.07, rel=0.45):
    ctrl = 1000; nc = int(DUR * ctrl) + 2
    va = np.zeros(nc)
    for s, e in spans: va[max(0, int((s - pre) * ctrl)): int((e + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    env = np.zeros(nc); e = 0.0
    for i in range(nc):
        e += (va[i] - e) * (ka if va[i] > e else kr); env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth * env)

MUSIC_LU = -10.0      # music relative to the voice (standard "+3 dB music": the old bed was -13)
SFX_LU = -13.0        # sfx stem relative to the voice: the old -7 standard bed, "-6 dB" for this house mix
TARGET_LUFS = -15.0

def main():
    t0 = time.time()
    words = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))
    x, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav"))
    assert sr == SR, sr
    v1 = x[0] if x.shape[0] == 1 else x.mean(0)
    vv = np.zeros(N); vv[: min(N, len(v1))] = v1[:N]
    v = st(vv)
    v_ref = integrated(v)
    log(f"voice {v_ref:.2f} LUFS")
    b = build_score()
    m = render_score(b)
    log("score rendered", f"{lufs(m):.2f}")
    m = m * dbg(duck_db(speech_spans(words)))[None, :]
    m *= dbg(v_ref + MUSIC_LU - lufs(m))
    # the thunderclap moment: music drops right out under "Huh" (the crowd carries it); fade the very end
    s, s_rows = build_sfx(v_ref)
    log("sfx rendered", f"{lufs(s):.2f}")
    s *= dbg(v_ref + SFX_LU - lufs(s))
    end = ns(DUR - 0.25)
    for y_ in (m, s): y_[:, end:] *= np.linspace(1, 0, N - end)[None, :]
    mix0 = v + m + s
    Gm = TARGET_LUFS - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(Gm))
        L = lufs(y)
        if abs(L - TARGET_LUFS) < 0.03: break
        Gm += TARGET_LUFS - L
    y = fades(y, 0.0, 0.03)
    write_wav(os.path.join(HERE, "mix.wav"), y)
    write_wav(os.path.join(HERE, "stem_voice.wav"), v * dbg(Gm)); write_wav(os.path.join(HERE, "stem_music.wav"), m * dbg(Gm)); write_wav(os.path.join(HERE, "stem_sfx.wav"), s * dbg(Gm))
    I_, TP, LR = lufs(y), true_peak(y), lra(y)
    log(f"mix: {I_:.2f} LUFS, TP {TP:.2f} dBTP, LRA {LR:.1f}, master gain {Gm:+.2f} dB, max GR {-20 * np.log10(g3.min()):.2f} dB")
    eb = ffmpeg_ebur(os.path.join(HERE, "mix.wav"))
    with open(os.path.join(HERE, "cues.md"), "w", encoding="utf-8") as f:
        f.write(f"# Iceland short: sound cues\n\nMix: {I_:.2f} LUFS integrated, true peak {TP:.2f} dBTP, LRA {LR:.1f} LU, {DUR:.3f} s, 48 kHz stereo.\n")
        f.write(f"Voice unchanged (gain only, master {Gm:+.2f} dB). Music {MUSIC_LU} LU vs voice, ducked -3 dB under speech. SFX {SFX_LU} LU vs voice.\n\n## Score\n")
        for t, w in sorted(b.cues): f.write(f"- {t:6.2f} s  {w}\n")
        f.write("\n## SFX events\n")
        for t, name, g, note in sorted(s_rows, key=lambda r_: r_[0]): f.write(f"- {t:6.2f} s  {name} ({g:+.0f} dB){'  ' + note if note else ''}\n")
        f.write("\n## ffmpeg ebur128\n```\n" + eb + "\n```\n")
    log(f"done in {time.time() - t0:.0f} s")

if __name__ == "__main__":
    main()
