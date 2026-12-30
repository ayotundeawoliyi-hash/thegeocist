"""The ninja short, shot by shot (SHOTS.md), timed to the Puck voice. Writes $KIT/cards/anim_s<i>.json (the moving cast of
each shot) and $KIT/shots.json (scene, frames, camera start/end) for film.js, and $KIT/events.json (cup clinks, the roof fall).
Every figure is alive: irregular blinks, head turns with a reason, walk cycles when they move, hops, lip flap on the
shogun's line from the voice, drooping and toppling when they doze, and the roof fall.
    python3 plan.py KIT VOICE.wav"""
import json, math, os, sys, wave, random
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../chars'))
import rig
from rig import P, keys, ARM
from acting import *
from PIL import Image
KIT, WAV = sys.argv[1].rstrip("/") + "/", sys.argv[2]; FPS = 30; TAIL = 8
HT = {"ninja": 1.62, "ninja2": 1.5, "shogun": 1.78, "guard": 1.85, "guard2": 1.8, "guard3": 1.82, "servant": 1.58, "servant2": 1.52, "official": 1.7, "official2": 1.62, "official3": 1.72}
geo = {}
def dims(cid):
    if cid not in geo:
        im = Image.open(KIT + f"cards/{cid}.png"); bb = im.getbbox(); geo[cid] = (HT[cid] * im.height / (bb[3] - bb[1]), bb[3] / im.height)
    return geo[cid]
w = wave.open(WAV); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
if w.getnchannels() == 2: a = a[::2]
env = np.array([np.sqrt(np.mean(a[int(i * sr / FPS):int((i + 1) * sr / FPS)] ** 2) + 1) for i in range(int(len(a) / sr * FPS))]); env /= np.percentile(env, 95)
have = lambda n: os.path.exists(KIT + f"cards/{n}.png")
step = lambda *ks: (lambda t: [v for (a, v) in ks if a <= t][-1])
smooth = lambda u: u * u * (3 - 2 * u)

def blinks(t1, seed):
    r = random.Random(seed); out, t = [], r.uniform(0.3, 1.6)
    while t < t1:
        out.append(t); t += 0.3 if r.random() < 0.15 else r.uniform(1.8, 4.0)
    return out

def keyed(keys, t, ease="smooth"):
    """piecewise value from [(t, v, mode)]: mode of the segment's end key: smooth / fall (gravity) / lin / hold"""
    if t <= keys[0][0]: return keys[0][1]
    for (t0, v0, *_), (t1, v1, *m) in zip(keys, keys[1:]):
        if t0 <= t < t1:
            u = (t - t0) / (t1 - t0); md = m[0] if m else ease
            if md == "fall": u = u * u
            elif md == "hold": u = 0
            elif md == "smooth": u = smooth(u)
            return v0 + (v1 - v0) * u
    return keys[-1][1]

def card(cid, n, pos=(0, 0, 0), face=None, turn=None, pose=None, talk=None, vt0=None, path=None, walk=False, ykeys=None, rkeys=None,
         hops=(), seed=0, hide=(), droop=0, shiver=None, flip=None, scale=1.0, flat=False, snore=None, sag=None, act=None, res=0.8, idle=True):
    """one figure over n frames (shot-local time t = f / 30). face(t) -> '', 'blink', 'm_shock', ... ; turn(t) -> -1/0/1;
    pose(t) -> '' or a pose prefix (fan1, th, x, wk...). path [(t, x, z)]; ykeys / rkeys [(t, value, mode)] for height and lean.
    snore=(t0) from then on the eyes stay shut and the mouth opens and shuts slowly (talk_blink / blink)."""
    face = face or step((0, "")); turn = turn or step((0, 0)); h, sole = dims(cid); h *= scale
    if act: h, sole = rig.dims(cid, h, sole)
    trs = None
    urls, idx, P, xf, fl = [], [], [], [], []
    bl = blinks(n / FPS, seed); prev, take = None, -99
    for f in range(n):
        t = f / FPS; fc, tr = face(t), turn(t); ps = pose(t) if pose else ""
        if (fc, tr, ps) != prev: take = f if prev else -99
        prev = (fc, tr, ps)
        x, y, z = pos; moving = False
        if path:
            k = [q for q in path if q[0] <= t]; k1 = [q for q in path if q[0] > t]
            if k and k1:
                a0, b0 = k[-1], k1[0]; u = (t - a0[0]) / (b0[0] - a0[0]); us = smooth(u) if len(path) == 2 else u
                x, z = a0[1] + (b0[1] - a0[1]) * us, a0[2] + (b0[2] - a0[2]) * us; moving = (a0[1], a0[2]) != (b0[1], b0[2])
            else: _, x, z = (k[-1] if k else path[0])
        if walk and moving and have(f"{cid}_wk1"): ps = f"wk{(f // 4) % 4}"
        tk = talk and any(a <= t < b for a, b in talk); v = fc
        if tk:
            e = env[min(len(env) - 1, int((vt0 + t) * FPS))] if vt0 is not None else 0.4 + 0.6 * abs(math.sin(t * 13 + math.sin(t * 5)))
            m = "talk2" if e > 0.62 else ("talk" if e > 0.22 else "")
            v = m if fc == "" else fc
        if snore is not None and t >= snore: v = "talk_blink" if int((t - snore) / 0.8) % 2 == 0 else "blink"
        blink = any(b <= t < b + 3 / FPS for b in bl) or (0 <= f - take < 2 and take > 0)
        if blink and v in ("", "talk", "talk2"): v = "talk_blink" if v.startswith("talk") else "blink"
        tn = {0: "", -1: "l", 1: "r"}.get(tr, "")
        cands = ["_".join(q for q in (cid, ps, v, tn) if q), "_".join(q for q in (cid, ps, v) if q), "_".join(q for q in (cid, ps, "blink" if v == "talk_blink" else "") if q),
                 "_".join(q for q in (cid, ps) if q), "_".join(q for q in (cid, v, tn) if q), "_".join(q for q in (cid, v) if q), cid]
        if act:   # the rig: a fresh drawing of the whole body every frame (arms, legs, lean, head, props)
            pz = act(t); cyc = pz.pop("cycle", "walk" if (walk and moving) else None)
            if cyc: pz = getattr(rig, cyc)(pz, f)
            elif idle: pz = rig.breathe(pz, f, seed)
            trs = tr if trs is None else trs + max(-0.34, min(0.34, tr - trs))   # the head turns over 3 frames, not in one
            u_ = rig.frame(cid, pz, v, round(trs, 2), res, kit=KIT)
        else:
            name = next(c for c in cands if have(c)); u_ = f"cards/{name}.png"
        if u_ not in urls: urls.append(u_)
        idx.append(urls.index(u_))
        sx = sy = 1.0; rz = 0.0
        if moving: y += 0.03 * abs(math.sin(math.pi * t * 2.6)); rz += 0.02 * math.sin(math.pi * t * 2.6)
        if ykeys: y = keyed(ykeys, t)
        if rkeys: rz += keyed(rkeys, t)
        if droop:   # dozing: while the eyes are shut he sags and leans, then jolts upright when they open
            dz = sum(1 for g in range(max(0, f - 14), f + 1) if face(g / FPS) == "blink") / 15
            sy -= 0.04 * dz; rz += droop * 0.1 * dz
        if sag: rz += sag[1] * 0.16 * smooth(min(1, max(0, (t - sag[0]) / 0.8)))   # nods off for good: a slow lean
        if shiver and shiver[0] <= t < shiver[1]: x += 0.012 * math.sin(t * 70); sx += 0.02 * math.sin(t * 55)
        for (ht, hh) in hops:   # crouch 3, air 10, land 5
            jf = f - round(ht * FPS)
            if 0 <= jf < 3: q = math.sin(math.pi * jf / 3); sy -= 0.07 * q; sx += 0.05 * q
            elif 3 <= jf < 13: ua = (jf - 3) / 10; y += hh * math.sin(math.pi * ua); sy += 0.05 * (1 - 2 * ua) * (ua < 0.5)
            elif 13 <= jf < 18: q = math.sin(math.pi * (jf - 13) / 5); sy -= 0.08 * q; sx += 0.06 * q
        lie = min(1.0, abs(rz) / 1.5)
        if lie > 0.3: y += 0.2 * lie   # lying on the ground: the body's half-thickness above the floor
        hf = f - take
        if take > 0 and 0 <= hf < 4: q = math.sin(math.pi * hf / 4); sy += 0.03 * q; sx -= 0.02 * q
        elif take > 0 and 4 <= hf < 9: q = math.sin(math.pi * (hf - 4) / 5); sy -= 0.015 * q
        if tk: rz += 0.014 * math.sin(t * 2 * math.pi / 0.9 + seed)
        rz += -0.02 * tr
        if any(a <= t < b for a, b in hide): x += 1000
        P.append([round(x, 4), round(y, 4), round(z, 4)]); xf.append([round(sx, 4), round(sy, 4), round(rz, 4)]); fl.append(1 if (flip and flip(t)) else 0)
    return dict(urls=urls, h=round(h, 4), sole=round(sole, 4), f0=0, idx=idx, pos=P, flip=fl, xf=xf, flat=flat)

