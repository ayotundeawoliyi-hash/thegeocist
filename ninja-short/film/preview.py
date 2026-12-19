"""Moving preview of the ninja cast: natural irregular blinks, head turns, lip flap from the voice, takes and a hop.
Writes $KIT/cards/anim_p<i>.json and $KIT/pv_shots.json for film.js.   python3 preview.py KIT VOICE.wav"""
import json, math, os, sys, wave, random
import numpy as np
from PIL import Image
KIT, WAV = sys.argv[1].rstrip("/") + "/", sys.argv[2]; FPS = 30; TAIL = 10
HT = {"ninja": 1.62, "ninja2": 1.5, "shogun": 1.78, "guard": 1.85, "guard2": 1.8, "guard3": 1.82, "servant": 1.58, "servant2": 1.52, "official": 1.7, "official2": 1.62, "official3": 1.72}
geo = {}
def dims(cid):
    if cid not in geo:
        im = Image.open(KIT + f"cards/{cid}.png"); bb = im.getbbox(); geo[cid] = (HT[cid] * im.height / (bb[3] - bb[1]), bb[3] / im.height)
    return geo[cid]
w = wave.open(WAV); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
if w.getnchannels() == 2: a = a[::2]
env = np.array([np.sqrt(np.mean(a[int(i*sr/FPS):int((i+1)*sr/FPS)]**2) + 1) for i in range(int(len(a)/sr*FPS))]); env /= np.percentile(env, 95)

def blinks(t0, t1, seed):
    """natural blinks: every 1.8-4.2 s, sometimes a quick double, 3 frames each"""
    r = random.Random(seed); out, t = [], t0 + r.uniform(0.3, 1.5)
    while t < t1:
        out.append(t); t += 0.28 if r.random() < 0.15 else r.uniform(1.8, 4.2)
    return out

