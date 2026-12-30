# Sound effects for the ice-oranges short, script v2 (oranges-short/voice/script_v2_elevenlabs.txt).
# Every effect is synthesised here with numpy/scipy (no downloads, no samples, no licence to credit); most generators
# are the ones of the first oranges mix (iceland-short/audio/oranges_audio.py), cut down to the few story moments the
# v2 cue list (cues_v2.md, CUES in mix_v2.py) uses. No voices and no vocal sounds of any kind.
#
# Each file is a 48 kHz stereo 24-bit WAV in sfx_v2/, normalised so its loudest 400 ms (momentary loudness, BS.1770)
# reads REF_LUFS; mix_v2.py sets the level of each cue relative to the voice. SYNC is the point inside the file
# (seconds) that lands on the cue's word; everything before it is lead-in.
# Strong effects (fire, the sprinkler bursts, the pump, the ice crack, the opening) get a little stereo width, as
# Rick's effect bursts are the only wide moments of his otherwise mono mix (P128, P144); the others stay centred.
#
# usage: python3 make_sfx.py            (writes every missing or stale file)
#        python3 make_sfx.py --force    (rewrites all)
import os, sys, json, hashlib
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.normpath(os.path.join(HERE, "..", "..", "iceland-short", "audio")))  # shared DSP kit
from dsp import SR, ns, tt, rng, pan, place, fades, dbg, hp, lp, bp, colored, modal, smooth_noise, widen, momentary_max, write_wav  # noqa: E402
import sfx_gen as G  # noqa: E402

OUT = os.path.join(HERE, "sfx_v2")
REF_LUFS = -20.0


def place_m(buf, x, t):
    i = ns(t); a, b = max(0, i), min(len(buf), i + len(x))
    if b > a: buf[a:b] += x[a - i: b - i]


def stereo(x, r, width=0.0, ms=9.0):
    """mono -> stereo: centred (width 0) or decorrelated by short complementary delays (width up to 1)"""
    return np.stack([x, x]) if width <= 0 else widen(x, r, ms, width)


# ---------------------------------------------------------------- building blocks (from oranges_audio.py)
def ting(r, f=3136, dur=0.8):
    """a small glassy ting"""
    return fades(modal(dur, [(f, 1.0, 0.25), (f * 2.76, 0.35, 0.08), (f * 5.4, 0.12, 0.04)], r) * 0.3, 0.001, 0.05)


def ice_crackle(dur, r, peak=0.5, width=0.3, rate=60, tink=0.1, hi=(3200, 6500)):
    """ice forming: a fine crisp crackle of tiny fractures with the odd glassy tinkle, densest around `peak` (fraction)"""
    n = ns(dur); y = np.zeros(n); tm = 0.0
    while tm < dur:
        if r.random() < np.exp(-0.5 * ((tm / dur - peak) / width) ** 2):
            L = ns(r.uniform(0.0008, 0.004)); place_m(y, r.standard_normal(L) * np.exp(-np.arange(L) / (L * 0.25)) * r.uniform(0.15, 1.0) ** 2, tm)
            if r.random() < tink: place_m(y, ting(r, r.uniform(*hi)) * r.uniform(0.3, 0.8), tm)
        tm += r.exponential(1 / rate)
    return fades(bp(y, 1500, 12000), 0.01, 0.05)


def tick_train(dur, r, rate):
    """one impact sprinkler: its arm knocking round through the stream, a soft 'tk-chh' a few times a second"""
    n = ns(dur); y = np.zeros(n); tm = r.uniform(0, 1 / rate)
    while tm < dur:
        c = tt(0.06)
        x = np.sin(2 * np.pi * r.uniform(1900, 2600) * c + r.uniform(0, 6.3)) * np.exp(-c / 0.003) * 0.5 + r.standard_normal(len(c)) * np.exp(-c / 0.001) * 0.5
        x += r.standard_normal(len(c)) * np.clip(c / 0.006, 0, 1) * np.exp(-c / 0.025) * 0.25
        place_m(y, x * r.uniform(0.75, 1.0), tm); tm += r.uniform(0.93, 1.07) / rate
    return bp(y, 900, 9000)