def drowsy(seed, t1, jolt=True):
    r = random.Random(seed); t = r.uniform(0, 0.8); out = [(0, "m_happy")]
    while t < t1:
        out.append((t, "blink")); t += r.uniform(0.9, 1.8)
        if jolt and r.random() < 0.5: out.append((t, "m_shock")); t += 0.35
        out.append((t, "m_happy")); t += r.uniform(0.8, 1.6)
    return step(*out)

GWT = {"guard": 156, "guard2": 140, "guard3": 170}
def spear_smear(cid, tr):
    """ghost copies of the spear where the hand was 1 and 2 frames ago, when it moves fast (P086)"""
    sx, sy = -GWT[cid] / 2 + 4, 140
    def f(t):
        p = tr(t); g = []
        for dt, op in ((1 / 30, 0.38), (2 / 30, 0.18)):
            q = tr(t - dt); ho, hd = q["a1"][1]
            if abs(ho - p["a1"][1][0]) > 20: g.append((sx - ho, sy + hd + 3, q.get("spear", 0), op))
        if g: p = dict(p, spear_ghost=tuple(g))
        return p
    return f

def fan(t): return f"fan{int(t * 6) % 3}" if int(t * 6) % 6 < 3 else "fan1"   # a lazy fan: flick, flick, flick, rest

# ------------------------------------------------------------------ the shots (start times in seconds, from the voice)
CUTS = [0.0, 3.92, 6.62, 9.2, 11.72, 13.4, 14.62, 15.6, 18.12, 20.22, 22.26, 24.56, 25.96, 28.6, 29.94, 32.36, 33.08, 34.5, 36.46,
        40.1, 44.96, 47.62, 51.26, 54.74, 56.8, 59.4, 63.3]
F = [round(c * FPS) for c in CUTS]
shots, events = [], [(20.5, "clink"), (33.66, "clink")]
def shot(i, scene, cards, c0, c1, ease="io", tail=TAIL):
    f0, f1 = F[i], F[i + 1]
    for c in cards: c["f0"] = f0
    _fn = KIT + f"cards/anim_s{i}.json"; json.dump(dict(cards=cards), open(_fn + ".tmp", "w")); os.replace(_fn + ".tmp", _fn)   # atomic: a running render never reads half a file
    shots.append(dict(i=i, scene=scene + f"|anim=s{i}", f0=f0, f1=f1, tail=tail if i < len(CUTS) - 2 else 0, c0=c0, c1=c1, ease=ease))
def N(i): return F[i + 1] - F[i] + TAIL
RIDGE = 8.47   # top of the gatehouse ridge tiles (castle_more.ts)
MOON = "moon=-12:44"

# 0 · 0.0-3.92 "The two best ninjas in Japan never attacked before three in the morning."  The camera rises up the gate to
#     the two partners on the ridge against the moon; they glance at each other, the red one turns to us with a smirk.
n = N(0); shot(0, f"castle|night=1|{MOON}", [
    card("ninja", n, (-0.55, RIDGE, -0.6), step((0, ""), (2.75, "m_smirk")), step((0, 0), (1.2, 1), (2.2, 0)), seed=1, res=0.6, act=keys((0, P("ninja", a0="hip", a1="rest", bob=10)), (1.1, P("ninja", a0="hip", a1="rest", bob=10)), (1.3, P("ninja", a0="hip", a1="point", bob=6, lean=-4), "back"), (2.3, P("ninja", a0="hip", a1="point", bob=6, lean=-4)), (2.6, P("ninja", a0="hip", a1="hip", bob=8, head=(6, 0, 0)), "back"))),
    card("ninja2", n, (0.55, RIDGE, -0.6), step((0, ""), (2.9, "m_happy")), step((0, 0), (1.3, -1), (2.5, 0)), hops=[(3.1, 0.2)], seed=2, res=0.6, act=keys((0, P("ninja2", **dict(SNEAK, bob=30))), (1.2, P("ninja2", **dict(SNEAK, bob=30))), (1.45, P("ninja2", **dict(SNEAK, bob=30), head=(0, 0, 10)), "snap"), (1.6, P("ninja2", **dict(SNEAK, bob=30))), (1.75, P("ninja2", **dict(SNEAK, bob=30), head=(0, 0, 10)), "snap"), (1.9, P("ninja2", **dict(SNEAK, bob=30))), (3.0, P("ninja2", a0="hip", a1="sneak", bob=32)), (3.12, P("ninja2", a0="up", a1="up", bob=-6), "snap"), (3.5, P("ninja2", a0="wave", a1="rest"), "back")))],
    [0.5, 6.9, 9.6, 0, 8.7, -0.6, 44], [0.3, 8.6, 5.6, 0, 9.15, -0.6, 42])

# 1 · 3.92-6.62 "You see, the shogun had the toughest guards in the country."  The hall by day: push past three stern guards
#     to the shogun fanning himself on his seat.
n = N(1); shot(1, "hall", [
    card("guard", n, (-0.78, 0, -8.0), step((0, "m_angry")), step((0, 0), (1.4, 1), (2.2, 0)), seed=11, act=spear_stamp("guard", 1.4)),
    card("guard2", n, (0.78, 0, -8.2), step((0, "m_angry")), step((0, 0), (1.0, -1), (1.9, 0)), seed=12, act=spear_stamp("guard2", 0.9)),
    card("guard3", n, (0.85, 0, -10.2), step((0, "m_smirk")), seed=13, act=keys((0, P("guard3", a0="hip")), (0.6, P("guard3", a0="hip", head=(4, 0, 0))), (1.4, P("guard3", a0="hip", head=(-3, 0, 0))))),
    card("shogun", n, (0, 0.36, -12.0), step((0, "m_smirk")), pose=fan, seed=14, act=fanning)],
    [0.5, 1.4, -2.6, 0, 1.5, -10.5, 44], [0.12, 1.5, -5.4, 0, 1.55, -11.8, 40])

# 2 · 6.62-9.2 "At midnight, the first ninja slipped over the wall"  On the wall top, a hop, and the drop into the courtyard.
n = N(2); shot(2, f"castle|night=1|{MOON}", [
    card("ninja", n, (-5.2, 0, 0.9), step((0, ""), (1.9, "m_smirk")), step((0, 0), (0.5, 1), (1.2, 0)), seed=21, res=0.8, act=keys((0, P("ninja", **dict(SNEAK, bob=30))), (0.9, P("ninja", **dict(SNEAK, bob=30), head=(5, 0, 4))), (1.0, P("ninja", a0=((40, 40), (60, 90)), a1=((40, 40), (60, 90)), bob=40, lean=-6)), (1.06, P("ninja", a0="up", a1="up", bob=-10, feet=((-10, 30), (10, 20))), "snap"), (1.5, P("ninja", a0="flailA", a1="up", feet=((-14, 34), (12, 24)))), (1.58, P("ninja", a0="brace", a1="out", bob=50, lean=-8, feet=((-34, 0), (34, 0))), "snap"), (1.95, P("ninja", a0="brace", a1="out", bob=46, lean=-6)), (2.3, P("ninja", a0="hip", a1="rest", head=(6, 0, 0)), "back")),
         path=[(0, -9.3, 0.15), (1.0, -9.5, 0.15), (1.55, -9.55, 1.9)], ykeys=[(0, 4.95), (1.0, 4.95, "hold"), (1.15, 5.2, "smooth"), (1.55, 0.0, "fall")],
         hops=[(1.58, 0.0)])],
    [-10.8, 5.0, 9.0, -9.4, 4.7, 0.3, 40], [-10.0, 1.5, 8.0, -9.5, 1.2, 1.9, 42])