def card(cid, pos, n, face, turn, talk=None, hops=(), seed=0, vt0=None, fall=None, droop=0, path=None):
    """face(t)/turn(t) give the story state; talk = [(t0, t1)] in shot time, mouth from the voice at vt0 + t"""
    h, sole = dims(cid); urls, idx, P, xf = [], [], [], []
    bl = blinks(0, n / FPS, seed); prev, take = None, -99; r = random.Random(seed + 7)
    for f in range(n):
        t = f / FPS; fc, tr = face(t), turn(t)
        if (fc, tr) != prev: take = f if prev else -99
        prev = (fc, tr)
        tk = talk and any(a <= t < b for a, b in talk)
        v = fc
        if tk:
            e = env[min(len(env) - 1, int((vt0 + t) * FPS))] if vt0 is not None else (0.4 + 0.6 * abs(math.sin(t * 13 + math.sin(t * 5))))
            m = "talk2" if e > 0.62 else ("talk" if e > 0.22 else "")
            v = m if fc == "" else fc   # moods keep their own mouth
        blink = any(b <= t < b + 3 / FPS for b in bl) or (0 <= f - take < 2)
        if blink and v in ("", "talk", "talk2") and not v.startswith("m_"): v = "talk_blink" if v.startswith("talk") else "blink"
        name = cid + "".join("_" + x for x in (v, {0: "", -1: "l", 1: "r"}[tr]) if x)
        if not os.path.exists(KIT + f"cards/{name}.png"): print("missing", name); name = cid
        u = f"cards/{name}.png"
        if u not in urls: urls.append(u)
        idx.append(urls.index(u))
        x, y, z = pos; sy = sx = 1.0; rz = 0.0
        if path:   # walking: lerp between (t, x, z) keys with a soft tiptoe bob while moving
            k = [q for q in path if q[0] <= t]; k1 = [q for q in path if q[0] > t]
            if k and k1:
                a0, b0 = k[-1], k1[0]; u = (t - a0[0]) / (b0[0] - a0[0]); u = u * u * (3 - 2 * u)
                x, z = a0[1] + (b0[1] - a0[1]) * u, a0[2] + (b0[2] - a0[2]) * u
                y += 0.035 * abs(math.sin(math.pi * t * 2.6)); rz += 0.025 * math.sin(math.pi * t * 2.6)
            else: _, x, z = (k[-1] if k else path[0])
        if droop:   # dozing: while the eyes are shut he sags and leans, then jolts upright when they open
            dz = sum(1 for g in range(max(0, f - 14), f + 1) if face(g / FPS) == "blink") / 15
            sy -= 0.035 * dz; rz += droop * 0.09 * dz
        for (ht, hh) in hops:   # crouch 3, air 10, land 5
            jf = f - round(ht * FPS)
            if 0 <= jf < 3: q = math.sin(math.pi * jf / 3); sy -= 0.07 * q; sx += 0.05 * q
            elif 3 <= jf < 13: ua = (jf - 3) / 10; y += hh * math.sin(math.pi * ua); sy += 0.05 * (1 - 2 * ua) * (ua < 0.5)
            elif 13 <= jf < 18: q = math.sin(math.pi * (jf - 13) / 5); sy -= 0.08 * q; sx += 0.06 * q
        if fall:   # dozes off and tips over: gravity ease-in over 9 frames, a small bounce, then lies there snoring
            ft, dr = fall; ff = f - round(ft * FPS)
            if ff >= 0:
                p = min(1.0, (ff / 9) ** 2) if ff < 9 else 1.0
                if 9 <= ff < 15: p = 1 - 0.06 * math.sin(math.pi * (ff - 9) / 6)
                rz += dr * 1.5 * p; y += 0.24 * p
                if 9 <= ff < 14: q = math.sin(math.pi * (ff - 9) / 5); sy -= 0.07 * q; sx += 0.05 * q
                if ff < 19: v2 = "m_shock"   # jolted awake by the fall, eyes wide
                else: v2 = "talk_blink" if ((ff - 19) // 22) % 2 == 0 else "blink"
                name = cid + "_" + v2; u = f"cards/{name}.png"
                if u not in urls: urls.append(u)
                idx[-1] = urls.index(u)
        hf = f - take
        if 0 <= hf < 4: q = math.sin(math.pi * hf / 4); sy += 0.03 * q; sx -= 0.02 * q   # pop
        elif 4 <= hf < 9: q = math.sin(math.pi * (hf - 4) / 5); sy -= 0.015 * q          # settle
        if tk: rz += 0.014 * math.sin(t * 2 * math.pi / 0.9 + seed)
        rz += -0.02 * tr
        P.append([round(x, 4), round(y, 4), round(z, 4)]); xf.append([round(sx, 4), round(sy, 4), round(rz, 4)])
    return dict(urls=urls, h=round(h, 4), sole=round(sole, 4), f0=0, idx=idx, pos=P, flip=[0] * n, xf=xf)

step = lambda *ks: (lambda t: [v for (a, v) in ks if a <= t][-1])
shots = []
# 1 · castle, night: the partners at the gate. They glance at each other, the green one whispers, a smirk, a hop.
n1 = round(4.6 * FPS)
c1 = [card("ninja", (-0.62, 0, 7.7), n1 + TAIL, step((0, ""), (2.9, "m_smirk")), step((0, 0), (1.45, 1), (3.5, 0)), seed=1),
      card("ninja2", (0.6, 0, 7.4), n1 + TAIL, step((0, ""), (3.0, "m_happy")), step((0, 0), (0.9, -1), (3.3, 0)), talk=[(1.5, 2.7)], hops=[(3.45, 0.32)], seed=2)]
json.dump(dict(cards=c1), open(KIT + "cards/anim_p1.json", "w"))
shots.append(dict(i=0, scene="castle|night=1|anim=p1", f0=0, f1=n1, tail=TAIL, c0=[0.9, 1.35, 14.2, 0, 1.75, 7, 44], c1=[0.3, 1.3, 12.4, 0, 1.6, 7, 44], ease="io"))
# 2 · the hall by day: the shogun says his line (lip sync from the voice), the guards look up at him, then grin
V0, n2 = 16.62, round(2.9 * FPS)
c2 = [card("shogun", (0, 0.36, -12.0), n2 + TAIL, step((0, ""), (1.55, "m_smirk")), step((0, 0), (1.7, -1), (2.4, 1)), talk=[(0.15, 1.45)], vt0=V0, seed=3),
      card("guard", (-0.95, 0, -8.3), n2 + TAIL, step((0, ""), (1.7, "m_happy")), step((0, 0), (0.35, 1)), seed=4),
      card("guard2", (1.0, 0, -8.5), n2 + TAIL, step((0, ""), (1.8, "m_happy")), step((0, 0), (0.5, -1)), seed=5)]
for c in c2: c["f0"] = n1   # the renderer's clock is the film's, so cards start at the shot's first frame
json.dump(dict(cards=c2), open(KIT + "cards/anim_p2.json", "w"))
shots.append(dict(i=1, scene="hall|anim=p2", f0=n1, f1=n1 + n2, tail=TAIL, c0=[0.5, 1.35, -2.6, 0, 1.55, -10.5, 44], c1=[0.15, 1.4, -4.0, 0, 1.6, -10.5, 44], ease="io"))
# 3 · the hall at 3 AM: eight officials, guards and servants doze on their feet (heavy lids, eyes shutting, a jolt
#     awake, a sag); three tip over and snore while the two ninjas tiptoe down the carpet past them, wide awake
def drowsy(seed, t1, jolt=True):
    r = random.Random(seed); t = r.uniform(0, 0.8); out = [(0, "m_happy")]
    while t < t1:
        out.append((t, "blink")); t += r.uniform(0.9, 1.8)
        if jolt and r.random() < 0.5: out.append((t, "m_shock")); t += 0.35
        out.append((t, "m_happy")); t += r.uniform(0.8, 1.6)
    return step(*out)
n3, F3 = round(5.6 * FPS), n1 + n2
# the camera looks from behind the treasure on the dais toward the entrance: world -x is screen right.
# fall direction in the picture: +1 tips toward screen left. inward(x) tips toward the carpet, outward away from it
inward = lambda x: 1 if x < 0 else -1
L, R = -1.3, 1.3
sleepers = [("guard", L, -4.2, None), ("servant", L, -6.4, (1.6, inward(L))), ("official", L, -8.4, (-1.5, -inward(L))), ("guard3", L, -10.4, (3.9, -inward(L))),
            ("guard2", R, -4.3, None), ("official2", R, -6.6, (2.1, inward(R))), ("servant2", R, -8.5, (-1.5, -inward(R))), ("official3", R, -10.5, None)]
c3 = []
for j, (cid, x, z, fall) in enumerate(sleepers):
    fc = drowsy(20 + j, 6, jolt=fall is None)
    if fall: fc = (lambda g, ft: (lambda t: "blink" if t >= ft - 0.5 else g(t)))(fc, fall[0])
    c3.append(card(cid, (x, 0, z), n3, fc, step((0, 0)), seed=20 + j, fall=fall, droop=inward(x)))
c3 += [card("ninja", (0.3, 0, -2.0), n3, step((0, "m_smirk"), (4.6, "m_happy")), step((0, 0), (1.0, 1), (1.9, -1), (3.4, 0)), seed=30, path=[(0, 0.3, -2.0), (5.4, 0.32, -8.6)], hops=[(3.08, 0.5)]),
       card("ninja2", (-0.3, 0, -1.3), n3, step((0, ""), (1.75, "m_shock"), (2.3, ""), (4.7, "m_happy")), step((0, 0), (1.7, -1), (2.6, 0)), seed=31, path=[(0, -0.3, -1.3), (5.4, -0.34, -8.2)], hops=[(3.35, 0.5)])]
for c in c3: c["f0"] = F3
json.dump(dict(cards=c3), open(KIT + "cards/anim_p3.json", "w"))
shots.append(dict(i=2, scene="hall|night=1|loot=1|mess=1|anim=p3", f0=F3, f1=F3 + n3, tail=0, c0=[0.0, 1.8, -12.55, 0, 0.7, -4.0, 55], c1=[-0.2, 1.68, -12.4, 0, 0.66, -4.0, 55], ease="io"))
json.dump(shots, open(KIT + "pv_shots.json", "w")); print("frames", n1, n2, n3)