def sprinklers(dur, r, near=0.5, heads=2):
    """impact sprinklers: the spray hissing on the leaves and each head's soft rhythmic tick (stereo by nature)"""
    n = ns(dur); out = np.zeros((2, n))
    for ch in range(2): out[ch] = bp(colored(n, r, 0.3), 1000, 9000) * (0.8 + 0.2 * smooth_noise(n, r, 0.4)) * 0.2
    for h in range(heads):
        out += pan(tick_train(dur, r, r.uniform(3.6, 5.0)) * (1.0, 0.55)[h % 2] * (0.45 + 0.55 * near), r.uniform(-0.4, 0.4))
    return lp(out, 1800 + 7000 * near)


def fire(dur, r, ember=1.0):
    """a barrel fire: a soft low flame roar, a steady crackle of burning wood and the odd louder snap"""
    n = ns(dur)
    roar = bp(colored(n, r, 1.0), 140, 800) * (0.75 + 0.25 * smooth_noise(n, r, 1.5)) * 0.22 * (0.4 + 0.6 * ember)
    cr = np.zeros(n); rate = 16 * ember; tm = r.exponential(1 / rate)
    while tm < dur:
        L = ns(r.uniform(0.003, 0.02)); a = min(1.0, 0.08 + r.pareto(3.0) * 0.12)
        place_m(cr, r.standard_normal(L) * np.exp(-np.arange(L) / (L * 0.15)) * a, tm); tm += r.exponential(1 / rate)
    for _ in range(int(dur * 0.8 * ember)):
        place_m(cr, modal(0.05, [(r.uniform(900, 2200), 0.6, 0.006)], r) + r.standard_normal(ns(0.05)) * np.exp(-tt(0.05) / 0.002) * 0.8, r.uniform(0, dur))
    return roar + bp(cr, 800, 10000) * 0.9 * (0.5 + 0.5 * ember)


def fwump(r):
    """a fire barrel catching: a soft 'fwump' of flame, a quick low whoosh with a little thump under it"""
    t = tt(0.8)
    y = G.whoosh(0.8, r, peak=0.05, f_lo=180, f_hi=750, width=1.0, tail=0.2, air=0.08)
    y += np.sin(2 * np.pi * np.cumsum(150 + 60 * np.exp(-t / 0.03)) / SR) * np.clip(t / 0.02, 0, 1) * np.exp(-t / 0.08) * 0.25
    return fades(y, 0.002, 0.1)


def spray_burst(r, dur=0.95):
    """the sprinklers bursting on: a few spits of air out of the heads, then the spray's 'PSSHH' (peak at 0.14-0.17 s)"""
    n = ns(dur); t = tt(dur); out = np.zeros((2, n))
    for ch in range(2):
        sp = np.zeros(n)
        for d, a in ((0.0, 0.5), (0.06, 0.7), (0.11, 0.6)):
            c = tt(0.04); place_m(sp, r.standard_normal(len(c)) * np.exp(-c / 0.01) * a, d + r.uniform(0, 0.01))
        env = np.clip((t - 0.14) / 0.03, 0, 1) * (0.35 + 0.65 * np.exp(-np.maximum(t - 0.17, 0) / 0.22))
        out[ch] = bp(sp, 500, 5000) * 0.6 + bp(colored(n, r, 0.3), 900, 10000) * env * 0.45
    return fades(out, 0.002, 0.35)


RUN = 11.5  # firings a second: a little single-cylinder pump engine