# 3 · 9.2-11.72 "and a spear missed his nose by an inch."  Close on his face; a guard's spear slides in from the right and
#     stops at his nose; his eyes go wide, he hops back. The guard scowls.
SNEAK = dict(a0="sneak", a1="sneak", bob=14, lean=-4)
n = N(3); shot(3, f"castle|night=1|{MOON}", [
    card("ninja", n, (-9.55, 0, 1.9), step((0, ""), (0.55, "m_shock"), (1.9, "m_worried")), step((0, 0), (0.45, 1)), seed=31, hops=[(0.75, 0.18)], res=1.2,
         act=keys((0, P("ninja", **SNEAK)), (0.5, P("ninja", **SNEAK, head=(4, 0, 0))),
                  (0.6, P("ninja", a0="up", a1="flailA", bob=-6, lean=-16, head=(-10, 0, -6), feet=((-10, 0), (14, 12))), "snap"),   # the flinch
                  (0.72, P("ninja", a0="up", a1="up", bob=26, lean=-8, feet=((-22, 0), (22, 0)))),                                  # crouch for the hop
                  (0.8, P("ninja", a0="up", a1="up", bob=-8, lean=-10, feet=((-8, 26), (10, 18))), "snap"),
                  (1.25, P("ninja", a0="up", a1="up", lean=-5, head=(-4, 0, 0)), "back"),
                  (1.9, P("ninja", a0="wave", a1="wave", lean=-4, head=(3, 0, 0))),                                                 # hands up: easy, easy
                  (2.6, P("ninja", a0="shrug", a1="wave", lean=-3, head=(-3, 0, 2))))),
    card("guard", n, (-3.9, 0, 1.15), step((0, "m_angry")), path=[(0, -7.97, 1.97), (0.3, -8.07, 1.97), (0.42, -8.3, 1.97), (2.6, -8.3, 1.97)], seed=32, res=1.2,
         act=spear_smear("guard", keys(
             (0, P("guard", a1=((40, -60), (40, -150)), spear=-76, grip=260, bob=10, lean=6, feet=((10, 0), (-10, 0)))),
             (0.3, P("guard", a1=((30, -70), (10, -170)), spear=-76, grip=260, bob=18, lean=10, feet=((16, 0), (-14, 0)))),              # wind up
             (0.4, P("guard", a1=((70, -120), (130, -205)), spear=-76, grip=260, bob=8, lean=-8, feet=((-36, 0), (10, 0))), "snap"),                  # the thrust: 3 frames
             (0.6, P("guard", a1=((70, -118), (128, -203)), spear=-76, grip=260, bob=8, lean=-6, feet=((-36, 0), (10, 0))), "out"),
             (1.7, P("guard", a1=((70, -116), (127, -201)), spear=-76, grip=260, bob=6, lean=-6, head=(5, 0, 0), feet=((-36, 0), (10, 0)))),
             (2.6, P("guard", a1=((66, -110), (120, -192)), spear=-77, grip=260, bob=6, lean=-5, head=(2, 0, 0), feet=((-30, 0), (10, 0))))))) ],
    [-8.95, 1.5, 6.9, -9.0, 1.35, 1.9, 40], [-9.0, 1.48, 6.3, -9.0, 1.35, 1.9, 38])

# 4 · 11.72-13.4 "At one o'clock, his partner tried."  Low glide along the wall: the green ninja tiptoes along its foot.
n = N(4); shot(4, f"castle|night=1|{MOON}", [
    card("ninja2", n, (0, 0, 1.0), step((0, "m_worried")), step((0, 1), (0.9, 0), (1.3, 1)), seed=41, walk=True, res=0.8, act=lambda t: P("ninja2", **SNEAK, cycle="tiptoe"), path=[(0, -10.6, 2.4), (1.8, -9.2, 2.45)])],
    [-12.2, 0.7, 6.6, -10.6, 0.9, 2.4, 40], [-10.6, 0.7, 6.4, -9.4, 0.9, 2.4, 40])

# 5 · 13.4-14.62 "Caught. A guard grabbed his ankle."  A guard lunges from behind the stone lantern; the ninja leaps in shock.
n = N(5); shot(5, f"castle|night=1|{MOON}", [
    card("ninja2", n, (-9.1, 0, 2.45), step((0, "m_worried"), (0.12, "m_shock")), step((0, 1), (0.1, -1)), seed=51, hops=[(0.15, 0.35), (0.95, 0.12)], res=0.9, act=keys((0, P("ninja2", **SNEAK, cycle="tiptoe")), (0.1, P("ninja2", **SNEAK, cycle="tiptoe")), (0.14, P("ninja2", a0="up", a1="flailA", feet=((-10, 0), (20, 56)), lean=-12, head=(-10, 0, -8)), "snap"), (0.6, P("ninja2", a0="flailA", a1="up", feet=((-10, 0), (20, 50)), lean=-8)), (0.95, P("ninja2", a0="flailB", a1="flailA", feet=((-10, 0), (26, 60)), lean=-14, head=(-6, 0, -6)), "snap"), (1.2, P("ninja2", a0="up", a1="flailB", feet=((-10, 0), (20, 48)), lean=-10)))),
    card("guard2", n, (-0.7, 0, 1.3), step((0, "m_angry"), (0.14, "m_smirk")), pose=step((0, "th")), path=[(0, -7.85, 2.85), (0.12, -8.35, 2.7)], seed=52, flip=step((0, 1)), res=0.9, act=keys((0, P("guard2", spear="off", a0="reach", a1="reach", bob=50, lean=12, feet=((-40, 0), (14, 0)))), (0.12, P("guard2", spear="off", a0=((60, 80), (110, 150)), a1=((56, 70), (104, 140)), bob=90, lean=22, feet=((-50, 0), (14, 0))), "snap"), (0.95, P("guard2", spear="off", a0=((60, 76), (100, 146)), a1=((56, 66), (96, 136)), bob=86, lean=18, head=(6, 0, 0), feet=((-50, 0), (14, 0))), "snap"), (1.2, P("guard2", spear="off", a0=((60, 80), (110, 150)), a1=((56, 70), (104, 140)), bob=90, lean=22, feet=((-50, 0), (14, 0))))))],
    [-8.75, 0.6, 6.3, -8.72, 0.8, 2.55, 44], [-8.78, 0.7, 5.9, -8.72, 0.85, 2.55, 42])

# 6 · 14.62-15.6  The jail: the green ninja sulks behind the bars, the guard grins in front of the door.
def jail_ninja(t):
    grip = dict(a0=((62, -20), (92, -96)), a1=((62, -20), (92, -96)))
    if t < 0.5:
        p = P("ninja2", **grip, lean=-4, bob=5 * abs(math.sin(t * 38)), head=(0, 0, -4)); p["shift"] = 9 * math.sin(t * 38); return p   # rattles the bars
    return keys((0.5, P("ninja2", **grip, lean=-4, head=(0, 0, -4))), (0.75, P("ninja2", a0="hug", a1="hug", head=(-6, 0, 7), bob=8), "back"))(t)   # gives up: arms crossed, sulking
def jail_guard(t):
    return P("guard2", a0=((66, -6), (98 + 14 * math.sin(t * 17), -64)), spear=-6, lean=4 - 3 * abs(math.sin(t * 9)), head=(-10, 0, -5 + 4 * abs(math.sin(t * 18))))   # laughs and wags a finger at him
n = N(6); shot(6, "prison", [
    card("ninja2", n, (0.68, 0, -1.72), step((0, "talk2"), (0.5, "m_angry")), step((0, 0), (0.55, 1)), seed=61, res=0.8, act=jail_ninja),
    card("guard2", n, (-0.22, 0, -0.95), step((0, "m_smirk"), (0.25, "m_happy")), step((0, 1)), seed=62, res=0.8, act=jail_guard)],
    [0.28, 1.55, 1.65, 0.3, 1.12, -1.6, 40], [0.32, 1.52, 1.2, 0.34, 1.12, -1.6, 40])

# 7 · 15.6-18.12 "The shogun laughed. 'Nobody gets past my men.'"  He throws his head back laughing, then says his line,
#     fan pointing (lip sync from the voice).
V0 = CUTS[7]; n = N(7); shot(7, "hall", [
    card("shogun", n, (0, 0.36, -12.0), step((0, "talk_blink"), (0.12, "blink"), (0.2, "talk_blink"), (0.3, "blink"), (0.38, "talk_blink"), (0.5, "blink"), (0.58, "talk_blink"), (0.7, "blink"), (0.78, "talk_blink"), (0.9, "blink"), (1.1, ""), (2.2, "m_smirk")), step((0, 0), (1.15, -1), (1.9, 0)), talk=[(1.15, 2.15)], vt0=V0, seed=71, res=1.1, act=lambda t: (dict(P("shogun", a0="belly", a1="fan", head=(-25, 0, -8), lean=-5, bob=7 * abs(math.sin(t * 22))), fan=10) if t < 1.05 else dict(P("shogun", a0="hip", a1=((74, -8 + 6 * math.sin(t * 9)), (168, -36 + 10 * math.sin(t * 9))), lean=2, head=(3, 0, 0)), fan=-60 + 10 * math.sin(t * 9))),
         pose=step((0, "fan1"), (1.15, "fan2")), hops=[(0.2, 0.08), (0.55, 0.06)], rkeys=[(0, 0), (0.25, -0.06), (0.9, -0.06), (1.1, 0)])],
    [0, 1.5, -8.6, 0, 1.55, -12.4, 34], [0, 1.52, -9.6, 0, 1.6, -12.4, 32])

# 8 · 18.12-20.22 "He doubled the guards"  Pull back: the three guards become six, popping in two by two.
n = N(8); G6 = [("guard", -0.45, -8.0, 0), ("guard2", 0.45, -8.2, 0), ("guard3", 1.05, -10.2, 0), ("guard", -1.05, -10.0, 0.55), ("guard3", -0.85, -6.3, 0.95), ("guard2", 0.85, -6.4, 0.95)]
shot(8, "hall", [card(c, n, (x, 0, z), step((0, "m_angry")), step((0, 0), (0.9 + j * 0.15, 1 if x < 0 else -1), (1.5, 0)), seed=80 + j,
                      hide=[(0, t0)] if t0 else (), hops=[(t0, 0.25)] if t0 else (), res=0.7, act=spear_stamp(c, (t0 or 0.2) + 0.25)) for j, (c, x, z, t0) in enumerate(G6)]
     + [card("shogun", n, (0, 0.36, -12.0), step((0, "m_smirk")), pose=step((0, "nf")), seed=89, act=keys((0, P("shogun", fan="off", a0="hip", a1="hip")), (1.0, P("shogun", fan="off", a0="hip", a1="hip", head=(0, 0, 6))), (1.2, P("shogun", fan="off", a0="hip", a1="hip")), (1.4, P("shogun", fan="off", a0="hip", a1="hip", head=(0, 0, 6))), (1.6, P("shogun", fan="off", a0="hip", a1="hip"))))],
    [0, 1.6, -5.3, 0, 1.4, -10.5, 40], [0, 1.75, -2.4, 0, 1.35, -9.5, 48])

# 9 · 20.22-22.26 "and gave every one of them a cup of strong green tea."  Track down the line: servants walk with trays,
#     each guard's eyes pop wide awake (cup clink at 20.5).
n = N(9); shot(9, "hall", [
    card("servant", n, (-0.4, 0, -6.6), step((0, "m_happy")), step((0, -1)), walk=True, path=[(0, -0.35, -5.6), (2.0, -0.4, -8.6)], seed=91, act=lambda t: P("servant")),
    card("servant2", n, (0.4, 0, -8.6), step((0, "m_happy")), step((0, 1)), walk=True, path=[(0, 0.4, -7.4), (2.0, 0.42, -10.0)], seed=92, act=lambda t: P("servant2")),
    card("guard3", n, (-1.0, 0, -6.0), step((0, "m_angry"), (0.28, "m_shock"), (0.9, "m_angry")), pose=step((0, ""), (0.28, "th")), hops=[(0.28, 0.2)], seed=93, act=keys((0, P("guard3", a0="sip", cup=0)), (0.26, P("guard3", a0="sip", cup=0)), (0.31, P("guard3", a0=((80, -10), (130, -60)), cup=0, spear=-20, head=(0, 0, -6)), "snap"), (0.9, P("guard3", a0=((60, 10), (100, -40)), cup=0, spear=-6), "back"))),
    card("guard2", n, (1.0, 0, -6.1), step((0, "m_angry"), (0.7, "m_shock"), (1.3, "m_angry")), hops=[(0.7, 0.2)], seed=94, act=keys((0, P("guard2", a0="sip", cup=0)), (0.68, P("guard2", a0="sip", cup=0)), (0.73, P("guard2", a0=((80, -10), (130, -60)), cup=0, spear=20, head=(0, 0, -6)), "snap"), (1.3, P("guard2", a0=((60, 10), (100, -40)), cup=0, spear=4), "back"))),
    card("guard", n, (-1.0, 0, -8.0), step((0, "m_angry"), (1.15, "m_shock")), hops=[(1.15, 0.22)], seed=95, act=keys((0, P("guard", a0="sip", cup=0)), (1.13, P("guard", a0="sip", cup=0)), (1.18, P("guard", a0=((80, -10), (130, -60)), cup=0, spear=-20, head=(0, 0, -6)), "snap"), (1.7, P("guard", a0=((60, 10), (100, -40)), cup=0, spear=-6), "back"))),
    card("guard2", n, (1.0, 0, -8.2), step((0, "m_angry"), (1.55, "m_shock")), hops=[(1.55, 0.2)], seed=96, act=keys((0, P("guard2", a0="sip", cup=0)), (1.53, P("guard2", a0="sip", cup=0)), (1.58, P("guard2", a0=((80, -10), (130, -60)), cup=0, spear=20, head=(0, 0, -6)), "snap"), (2.1, P("guard2", a0=((60, 10), (100, -40)), cup=0, spear=4), "back")))],
    [-1.6, 1.55, -2.6, -0.3, 1.35, -6.8, 44], [-1.7, 1.55, -4.6, -0.2, 1.35, -9.2, 44])

# 10 · 22.26-24.56 "They even tried together, in broad daylight."  Sunny gate, wide: both ninjas in black tiptoe across
#      the open grass in plain view.
def beckon(t): return {**SNEAK, "a1": ((80, -20), (128 + 22 * math.sin(t * 16), -92 + 14 * math.sin(t * 16)))}   # turns back: come on, hurry
n = N(10); shot(10, "castle", [
    card("ninja", n, (0, 0, 0), step((0, "m_smirk"), (0.85, "m_angry"), (1.6, "m_smirk")), step((0, 1), (0.8, -1), (1.6, 1)), walk=True, path=[(0, -3.4, 12.9), (2.4, -1.2, 12.0)], seed=101, res=0.6,
         act=lambda t, k=keys((0, P("ninja", **SNEAK, cycle="tiptoe")), (0.75, P("ninja", **SNEAK, cycle="tiptoe")), (0.9, P("ninja", **beckon(0.9), cycle="tiptoe"), "snap"), (1.5, P("ninja", **beckon(1.5), cycle="tiptoe")), (1.7, P("ninja", **SNEAK, cycle="tiptoe"), "back")):
             k(t) | ({"a1": beckon(t)["a1"]} if 0.9 <= t < 1.5 else {})),
    card("ninja2", n, (0, 0, 0), step((0, "m_worried")), step((0, 1), (1.4, 0)), walk=True, path=[(0, -4.0, 13.4), (2.4, -1.9, 12.5)], seed=102, res=0.6,
         act=lambda t: P("ninja2", **SNEAK, cycle="tiptoe", head=(0, 0, 10 * max(0.0, math.sin((t - 1.0) * 14)) if 1.0 < t < 1.45 else 0)))],   # nods fast: yes, yes
    [0.6, 1.6, 18.2, -3.0, 1.2, 10.5, 42], [0.2, 1.55, 17.4, -2.4, 1.2, 10.0, 42])

# 11 · 24.56-25.96 "They didn't reach the gate."  Six guards with spears block the gate and stare; the ninjas freeze.
n = N(11); G6d = [("guard", -2.1, 2.4), ("guard3", -1.25, 2.1), ("guard2", -0.4, 2.3), ("guard", 0.45, 2.1), ("guard3", 1.3, 2.3), ("guard2", 2.15, 2.1)]
def gate_guard(c, j):
    sp = -28 if j % 2 else 28; arm = ((50, 30), (70, 0)); lt = -3 if j % 2 else 3; cd = dict(a0="cupdown", cup=0)
    return keys((0, P(c, spear=0, **cd)), (0.15 + 0.05 * j, P(c, spear=0, **cd)), (0.24 + 0.05 * j, P(c, spear=sp, a1=arm, lean=lt, **cd), "snap"),
                (0.7, P(c, spear=sp * 0.86, a1=arm, **cd), "back"), (0.98, P(c, spear=sp * 0.86, a1=arm, a0="sip", cup=0, head=(0, 0, -3))), (1.4, P(c, spear=sp * 0.86, a1=arm, a0="sip", cup=0, head=(0, 0, -3))))