def putt(r, k=1.0, cough=False):
    """one firing of the pump engine: a dull exhaust 'puh' with a short knock of the block (a cough: louder, ragged)"""
    d = 0.16 if cough else 0.1; t = tt(d)
    body = np.sin(2 * np.pi * np.cumsum(160 + 70 * np.exp(-t / 0.006)) / SR) * np.exp(-t / 0.02) * 0.5
    exh = bp(r.standard_normal(len(t)), 200, 2500 if cough else 1600) * np.exp(-t / (0.04 if cough else 0.011)) * (1.0 if cough else 0.65)
    knock = hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.0015) * 0.1
    return fades((body + exh + knock) * k, 0.0005, 0.02)


def chug(dur, r, rate=RUN):
    """the engine running steadily"""
    y = np.zeros(ns(dur + 0.2)); tm = 0.0
    while tm < dur: place_m(y, putt(r, r.uniform(0.85, 1.0)), tm); tm += r.uniform(0.95, 1.05) / rate
    return y[: ns(dur)] + bp(colored(ns(dur), r, 0.5), 250, 2200) * 0.05


def clank(r, k=1.0):
    """the pump's crank handle: a ringing steel clank with a ratchet click"""
    t = tt(0.5)
    y = modal(0.5, [(r.uniform(560, 640), 0.7, 0.07), (r.uniform(1400, 1550), 0.6, 0.05), (r.uniform(2300, 2500), 0.4, 0.03), (3900, 0.2, 0.015)], r)
    y += bp(r.standard_normal(len(t)), 400, 6000) * np.exp(-t / 0.004) * 0.8
    return fades(y * k, 0.0005, 0.08)


def crack(r):
    """a sharp crisp 'krk' of fractures racing through an ice shell, with a short glassy ring"""
    out = np.zeros(ns(0.7))
    for i in range(8):
        tm = 0.0 if i == 0 else i * 0.005 + abs(r.normal(0, 0.012))
        x = modal(0.06, [(r.uniform(1600, 3600), 1.0, 0.005), (r.uniform(3800, 7500), 0.6, 0.0025)], r) + r.standard_normal(ns(0.06)) * np.exp(-tt(0.06) / 0.0012)
        place_m(out, x * (1.0 if i == 0 else r.uniform(0.3, 0.75)), tm)
    out = hp(out, 900)
    place_m(out, modal(0.6, [(2870, 0.18, 0.1), (4630, 0.12, 0.07), (6950, 0.06, 0.04)], r), 0.002)
    return fades(out, 0.0003, 0.1)


def shards(r, dur=1.1):
    """the broken shell falling away: shards tinkling off the orange, then landing softly on the dirt"""
    out = np.zeros(ns(dur))
    for _ in range(5): place_m(out, G.clink(r, r.uniform(2800, 6000), 0.08, 0.7) * r.uniform(0.2, 0.5), r.uniform(0.0, 0.35))
    for _ in range(4):
        c = tt(0.05); place_m(out, bp(r.standard_normal(len(c)), 400, 3000) * np.exp(-c / 0.006) * r.uniform(0.2, 0.45) + G.clink(r, r.uniform(2000, 4000), 0.05, 0.5) * 0.15, r.uniform(0.5, 0.95))
    return fades(out, 0.001, 0.05)


def crinkle(r, dur=0.6):
    """a crisp packet torn open and crinkled"""
    n = ns(dur); y = np.zeros(n); env = np.sin(np.pi * tt(dur) / dur) ** 0.5 * (0.6 + 0.4 * np.abs(smooth_noise(n, r, 8)))
    tm = 0.0
    while tm < dur:
        L = ns(r.uniform(0.001, 0.005)); place_m(y, r.standard_normal(L) * np.exp(-np.arange(L) / (L * 0.3)) * r.uniform(0.2, 1.0) * env[min(ns(tm), n - 1)], tm)
        tm += r.exponential(1 / 220)
    return fades(bp(y, 1800, 11000) * 0.8, 0.005, 0.05)