shot(11, "castle", [card(c, n, (x, 0, z), step((0, "m_angry" if j % 2 else "m_smirk"), (0.95, "blink")), step((0, 0)), seed=110 + j, res=0.5, act=gate_guard(c, j)) for j, (c, x, z) in enumerate(G6d)] + [
    card("ninja", n, (0, 0, 0), step((0, "m_shock"), (0.5, "m_worried")), seed=118, res=0.6, walk=True, path=[(0, -0.62, 5.6), (0.85, -0.62, 5.6), (1.4, -0.7, 6.05)],
         act=keys((0, P("ninja", **SNEAK, feet=((-20, 44), (20, 0)), cycle=None)), (0.08, P("ninja", a0="up", a1="up", feet=((-20, 44), (20, 0)), lean=-6, head=(-6, 0, -6), cycle=None), "snap"),
                  (0.8, P("ninja", a0="wave", a1="wave", feet=((-20, 8), (20, 0)), lean=-3, cycle=None)), (0.86, P("ninja", a0="sneak", a1="sneak", bob=10, lean=4, cycle="tiptoe")), (1.4, P("ninja", a0="sneak", a1="sneak", bob=10, lean=4, cycle="tiptoe")))),
    card("ninja2", n, (0, 0, 0), step((0, "m_shock"), (0.6, "m_worried")), seed=119, hops=[(0.05, 0.1)], res=0.6, walk=True, path=[(0, 0.62, 5.7), (0.9, 0.62, 5.7), (1.4, 0.7, 6.1)],
         act=keys((0, P("ninja2", **SNEAK, feet=((20, 0), (30, 50)), cycle=None)), (0.1, P("ninja2", a0="up", a1="flailA", feet=((20, 0), (30, 50)), lean=-8, head=(-8, 0, -6), cycle=None), "snap"),
                  (0.85, P("ninja2", a0="wave", a1="wave", feet=((20, 0), (30, 10)), lean=-4, cycle=None)), (0.91, P("ninja2", a0="sneak", a1="sneak", bob=10, lean=4, cycle="tiptoe")), (1.4, P("ninja2", a0="sneak", a1="sneak", bob=10, lean=4, cycle="tiptoe"))))],
    [0.25, 1.55, 10.8, 0, 1.25, 2.5, 42], [0.12, 1.55, 10.0, 0, 1.25, 2.5, 40])

# 12 · 25.96-28.6 "So the two of them just sat on the roof... and waited."  Night ridge, slow push; bored, blinking, clouds go by.
CHIN = ((50, 30), (-30, -64)); FISTS = dict(a0=((46, 38), (-28, -62)), a1=((46, 38), (-28, -62)))
def roof_red(t):
    tap = (-20, 10 * max(0.0, math.sin(t * 15))) if t < 1.25 else (-20, 0)
    return keys((0, P("ninja", a0="hip", a1=CHIN, bob=40, lean=-6, head=(8, 0, 4), feet=(tap, (20, 0)))), (1.25, P("ninja", a0="hip", a1=CHIN, bob=40, lean=-6, head=(8, 0, 4), feet=(tap, (20, 0)))),
                (1.5, P("ninja", a0=((80, -90), (120, -210)), a1=((80, -90), (120, -210)), bob=24, lean=4, head=(-10, 0, -8)), "back"), (2.05, P("ninja", a0=((80, -90), (122, -206)), a1=((80, -90), (122, -206)), bob=26, lean=4, head=(-10, 0, -8))),
                (2.35, P("ninja", a0="hip", a1=CHIN, bob=40, lean=-6, head=(8, 0, 4)), "back"))(t)
def roof_green(t):
    sink = 16 * smooth(min(1.0, t / 1.55)) if t < 1.6 else 0
    return keys((0, P("ninja2", **FISTS, bob=44, head=(-6, 0, 6))), (1.6, P("ninja2", **FISTS, bob=44, head=(-6, 0, 6))), (1.68, P("ninja2", a0="up", a1="flailA", bob=36, head=(0, 0, -8), lean=-6), "snap"),
                (2.1, P("ninja2", a0="hug", a1="hug", bob=44, head=(-6, 0, 4)), "back"))(t) | ({"head": (-6, 0, 6 + sink), "lean": 4 * sink / 16} if t < 1.6 else {})
n = N(12); shot(12, f"castle|night=1|{MOON}", [
    card("ninja", n, (-0.5, RIDGE, -0.6), step((0, "m_worried"), (1.3, "talk_blink"), (2.1, "m_worried")), step((0, 0), (2.3, 1)), seed=121, rkeys=[(0, 0.04)], res=0.7, act=roof_red),
    card("ninja2", n, (0.5, RIDGE, -0.6), step((0, "m_worried"), (0.6, "blink"), (1.62, "m_shock"), (2.0, "m_worried")), step((0, 0), (1.9, -1), (2.3, 1)), seed=122, rkeys=[(0, -0.05)], hops=[(1.6, 0.08)], res=0.7, act=roof_green)],
    [3.6, 8.9, 5.0, 0, 9.0, -0.6, 38], [2.6, 8.9, 4.2, 0, 9.05, -0.6, 36])

# 13 · 28.6-29.94 "Two o'clock. Nothing."  From the ridge down: the guards below stand wide awake; the ninjas peer over.
n = N(13); G5 = [("guard", -1.25, 3.0), ("guard2", -0.42, 3.4), ("guard3", 0.42, 3.1), ("guard", 1.25, 3.5)]
shot(13, f"castle|night=1|{MOON}", [card(c, n, (x, 0, z), step((0, "m_angry")), step((0, 0), (0.4 + j * 0.2, 1 if j % 2 else -1)), seed=130 + j, res=0.5, act=spear_stamp(c, 0.3 + j * 0.25) if j % 2 else (lambda t, c=c: P(c, a0="hip"))) for j, (c, x, z) in enumerate(G5)] + [
    card("ninja", n, (-0.45, 6.55, 1.75), step((0, "m_worried")), step((0, 0), (0.6, -1)), seed=136, res=0.6, act=lambda t: P("ninja", a0="grab", a1="grab", bob=50, lean=-4, head=(-6, 0, 10 + 3 * math.sin(t * 3)))),
    card("ninja2", n, (0.45, 6.55, 1.75), step((0, "m_worried"), (0.9, "blink"), (1.05, "m_worried")), step((0, 1)), seed=137, res=0.6, act=lambda t: P("ninja2", a0="grab", a1="grab", bob=54, lean=4, head=(6, 0, 12 + 3 * math.sin(t * 2.6))))],
    [0.6, 1.5, 10.2, 0, 3.6, 2.0, 50], [0.4, 1.6, 9.4, 0, 3.8, 2.0, 50])

# 14 · 29.94-32.36 "Then, at three... a guard's head started to droop."  Close on one guard: lids sag, he nods, the spear tilts.
n = N(14); shot(14, f"castle|night=1|{MOON}", [
    card("guard3", n, (0.4, 0, 2.8), step((0, "m_happy"), (1.15, "blink"), (1.62, "m_shock"), (1.85, "m_happy"), (2.08, "blink")), seed=141, droop=1,
         pose=step((0, ""), (2.3, "x")), sag=(2.1, 1), res=1.0, act=keys((0, P("guard3", a0="hang")), (1.12, P("guard3", a0="hang")), (1.55, P("guard3", a0="hang", spear=-16, head=(-12, 0, 14), lean=4)), (1.62, P("guard3", a0="hip", spear=2, head=(4, 0, -4), lean=-2), "snap"), (2.05, P("guard3", a0="hip")), (2.4, P("guard3", a0="hang", spear=-26, head=(-14, 0, 16), lean=6)))),
    card("guard2", n, (1.45, 0, 3.0), step((0, "m_happy"), (1.0, "blink"), (1.6, "m_happy")), seed=142, droop=-1, res=0.8, act=lambda t: nod("guard2", t, 1, P("guard2", a0="hang")))],
    [0.35, 1.55, 6.8, 0.3, 1.55, 2.8, 34], [0.4, 1.5, 6.0, 0.3, 1.5, 2.8, 32])

# 15 · 32.36-33.08 "Then another."  Pull back: the next guard topples onto the grass, asleep.
n = N(15); shot(15, f"castle|night=1|{MOON}|spears=1.15:2.5:-2.6:{CUTS[15] + 0.2:.3f}:0.75", [
    card("guard3", n, (0.4, 0, 2.8), step((0, "blink")), pose=step((0, "x")), seed=151, res=0.8, act=lambda t: nod("guard3", t, 2, P("guard3", a0="hang", spear=-24)), rkeys=[(0, 0.16)], snore=0.0),
    card("guard2", n, (1.45, 0, 3.0), step((0, "blink"), (0.12, "m_shock")), seed=152, rkeys=[(0, 0), (0.15, 0), (0.45, -1.5, "fall")], res=0.8, act=keys((0, P("guard2", a0="hang", head=(-10, 0, 12))), (0.13, P("guard2", a0="hang", head=(-10, 0, 12))), (0.2, P("guard2", a0="flailA", a1="flailB", spear="off", head=(6, 0, -6), feet=((-10, 0), (20, 30))), "snap"), (0.45, P("guard2", a0="up", a1="flailA", spear="off", feet=((-20, 10), (30, 40)))), (0.6, P("guard2", a0="out", a1=((70, 30), (130, 80)), spear="off", head=(-10, 0, 6), feet=((-24, 0), (30, 14))), "snap")), snore=0.55)],
    [1.2, 1.5, 6.8, 1.35, 1.1, 2.8, 40], [1.6, 1.6, 7.6, 1.95, 0.85, 2.9, 46])

# 16 · 33.08-34.5 "A teacup tipped over."  A guard dozes on his feet, cup in hand; his fingers go slack, the cup drops,
#      lands with a splash (clink 33.66) and tips, the tea running out in a steaming puddle. The camera tilts down after it.
G16 = (0.9, 0, 3.7); HAND = (0.07, 0.66); LAND = 33.66; REL = LAND - CUTS[16] - (2 * HAND[1] / 9.8) ** 0.5
CUP = (G16[0] + HAND[0] + 0.11, 0.02, G16[2] + 0.12); n = N(16)   # lands a hand-width right of where it fell from, clear of the spear butt
shot(16, f"castle|night=1|{MOON}|cup={CUP[0]:.3f}:{CUP[1]}:{CUP[2]:.3f}:{LAND:.2f}:{HAND[1]}:-0.11", [
    card("guard2", n, G16, step((0, "blink")), seed=161, droop=1, res=0.9,
         act=lambda t: dict(nod("guard2", t, 3, P("guard2", a0="cupdown", cup=0, a1="spear", spear=-6)), cup=0) if t < REL else
             keys((REL, P("guard2", a0="cupdown", a1="spear", spear=-6, head=(-10, 0, 12))), (REL + 0.16, P("guard2", a0="hang", a1="spear", spear=-9, head=(-12, 0, 14), lean=3)))(t))],
    [G16[0] + 0.35, 0.95, G16[2] + 1.7, G16[0] + 0.05, 0.85, G16[2], 34], [G16[0] + 0.38, 0.5, G16[2] + 1.25, G16[0] + 0.1, 0.1, G16[2] + 0.1, 32])

# the sleepers: each ninja is laid flat on the mats, face up, seen from above (dev/shots.ts -> sleepers.ts `lie`), so from
# the high camera he reads as a man asleep on his back on the floor: limbs flopped, chest rising and falling, the mask
# puffing with each snore and cartoon Z z z drifting up from his head. feet = where his soles are (x, z); ry = the way his
# head points (0 = toward the futon, + = toward the chest side); tilt raises the head end onto a cushion.
ZH = {"ninja": 1.31, "ninja2": 1.2, "guard": 1.32, "guard2": 1.32, "guard3": 1.32, "official": 1.3, "official2": 1.3, "official3": 1.3, "servant": 1.25, "servant2": 1.25}   # soles to the middle of the face, metres
def snoring(t0, t1, period=0.8):   # mouth open / shut under the mask, eyes shut
    return [(t0 + k * period, "talk_blink" if k % 2 == 0 else "blink") for k in range(int((t1 - t0) / period) + 1)]
def asleep(cid, n, feet, ry, act, face, seed, tilt=0.0, tk=None, zzz=(), breath=2.6, ph=0.0, y=0.06, **kw):
    c = card(cid, n, (feet[0], 0, feet[1]), face, seed=seed, act=act, res=0.9, **kw)
    for f, q in enumerate(c["xf"]):   # the breath: the chest widens and the body lengthens a touch, slowly
        b_ = math.sin(2 * math.pi * f / FPS / breath + ph); q[0] = round(q[0] * (1 + 0.035 * b_), 4); q[1] = round(q[1] * (1 + 0.012 * b_), 4)
    c["lie"] = dict(ry=ry, tilt=tilt, zh=ZH[cid], zzz=[list(z) for z in zzz], y=y)
    if tk: c["lie"]["tk"] = [round(tk(f / FPS), 4) for f in range(n)]
    return c
RED_FEET, RED_RY, YEL_FEET, YEL_RY = (-0.42, 1.3), 0.0, (-1.52, 1.22), 0.06
def red_pose(**kw): return P("ninja", a1="scratch", a0=((78, 22), (150, 46)), feet=((-26, 0), (40, 24)), **kw)   # one hand behind his head, the other flopped out
def yel_pose(**kw): return P("ninja2", a0="belly", a1=((34, 64), (44, 128)), feet=((-34, 0), (22, 0)), head=(10, 0, 0), **kw)   # a hand on his belly, the other flopped against the chest
SLEEP_SCENE = "bedroom|zab=-0.42:-0.3:0.05:8a2030"   # the cushion he stole from the shogun, under the red one's head

# 17 · 34.5-36.46 "And the ninjas walked right past them."  The gate, wide: the green ninja creeps along the gate roof eave,
#      slips, and falls flat on the grass (the meme sound); nobody wakes. The red one hops down neatly, helps... no, just
#      steps over him; the green one gets up and both stroll between the snoring guards.
T = CUTS[17]; n = N(17); EAVE = (0.5, 6.55, 1.75)
events.append((T + 0.42, "meme"))
sl = [("guard3", -1.65, 1.1, 1.5), ("guard2", 3.0, 2.2, 1.5)]   # clear of the ninjas' paths and of each other
def sleeper(c, r):
    if r: return keys((0, P(c, a0="out", a1=((70, 30), (130, 80)), head=(-10, 0, 6), feet=((-24, 0), (30, 14)), spear="off")))   # sprawled, snoring; his spear lies beside him
    return keys((0, P(c, a1="spear", spear=-24, head=(-14, 0, 14), lean=6, bob=6)))   # asleep on his feet, leaning on the spear
SPLAT = P("ninja2", a0=((90, -10), (172, -42)), a1=((90, -10), (172, -42)), feet=((-52, 10), (52, 10)))
shot(17, f"castle|night=1|{MOON}|spears=-1.3:1.45:3.1416:-1000:0.2;2.6:2.5:0.0:-1000:0.2", [card(c, n, (x, 0, z), step((0, "blink")), seed=170 + j, rkeys=[(0, r)] if r else None, snore=0.0 if r else None, droop=0 if r else 1,
                                        act=sleeper(c, r), res=0.6) for j, (c, x, z, r) in enumerate(sl)] + [
    card("ninja2", n, (0, 0, 0), step((0, "m_worried"), (0.3, "m_shock"), (1.05, "m_worried"), (1.35, "m_smirk")), step((0, -1), (0.3, 0)), seed=178, res=0.7,
         path=[(0, EAVE[0], EAVE[2]), (0.3, EAVE[0] - 0.15, EAVE[2]), (0.75, EAVE[0] - 0.35, EAVE[2] + 0.6), (1.2, EAVE[0] - 0.35, EAVE[2] + 0.6), (2.0, -0.3, 4.8)],
         ykeys=[(0, EAVE[1]), (0.3, EAVE[1], "hold"), (0.36, EAVE[1] + 0.15), (0.75, 0.0, "fall")],
         rkeys=[(0, 0), (0.36, 0), (0.75, 1.5, "fall"), (1.05, 1.5, "hold"), (1.25, 0)], walk=True,
         act=keys((0, P("ninja2", **SNEAK, cycle="tiptoe")), (0.3, P("ninja2", **SNEAK, cycle="tiptoe")),
                  (0.31, P("ninja2", cycle="flail", lean=-10, head=(-10, 0, -4)), "snap"),     # the slip: arms windmill, legs kick
                  (0.74, P("ninja2", cycle="flail", lean=-4)),
                  (0.76, SPLAT, "snap"), (1.05, SPLAT, "hold"),                                  # flat on the grass
                  (1.14, P("ninja2", a0="brace", a1="brace", bob=40, feet=((-30, 0), (30, 0)), head=(-8, 0, 0))),
                  (1.32, P("ninja2", a0="hip", a1="rest"), "back"),
                  (1.4, P("ninja2", a0="hip", a1="rest", cycle="walk")), (2.4, P("ninja2", a0="hip", a1="rest", cycle="walk")))),
    card("ninja", n, (0, 0, 0), step((0, ""), (0.4, "m_shock"), (0.9, "m_smirk")), step((0, 0), (0.45, -1), (1.1, 0)), seed=179, res=0.7,
         path=[(0, EAVE[0] + 0.9, EAVE[2]), (0.85, EAVE[0] + 0.9, EAVE[2]), (1.1, EAVE[0] + 0.7, EAVE[2] + 0.5), (2.0, 0.45, 5.0)],
         ykeys=[(0, EAVE[1]), (0.85, EAVE[1], "hold"), (0.92, EAVE[1] + 0.15), (1.1, 0.0, "fall")], walk=True,
         act=keys((0, P("ninja", a0="hip", a1="rest")), (0.38, P("ninja", a0="hip", a1="rest")),
                  (0.46, P("ninja", a0="wave", a1="wave", lean=4, head=(6, 0, 0), bob=-4), "snap"),   # hands to his head: oh no
                  (0.78, P("ninja", a0="wave", a1="wave", head=(-4, 0, 0))),
                  (0.85, P("ninja", a0=((40, 40), (60, 90)), a1=((40, 40), (60, 90)), bob=34, feet=((-24, 0), (24, 0)), lean=-6)),   # crouch
                  (0.9, P("ninja", a0="up", a1="up", bob=-10, feet=((-10, 30), (10, 20))), "snap"),                                  # leap
                  (1.08, P("ninja", a0="out", a1="out", feet=((-10, 30), (10, 20)))),
                  (1.13, P("ninja", a0="out", a1="out", bob=40, feet=((-30, 0), (30, 0))), "snap"),                                 # land
                  (1.35, P("ninja", cycle="walk"), "back"), (2.4, P("ninja", cycle="walk"))))],
    [0.6, 2.4, 13.5, 0.2, 3.2, 2.2, 46], [0.7, 1.7, 11.0, 0.5, 1.5, 3.4, 46])