def swell(r, dur=1.5, peak=0.38, f=196.0):
    """a warm 'whoom': a soft swell of a round low chord and breath up to `peak`, then glowing away"""
    t = tt(dur); env = np.where(t < peak, np.sin(np.pi / 2 * np.clip(t / peak, 0, 1)) ** 2, np.exp(-(t - peak) / 0.4))
    y = np.zeros(len(t))
    for m, g in ((1.0, 1.0), (1.5, 0.5), (2.0, 0.35)):
        ph = 2 * np.pi * np.cumsum(f * m * (1 + 0.03 * np.clip(t / peak, 0, 1)) * (1 + 0.003 * np.sin(2 * np.pi * 5 * t))) / SR
        y += sum(np.sin(h * ph) / h ** 1.6 for h in range(1, 6)) * g
    return fades((lp(y, 1600) * 0.24 + bp(colored(len(t), r, 0.5), 250, 2500) * 0.2) * env, 0.01, 0.1)


def warmer_click(r):
    """flexing the little metal disc in a hand warmer: a bright 'tick' as it gives, then the 'clack' as it snaps"""
    out = np.zeros(ns(0.25))
    for d, f, a in ((0.0, 3600, 0.55), (0.075, 2500, 1.0)):
        c = tt(0.05); place_m(out, (modal(0.05, [(f, 0.5, 0.005), (f * 1.83, 0.25, 0.003)], r) + r.standard_normal(len(c)) * np.exp(-c / 0.0008) * 0.5) * a, d)
    return fades(hp(out, 800) * 3, 0.0003, 0.03)


def knock(r, f0=420.0, k=1.0):
    """a knuckle on something frozen hard: a short dull 'tok' with a woody-icy ring"""
    t = tt(0.18)
    y = modal(0.18, [(f0 * r.uniform(0.97, 1.03), 1.0, 0.018), (f0 * 2.31, 0.45, 0.010), (f0 * 4.1, 0.25, 0.006), (f0 * 7.3, 0.12, 0.003)], r)
    y += bp(r.standard_normal(len(t)), 800, 5000) * np.exp(-t / 0.0015) * 0.5
    return fades(y * k, 0.0003, 0.04)


def crunch(r, dur=0.45):
    """a bite through a frozen shell: a dense burst of brittle ice fractures, short and dry (no mouth sounds)"""
    n = ns(dur); y = np.zeros(n); tm = 0.0
    env = lambda u: np.exp(-u / 0.12) * np.clip(u / 0.004, 0, 1)
    while tm < dur * 0.8:
        L = ns(r.uniform(0.001, 0.006)); a = env(tm) * r.uniform(0.3, 1.0)
        place_m(y, r.standard_normal(L) * np.exp(-np.arange(L) / (L * 0.2)) * a, tm)
        if r.random() < 0.08: place_m(y, modal(0.05, [(r.uniform(1800, 4200), 0.5 * a, 0.006)], r), tm)
        tm += r.exponential(1 / 900)
    return fades(bp(y, 700, 9000), 0.0005, 0.06)


# ---------------------------------------------------------------- the v2 effects
# SYNC: the point inside each file (s) that lands on its cue word; sfx_<name>(r) -> (2, n) stereo array
SYNC = {"hook_ice": 2.9, "fire_catch": 0.0, "sprinkler_burst": 0.15, "ice_glaze": 0.4, "crisp_packet": 0.04, "pump_choke": 1.1,
        "pump_catch": 0.0, "ice_crack": 0.0, "frozen_knock": 0.0, "freeze_crackle": 0.15, "heat_swell": 0.5, "warmer_click": 0.02,
        "crystal_crackle": 0.1, "ice_crunch": 0.0, "fire_warm": 0.1}


def sfx_hook_ice(r):
    """opening: the sprinklers' spray on the trees, ice glazing over and a few tiny glints on 'ice' (sync 2.9 s)"""
    S, dur = SYNC["hook_ice"], 3.9; n = ns(dur); t = tt(dur)
    spray = sprinklers(dur, r, near=0.35, heads=2) * (0.55 + 0.45 * np.clip(t / S, 0, 1))[None, :]
    spray *= np.clip(1 - (t - S - 0.3) / 0.7, 0, 1)[None, :] ** 1.5
    cr = ice_crackle(1.3, r, peak=0.55, width=0.3, rate=80, tink=0.06)
    out = spray * 0.55
    place(out, stereo(cr, r, 0.5) * 0.9, S - 0.75)
    for k, f in enumerate((4186, 5274, 4699)):
        place(out, stereo(ting(r, f * r.uniform(0.995, 1.005)), r, 0.4) * (1.0 - 0.2 * k), S + 0.02 + 0.11 * k + r.uniform(0, 0.02))
    return fades(out[:, :n], 0.15, 0.2)


def sfx_fire_catch(r):
    """a fire barrel catching (fwump) and its flames crackling on for two seconds"""
    dur = 2.6; n = ns(dur); t = tt(dur)
    out = stereo(fwump(r), r, 0.6) * 1.0
    out = np.pad(out, ((0, 0), (0, n - out.shape[1])))
    f = np.stack([fire(dur, r, 0.9), fire(dur, r, 0.9)]) * (np.clip((t - 0.05) / 0.25, 0, 1) * np.clip(1 - (t - 1.4) / 1.2, 0, 1))[None, :]
    return fades(out + f * 0.6, 0.002, 0.2)


def sfx_sprinkler_burst(r):
    """the sprinklers bursting on (PSSHH on the sync, 0.15 s in) and spraying on, fading out over two seconds"""
    dur = 2.9; n = ns(dur); t = tt(dur)
    out = np.pad(spray_burst(r), ((0, 0), (0, n - ns(0.95))))
    run = sprinklers(dur, r, near=0.5, heads=2) * (np.clip((t - 0.2) / 0.3, 0, 1) * np.clip(1 - (t - 1.0) / 1.9, 0, 1) ** 1.3)[None, :]
    return fades(out + run * 0.7, 0.002, 0.2)


def sfx_ice_glaze(r):
    """ice glazing over the orange: a fine crackle with a tinkle or two, densest on the sync"""
    return stereo(ice_crackle(1.4, r, peak=0.3, width=0.25, rate=70, tink=0.1), r, 0.2)


def sfx_crisp_packet(r):
    """a crisp packet torn open"""
    return stereo(crinkle(r, 0.6), r, 0.2)


def sfx_pump_choke(r):
    """the pump engine chugging, then sputtering, coughing and dying on the sync (1.1 s in)"""
    S = SYNC["pump_choke"]; out = np.zeros(ns(S + 1.1))
    c = chug(S, r) * np.clip(tt(S) / 0.35, 0, 1); place_m(out, c, 0.0)
    for d, a in ((0.0, 1.0), (0.085, 0.5), (0.21, 1.25), (0.27, 0.4), (0.4, 0.9), (0.58, 1.15), (0.8, 0.25)):
        place_m(out, putt(r, a, cough=a > 1.1), S - 0.05 + d)
    return stereo(out, r, 0.5)


def sfx_pump_catch(r):
    """two clanks of the crank handle, then the engine catches (0.35 s) and chugs on, fading under the next line"""
    out = np.zeros(ns(2.4))
    place_m(out, clank(r), 0.0); place_m(out, clank(r, 0.8), 0.17)
    for d, a in ((0.35, 1.2), (0.5, 0.7), (0.6, 1.0), (0.67, 0.85), (0.73, 0.9)): place_m(out, putt(r, a), d)
    c = chug(1.6, r); place_m(out, c * np.clip(1 - tt(1.6) / 1.6, 0, 1) ** 1.2, 0.8)
    return stereo(out, r, 0.2)


def sfx_ice_crack(r):
    """he cracks the ice shell: a crisp crack on the sync and the shards falling away"""
    out = np.zeros(ns(1.3)); place_m(out, crack(r), 0.0); place_m(out, shards(r) * 0.55, 0.06)
    return stereo(out, r, 0.6)