# 18 · 36.46-40.1 "So, why does this keep happening? Well, it's called the circadian low."  The hall at 3 AM: glide over
#      officials slumped, servants asleep on the mats, a guard asleep standing.
n = N(18); hs = [("official", -0.75, -6.0, -1.5), ("servant", 0.35, -8.0, 1.5), ("guard", -1.2, -9.4, 0), ("official2", 1.45, -7.2, 0),   # sleepers zigzag, heads out: right / left / right, 2 m apart
                 ("servant2", -0.35, -9.9, -1.5), ("guard3", 1.0, -11.0, 0)]
shot(18, f"hall|night=1|mess=1|warm=1|trays=-0.45:0.32:-7.75:{CUTS[18] + 1.2:.2f}:0.5:0.3;0.2:0.32:-9.65:{CUTS[18] + 2.3:.2f}:1.57:-0.4", [card(c, n, (x, 0, z), drowsy(180 + j, 5) if r == 0 else step((0, "blink")), seed=180 + j, rkeys=[(0, r)] if r else None,
                                     snore=0.0 if r else None, droop=1 if x < 0 else -1, res=0.6, sag=(2.78, 1) if j == 2 else None, act=ASLEEP_LYING(c) if r else (lambda t, c=c, j=j: nod(c, t, j))) for j, (c, x, z, r) in enumerate(hs)],
     [0.0, 2.3, -2.4, 0, 0.3, -8.0, 50], [0.0, 2.1, -3.4, 0, 0.25, -9.4, 50])

# 19 · 40.1-44.96 "Your body runs on a clock. Between two and five in the morning, it hits rock bottom."  The courtyard at
#      night: a watchman walks the line of guards knocking his wooden clappers for the hours; at every knock all their
#      heads sink one notch lower; on "rock bottom" the guard sitting on a garden rock slides off it flat onto the ground.
KN = [1.14, 1.88, 2.32, 2.76]                         # clock / two / five / morning (shot-local)
def notch(t, j): return sum(1 for k in KN if t >= k + 0.06 + 0.03 * j) + max(0.0, min(1.0, (t - 0.0) / 1.1)) * 0.3   # 0..4.3
def drooping(c, j, base):
    def f(t):
        k = notch(t, j); kk = k
        for kt in KN:   # each notch sags in over ~0.25 s instead of jumping
            d = t - (kt + 0.06 + 0.03 * j)
            if 0 <= d < 0.25: kk = k - 1 + (1 - (1 - d / 0.25) ** 2.4)
        return dict(base, head=(-5 * kk, 0, 4.5 * kk), lean=1.6 * kk, spear=base["spear"] if isinstance(base.get("spear"), str) else base.get("spear", 0) - 6 * kk)
    return f
def droop_face(j): return step((0, ""), (KN[0] + 0.1, "m_happy"), (KN[2] + 0.1 + 0.03 * j, "blink"))
RG = (-0.42, 4.8); ROCK = (RG[0] + 0.1, RG[1] - 0.52)   # the rock sits fully behind him; he leans back on it, both feet planted in front
n = N(19); row = [("guard2", 0.0, 4.2), ("guard3", 0.42, 3.6), ("guard", 0.84, 3.0)]   # a line receding to the right
def watch(t):
    clap = 2 if any(k <= t < k + 0.1 for k in KN) else 1
    hit = any(k - 0.02 <= t < k + 0.1 for k in KN); up = any(k - 0.16 <= t < k - 0.02 for k in KN)
    if t > 3.95: return keys((3.95, P("servant", tray="off", a0=((50, 30), (10, 30)), a1=((50, 30), (10, 30)), clap=1)),
                             (4.2, P("servant", tray="off", a0="shrug", a1="shrug", clap=1, head=(-6, 0, 0)), "back"))(t)
    a = ((44, 46), (-30, 34)) if hit else ((60, 30), (40, 8)) if up else ((50, 44), (8, 40))
    return P("servant", tray="off", a0=a, a1=a, clap=clap, cycle="walk" if (t < 3.4 or 3.95 <= t < 4.5) else None)
shot(19, f"castle|night=1|{MOON}|rock={ROCK[0]:.2f}:{ROCK[1]:.2f}:0.36:0.46|spears={RG[0] - 0.32:.2f}:{RG[1] + 0.28:.2f}:3.1416:-1000:0.2", [
    card(c, n, (x, 0, z), droop_face(j), seed=190 + j, droop=1, res=0.6, act=drooping(c, j, P(c, a0="hang", spear=0))) for j, (c, x, z) in enumerate(row)] + [
    card("guard", n, (RG[0], 0, RG[1]), step((0, ""), (KN[0] + 0.1, "m_happy"), (KN[2] + 0.12, "blink"), (3.62, "m_shock"), (4.05, "blink")), seed=194, res=0.7,
         path=[(0, RG[0], RG[1]), (3.6, RG[0], RG[1]), (3.9, RG[0] - 0.12, RG[1] + 0.95)], ykeys=[(0, 0.0), (3.6, 0.0, "hold"), (3.7, 0.1), (3.9, 0.0, "fall")],
         rkeys=[(0, 0), (3.62, 0), (3.95, -1.5, "fall")], snore=4.1,
         act=lambda t: dict(drooping("guard", 3, P("guard", a0=((44, 70), (34, 150)), a1=((40, 60), (40, 124)), spear="off", bob=12, feet=((-22, 0), (24, 0))))(t)) if t < 3.6 else
             keys((3.6, P("guard", a0="flailA", a1="flailB", spear="off", bob=20, feet=((-30, 10), (30, 30)), head=(6, 0, -6)), "snap"),
                  (3.95, P("guard", a0="out", a1=((70, 30), (130, 80)), spear="off", head=(-10, 0, 6), feet=((-24, 0), (30, 14))), "snap"))(t)),
    card("servant", n, (0, 0, 0), step((0, "m_happy"), (3.95, "m_shock"), (4.3, "m_happy")), step((0, 0), (3.95, 1)), seed=195, res=0.7, walk=True,
         path=[(0, 1.0, 3.6), (3.4, 0.95, 4.6), (3.95, 0.95, 4.6), (4.5, 1.05, 4.15)], act=watch)],
    [1.9, 1.45, 9.2, 0.15, 0.8, 4.1, 46], [1.68, 1.38, 8.6, 0.33, 0.75, 4.3, 46])

# 20 · 44.96-47.62 "Your body cools down, your brain slows down"  Close on one guard: he shivers and hugs himself cold,
#      then blinks slower and slower.
def cold_guard(t):
    if t < 1.4:
        d = 14 * math.sin(t * 15)
        p = P("guard2", a0=((46, 62 + d), (-74, 40 + d)), a1=((46, 62 - d), (-74, 40 - d)), spear="off", head=(-4, 0, 4), bob=6)   # rubs his arms
        return __import__("rig").shiver(p, round(t * 30))
    return keys((1.4, P("guard2", a0="hug", a1="hug", spear="off", head=(-4, 0, 4), bob=6)), (1.95, P("guard2", a0="hang", a1="hang", spear="off", head=(-12, 0, 13), lean=4)),
                (2.02, P("guard2", a0="hang", a1="hang", spear="off", head=(2, 0, -4), lean=-1), "snap"), (2.66, P("guard2", a0="hang", a1="hang", spear="off", head=(-14, 0, 17), lean=5)))(t)
n = N(20); shot(20, "hall|night=1", [
    card("guard2", n, (0.0, 0, -8.2), step((0, "m_worried"), (1.45, "blink"), (2.0, "m_shock"), (2.2, "m_happy"), (2.38, "blink")), seed=201, shiver=(0, 1.4), droop=1, hops=[(2.0, 0.04)], res=1.0, act=cold_guard)],
    [0.3, 1.5, -5.2, 0, 1.42, -8.2, 36], [0.25, 1.48, -5.7, 0, 1.4, -8.2, 34])