def sfx_frozen_knock(r):
    """frozen solid: two dull knocks on a rock-hard orange"""
    out = np.zeros(ns(0.5)); place_m(out, knock(r, 430), 0.0); place_m(out, knock(r, 445, 0.8), 0.16)
    return stereo(out, r, 0.0)


def sfx_freeze_crackle(r):
    """water freezing on the orange: a fine, slow crackle"""
    return stereo(ice_crackle(1.5, r, peak=0.4, width=0.4, rate=35, tink=0.06), r, 0.2)


def sfx_heat_swell(r):
    """a warm, soft 'whoom' swelling up to the sync ('heat', 0.5 s in) and glowing away"""
    return stereo(swell(r, 1.6, SYNC["heat_swell"], 196.0), r, 0.0)


def sfx_warmer_click(r):
    """the hand warmer's metal disc clicked: tick-clack"""
    return stereo(warmer_click(r), r, 0.0)


def sfx_crystal_crackle(r):
    """the liquid crystallising: a quick dense crackle"""
    return stereo(ice_crackle(1.2, r, peak=0.35, width=0.3, rate=110, tink=0.08, hi=(3500, 7500)), r, 0.2)


def sfx_ice_crunch(r):
    """a bite through a frozen orange: one brittle crunch"""
    return stereo(crunch(r), r, 0.15)


def sfx_fire_warm(r):
    """a barrel fire, close and calm, crackling under the last words (fades in and out)"""
    dur = 2.6; t = tt(dur)
    f = np.stack([fire(dur, r, 0.8), fire(dur, r, 0.8)]) * (np.clip(t / 0.35, 0, 1) * np.clip(1 - (t - 1.8) / 0.8, 0, 1))[None, :]
    return f


SFX = {name: globals()["sfx_" + name] for name in SYNC}
# mid/side width of the finished file (1 = as generated): the noise beds come out fully decorrelated, so they are
# narrowed until a strong effect's side channel sits about 7-10 dB under its mid and a tail about 12 dB under
WIDTH = {"hook_ice": 0.45, "fire_catch": 0.5, "sprinkler_burst": 0.35, "fire_warm": 0.25}


def ms_width(x, w):
    m, sd = (x[0] + x[1]) / 2, (x[0] - x[1]) / 2 * w
    return np.stack([m + sd, m - sd])


def describe(name):
    return " ".join((SFX[name].__doc__ or name).split())


def render(name):
    """-> stereo float array, normalised so its loudest 400 ms reads REF_LUFS"""
    seed = int(hashlib.md5(name.encode()).hexdigest()[:8], 16)
    x = hp(np.asarray(SFX[name](rng(seed)), float), 100, order=4)  # no sub boom: the low band belongs to the bed (P130)
    x = ms_width(x, WIDTH.get(name, 1.0))
    x *= dbg(REF_LUFS - momentary_max(x))
    pk = np.abs(x).max()
    if pk > dbg(-1.0): x *= dbg(-1.0) / pk
    return x


def path(name):
    return os.path.join(OUT, f"{name}.wav")


def ensure(force=False, quiet=False):
    """write the WAVs that are missing, or all of them when this script changed since they were made"""
    os.makedirs(OUT, exist_ok=True)
    stamp = os.path.join(OUT, ".stamp")
    ver = hashlib.md5(open(__file__, "rb").read()).hexdigest()
    stale = force or not os.path.exists(stamp) or open(stamp).read() != ver
    for name in SFX:
        if stale or not os.path.exists(path(name)):
            x = render(name); write_wav(path(name), x)
            if not quiet: print(f"  sfx_v2/{name}.wav  {x.shape[1] / SR:.2f} s, sync {SYNC[name]:.2f} s  ({describe(name)})")
    if stale: open(stamp, "w").write(ver)


def main():
    ensure(force="--force" in sys.argv)


if __name__ == "__main__":
    main()