# 21 · 47.62-51.26 "and even the toughest guard can barely keep his eyes open."  Push in on the biggest guard: he fights
#      his lids (scowl, shut, jolt, shut...), loses, and topples asleep on "open".
n = N(21); shot(21, f"hall|night=1|moth=0.02:1.08:-7.85:{CUTS[21] + 0.68:.2f}|spears=0.12:-8.15:-0.3:{CUTS[21] + 2.62:.3f}:0.25", [
    card("guard", n, (0.0, 0, -8.0), step((0, "m_angry"), (0.9, "blink"), (1.3, "m_shock"), (1.55, "m_angry"), (2.1, "blink"), (2.45, "m_shock"), (2.65, "blink")), seed=211, droop=1, res=1.0, act=(lambda f: (lambda t: dict(f(t), spear="off") if t >= 2.62 else f(t)))(keys((0, P("guard", a0="hang")), (0.85, P("guard", a0="hang")), (1.0, P("guard", a0="hip", head=(-6, 0, 6))), (1.3, P("guard", a0="hip", head=(4, 0, -4)), "snap"), (2.05, P("guard", a0="hip", head=(-8, 0, 8))), (2.45, P("guard", a0="hip", head=(4, 0, -4)), "snap"), (2.65, P("guard", a0="hang", spear=-10, head=(-14, 0, 14))), (3.2, P("guard", a0=((34, 60), (44, 124)), a1=((40, 52), (66, 112)), spear="off", head=(-10, 0, 6), feet=((-24, 0), (30, 14))), "in"))),
         rkeys=[(0, 0), (2.75, 0), (3.2, 1.5, "fall")], ykeys=[(0, 0), (2.75, 0), (3.2, 0.2, "fall")], snore=3.25, hops=[(1.3, 0.1)])],
    [0.0, 1.6, -4.4, 0, 1.45, -8.0, 40], [-0.6, 1.5, -4.3, -0.62, 0.45, -8.0, 46])

# 22 · 51.26-54.74 "They crept down the hallway... slid open the shogun's door... and yawned."  Follow them down the night
#      corridor to the gold door; both stop and yawn huge.
n = N(22); OPEN22 = 1.45; shot(22, f"corridor|night=1|open={CUTS[22] + OPEN22:.2f}", [
    card("ninja", n, (0, 0, 0), step((0, "m_smirk"), (1.5, "m_shock"), (2.1, "m_smirk"), (3.0, "talk_blink")), step((0, 0), (0.6, 1), (1.1, 0)), seed=221, walk=True, res=0.7,
         act=lambda t: P("ninja", **SNEAK, cycle="tiptoe") if t < 1.25 else keys((1.25, P("ninja", **SNEAK)), (1.45, P("ninja", a0="out", a1=((40, 40), (80, 60)), lean=-4), "snap"), (2.0, P("ninja", a0="out", a1="hang", lean=-2)), (2.95, P("ninja", a0="hang", a1="hang")), (3.35, P("ninja", a0="stretch", a1="stretch", lean=-6, head=(-8, 0, -4)), "back"))(t),
         path=[(0, -0.44, -13.6), (1.25, -0.44, -16.1)], rkeys=[(0, 0), (3.1, 0), (3.4, -0.06)]),
    card("ninja2", n, (0, 0, 0), step((0, "m_worried"), (1.5, "m_shock"), (2.2, "m_worried"), (3.1, "talk_blink")), step((0, 0), (0.7, -1), (1.3, 0)), seed=222, walk=True, res=0.7,
         act=lambda t: P("ninja2", **SNEAK, cycle="tiptoe") if t < 1.3 else keys((1.3, P("ninja2", **SNEAK)), (1.5, P("ninja2", a0="out", a1=((40, 40), (80, 60)), lean=4), "snap"), (2.05, P("ninja2", a0="out", a1="hang", lean=2)), (3.0, P("ninja2", a0="hang", a1="hang")), (3.4, P("ninja2", a0="stretch", a1="stretch", lean=6, head=(8, 0, -4)), "back"))(t),
         path=[(0, 0.44, -13.3), (1.3, 0.44, -16.0)], rkeys=[(0, 0), (3.15, 0), (3.45, 0.06)])],
    [0.2, 1.45, -9.4, 0, 1.2, -17.0, 46], [0.15, 1.35, -12.2, 0, 1.15, -17.0, 44])

# 23 · 54.74-56.8 "In the morning, the shogun woke up"  The bedroom, morning sun through the shoji: he sits up in the futon
#      and stretches (only his top half shows above the quilt).
n = N(23); shot(23, "bedroom", [
    card("shogun", n, (0.35, -0.95, -1.55), step((0, "blink"), (1.05, "talk_blink"), (1.6, "m_happy")), seed=231, pose=step((0, "nf")), res=1.0, act=keys((0, P("shogun", fan="off", a0="hang", a1="hang", head=(-6, 0, 6))), (0.9, P("shogun", fan="off", a0="hang", a1="hang", head=(-6, 0, 6))), (1.3, P("shogun", fan="off", a0="stretch", a1="stretch", lean=-4, head=(-6, 0, -4)), "back"), (1.6, P("shogun", fan="off", a0="stretch", a1="stretch", lean=4)), (1.9, P("shogun", fan="off", a0="hang", a1="scratch", head=(5, 0, 0)), "back")), ykeys=[(0, -0.95), (0.4, -0.95, "hold"), (1.2, -0.5)],
         rkeys=[(0, 0), (1.2, 0), (1.5, 0.05), (1.9, 0)])],
    [1.6, 1.15, 0.9, 0.35, 0.4, -1.4, 45], [1.35, 1.05, 0.5, 0.35, 0.45, -1.4, 43])


# 24 · 56.8-59.4 "to two ninjas snoring on his floor."  Down from the shogun to the floor: both ninjas fast asleep on their
#      backs on the mats at the foot of his futon (the red one on a cushion, the yellow one reaching for the chest), snoring
#      Z z z; the shogun stares, hands to his mouth.
n = N(24); shot(24, f"{SLEEP_SCENE}|fly=-0.95:0.55:0.25:0:0:0:-100:-100", [
    card("shogun", n, (0.35, -0.5, -1.55), step((0, "m_shock")), step((0, 0), (1.2, -1)), seed=241, pose=step((0, "nf")), res=1.0, act=keys((0, P("shogun", fan="off", a0="up", a1="up", head=(-6, 0, -6))), (0.5, P("shogun", fan="off", a0="up", a1="up", head=(-4, 0, -6))), (0.9, P("shogun", fan="off", a0="mouth", a1="mouth"), "back"))),
    asleep("ninja", n, RED_FEET, RED_RY, lambda t: red_pose(), step(*snoring(0, 3.0)), 242, tilt=0.1, zzz=[(0.1, 2.9)]),
    asleep("ninja2", n, YEL_FEET, YEL_RY, lambda t: yel_pose(), step((0, "blink"), *snoring(0.4, 3.0)), 243, zzz=[(0.45, 2.9)], ph=1.7)],
    [-0.75, 1.7, 1.6, 0.35, 0.85, -1.4, 37], [-1.25, 2.6, 1.7, -0.55, 0.0, -0.55, 62])

# 25 · 59.4-63.3 "Because at three in the morning, nobody is awake. Not even the ninjas."  Slow pull back to the wide room:
#      the shogun looks from one to the other; on "not even the ninjas" the red one opens his eyes, lifts his head, sees him,
#      and flops back asleep.
def red_peek(t): return 0.11 * max(0.0, min(1.0, (t - 2.45) / 0.15, (3.25 - t) / 0.25))   # lifts his head off the cushion, then flops back
n = N(25); shot(25, f"{SLEEP_SCENE}|fly=-0.95:0.5:0.3:-0.43:0.23:-0.03:{CUTS[25] + 1.2:.2f}:{CUTS[25] + 2.42:.2f}", [
    card("shogun", n, (0.35, -0.5, -1.55), step((0, "m_worried")), step((0, -1), (0.9, 0), (1.5, 1), (2.2, -1)), seed=251, pose=step((0, "nf")), res=1.0, act=lambda t: P("shogun", fan="off", a0="belly", a1=((46, 86), (-30 + 10 * math.sin(t * 7), 120)), head=(4 * math.sin(t * 2), 0, 2))),
    asleep("ninja", n, RED_FEET, RED_RY, keys((0, red_pose()), (2.45, red_pose()), (2.6, red_pose(head=(0, 0, -12)), "snap"), (3.05, red_pose(head=(0, 0, -12))), (3.3, red_pose(), "in")),
           step(*snoring(0, 2.5), (2.55, "m_shock"), (3.1, "blink"), *snoring(3.3, 4.2)), 252, tilt=0.1, tk=red_peek, zzz=[(0.0, 2.4), (3.35, 4.2)], ph=0.9),
    asleep("ninja2", n, YEL_FEET, YEL_RY, lambda t: yel_pose(), step(*snoring(0, 4.2)), 253, zzz=[(0.0, 4.2)], ph=2.4)],
    [-1.3, 2.6, 1.75, -0.6, 0.0, -0.6, 62], [-2.0, 2.5, 2.55, -0.85, 0.15, -0.85, 68], ease="lin")

print("rig frames rendered", rig.flush())
json.dump(shots, open(KIT + "shots.json", "w")); json.dump(events, open(KIT + "events.json", "w"))
print("shots", len(shots), "frames", F[-1])
