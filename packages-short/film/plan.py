# The packages short's film plan: shots (dissolves between them), and the animated cast per shot (cards/anim_<i>.json):
# walks (walk-cycle poses + bounce), Rick's rare blinks, an idle bob, expression keys on the story words, lip flap on
# the spoken lines (mouth open-ness from the voice's loudness). Writes $SP/pk/shots.json, events.json, cards.
import json, os, sys, math, subprocess
import numpy as np
sys.path.insert(0, "/home/user/thegeocist/steamboat-short/blender")
import sb_cards as SC
HERE = "/home/user/thegeocist/packages-short/chars/"
SC.CHARS = HERE + "sprites"; SC.M = json.load(open(HERE + "sprites.json")); SC.HELD = {}
SP = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/"
CH = HERE + "sprites/"
FPS, TAIL = 30, 7
VOICE = SP + "pk_voice.wav"
os.makedirs(SP + "pk", exist_ok=True); os.makedirs(SP + "pkkit/cards/a", exist_ok=True)

def C(cid, pos, keys, talk=(), walk=None, flip=False): return dict(cid=cid, pos=pos, keys=keys, talk=list(talk), walk=walk, flip=flip)
PY = 0.45                                      # porch deck height
DAY = "street|door=0.55|"
# shot: (start, end, scene, cam0, cam1, swing degrees, cast)
S = [
 # 0 "A man got a free package every single day, and it drove him crazy."
 (0.00, 3.95, DAY + "pile=1", (-1.6, 1.7, 12.5, -1.0, 1.4, 0.6, 40), (-0.6, 1.55, 5.4, -1.1, 1.45, 0.9, 38), -18,
  [C("dad", (-1.1, PY, 0.9), [(0, "box", "oh"), (1.6, "box", "suspicious"), (2.6, "box", "angry")])]),
 # 1 "It starts with a phone case. For the wrong phone."
 (3.95, 6.41, "living|pile=2", (0.4, 1.45, 1.6, -0.3, 1.3, -1.8, 40), (-0.1, 1.4, 0.7, -0.3, 1.3, -1.8, 36), 22,
  [C("dad", (-0.9, 0, -1.7), [(0, "box_up", "one_brow"), (5.3, "box_up", "unimpressed")]), C("son", (0.35, 0, -1.9), [(0, "rest", "wow"), (5.6, "shrug", "giggle")])]),
 # 2 "Then a hairbrush. Then a bag of seeds with no label."
 (6.41, 9.14, DAY + "pile=5", (4.2, 1.2, 7.4, -1.0, 1.2, 2.0, 40), (2.6, 1.35, 5.8, -1.0, 1.25, 2.0, 40), -14,
  [C("dad", (-1.9, PY, 1.5), [(0, "rest", "suspicious"), (7.6, "shrug", "worried")]),
   C("mail", (-0.5, 0, 3.6), [(0, "box", "content"), (8.0, "wave", "smile")], walk=(6.41, 7.7, (2.0, 0, 7.5), (-0.5, 0, 3.6)))]),
 # 3 "Nobody in the house ordered a thing. So who's sending them?"
 (9.14, 12.00, "living|pile=12", (1.8, 1.6, 2.2, -0.5, 1.2, -1.9, 44), (0.6, 1.5, 1.2, -0.5, 1.25, -1.9, 42), 25,
  [C("dad", (-1.0, 0, -1.6), [(0, "both_up", "worried"), (11.0, "hips", "suspicious")]), C("son", (0.4, 0, -2.0), [(0, "shrug", "oh"), (11.1, "cross", "suspicious")])]),
 # 4 "Dad calls the store."
 (12.00, 13.19, "living|pile=12", (0.5, 1.55, 0.6, -1.0, 1.45, -1.6, 34), (0.1, 1.55, 0.2, -1.0, 1.45, -1.6, 32), 15,
  [C("dad", (-1.0, 0, -1.6), [(0, "call", "determined")])]),
 # 5 "Sir, there's no order in your name."
 (13.19, 14.82, "desk", (1.2, 1.55, 3.6, 0.0, 1.45, -0.3, 38), (0.5, 1.5, 2.9, 0.0, 1.45, -0.3, 36), -12,
  [C("clerk", (0.0, 0, -0.3), [(0, "call", "smile")], talk=[(13.24, 14.66, "talk")])]),
 # 6 "So he calls the police."
 (14.82, 16.10, "living|pile=12", (-0.2, 1.5, 0.5, -1.0, 1.45, -1.6, 32), (-0.6, 1.5, 0.2, -1.0, 1.45, -1.6, 30), -15,
  [C("dad", (-1.0, 0, -1.6), [(0, "call", "worried"), (15.4, "call", "nervous")])]),
 # 7 "Someone keeps sending you free stuff?"
 (16.10, 17.80, DAY + "pile=12", (1.6, 1.55, 6.4, -0.2, 1.5, 3.4, 34), (0.9, 1.55, 5.6, -0.2, 1.5, 3.4, 32), 12,
  [C("cop", (-0.15, 0, 3.5), [(0, "hips", "unimpressed")], talk=[(16.12, 17.70, "talk_unimpressed")]), C("dad", (-1.9, PY, 1.6), [(0, "rest", "worried")])]),
 # 8 "Yes!" "And the crime is...?"
 (17.80, 19.83, DAY + "pile=12", (-3.6, 1.6, 7.6, -1.1, 1.4, 2.4, 38), (-2.6, 1.55, 6.6, -1.1, 1.4, 2.4, 36), -16,
  [C("dad", (-1.9, PY, 1.6), [(0, "both_up", "wow"), (18.5, "both_up", "worried")], talk=[(17.83, 18.34, "talk_wow")]),
   C("cop", (-0.15, 0, 3.5), [(0, "hips", "unimpressed"), (18.4, "shrug", "unimpressed")], talk=[(18.47, 19.43, "talk_unimpressed")])]),
 # 9 "The boxes keep coming. Batteries."
 (19.83, 21.74, DAY + "pile=18", (-5.5, 2.2, 8.0, -1.0, 1.0, 1.2, 42), (-4.4, 2.0, 7.0, -1.0, 1.0, 1.2, 42), 14,
  [C("mail", (-0.4, 0, 3.4), [(0, "box", "content"), (20.6, "rest", "content"), (21.2, "box", "content")]), C("dad", (-2.4, PY, 1.7), [(0, "rest", "worried")])]),
 # 10 "A flashlight. Forty rubber bands."
 (21.74, 23.56, DAY + "pile=28", (3.6, 2.4, 7.2, -1.0, 1.0, 1.2, 42), (2.8, 2.2, 6.2, -1.0, 1.0, 1.2, 42), -16,
  [C("mail", (-0.4, 0, 3.4), [(0, "box", "content"), (22.5, "rest", "smile"), (23.0, "wave", "smile")]), C("dad", (-2.4, PY, 1.7), [(0, "both_up", "alarmed")])]),
 # 11 "By the end of the month, the car doesn't fit in the garage."
 (23.56, 26.43, DAY + "pile=30|garage=90", (8.8, 1.7, 9.5, 4.6, 1.3, -1.5, 46), (7.2, 1.6, 7.2, 4.6, 1.3, -1.5, 44), 18,
  [C("dad", (3.6, 0, 1.4), [(0, "box_up", "worried"), (25.0, "box_up", "stunned")])]),
 # 12 "The neighbors think he's opening a shop."
 (26.43, 28.23, DAY + "pile=30|garage=90", (6.5, 1.5, 15.2, 1.8, 1.4, 9.8, 38), (5.4, 1.5, 14.2, 1.8, 1.4, 9.8, 36), -12,
  [C("neigh2", (2.6, 0, 10.0), [(0, "point", "smirk"), (27.6, "point", "big_laugh")]), C("neigh1", (1.0, 0, 10.4), [(0, "cross", "suspicious"), (27.2, "hips", "one_brow")])]),
 # 13 "So one night, Dad hides by the door with a flashlight."
 (28.23, 31.04, "living|pile=20|night=1", (0.2, 1.35, 1.2, -3.4, 0.9, -1.2, 44), (-1.0, 1.2, 0.6, -3.4, 0.9, -1.2, 40), 16,
  [C("dadpj", (-3.25, 0, -0.75), [(0, "seat_flash", "suspicious"), (30.0, "seat_flash", "determined")], flip=True)]),
 # 14 "At six in the morning, the mailman walks up... drops a box... and waves."
 (31.04, 34.98, "street|door=0.75|dawn=1|pile=30|garage=90", (4.0, 1.4, 5.2, -0.7, 1.2, 2.0, 40), (2.6, 1.4, 4.6, -0.7, 1.2, 2.0, 38), -10,
  [C("dadpj", (-1.0, PY, 0.45), [(0, "flash", "suspicious"), (33.2, "flash", "alarmed"), (34.3, "flash", "oh")]),
   C("mail", (-0.2, 0, 3.3), [(0, "box", "content"), (33.12, "rest", "content"), (33.85, "wave", "smile")], walk=(31.1, 32.9, (3.2, 0, 8.2), (-0.2, 0, 3.3)))]),
 # 15 "The return address? A warehouse across the country."
 (34.98, 37.91, "street|door=0.75|dawn=1|pile=3|label=1", (-0.3, 1.15, 4.4, -0.9, 0.78, 1.75, 34), (-0.9, 0.86, 3.25, -0.9, 0.76, 1.75, 34), 8, []),
 # 16 "You see, in that warehouse, a seller sits in a room full of boxes."
 (37.91, 41.50, "ware", (4.6, 2.6, 4.6, 0.0, 1.0, -1.0, 50), (3.0, 1.9, 2.2, -0.2, 0.9, -0.6, 46), 20,
  [C("seller", (-0.05, 0, 0.15), [(0, "seat_rest", "one_brow"), (40.4, "seat_rest", "smirk")])]),
 # 17 "And every label has Dad's address."
 (41.50, 43.51, "ware|label=1", (2.6, 1.3, 3.6, 1.4, 0.4, 1.4, 40), (1.0, 1.0, 3.3, 1.4, 0.4, 1.4, 40), -20, []),
 # 18 "He ships one more..."
 (43.51, 44.50, "ware", (3.2, 1.5, 3.0, -1.2, 1.0, 0.6, 40), (2.8, 1.5, 2.6, -1.2, 1.0, 0.6, 38), 8,
  [C("seller", (-1.4, 0, 0.7), [(0, "box", "smirk"), (44.1, "point", "smirk")])]),
 # 19 "...opens his laptop... and types."
 (44.50, 46.37, "ware", (3.0, 1.45, 1.6, -0.05, 0.85, -0.2, 40), (2.2, 1.3, 1.0, -0.05, 0.85, -0.3, 38), 14,
  [C("seller", (-0.05, 0, 0.15), [(0, "seat_rest", "smirk"), (45.7, "seat_rest", "smug")])]),
 # 20 "Five stars. Perfect fit. My whole family loves it."
 (46.37, 49.45, "ware|s0=46.42|ty0=47.0|ty1=49.2|vb=49.5", (0.02, 1.28, 0.25, 0.02, 0.93, -0.76, 40), (0.02, 1.2, 0.05, 0.02, 0.93, -0.76, 40), 6, []),
 # 21 "Verified buyer."
 (49.45, 50.81, "ware|s0=0|ty0=0|ty1=0.1|vb=49.5", (0.02, 1.2, 0.05, 0.02, 0.93, -0.76, 40), (-0.06, 1.0, -0.28, -0.03, 0.84, -0.73, 40), 0, []),
 # 22 "Because a box that really arrived makes a fake customer look real."
 (50.81, 54.24, "ware", (-2.2, 1.6, 2.8, 0.0, 1.0, -0.2, 42), (-1.2, 1.4, 2.0, 0.0, 1.0, -0.2, 38), -22,
  [C("seller", (-0.05, 0, 0.15), [(0, "seat_rest", "smirk"), (53.2, "seat_rest", "big_laugh")])]),
 # 23 "So the boxes never stop."
 (54.24, 55.95, DAY + "pile=60|garage=90", (-6.5, 2.4, 9.5, -1.0, 1.0, 1.4, 44), (-5.0, 2.1, 8.2, -1.0, 1.0, 1.4, 42), 12,
  [C("mail", (-0.3, 0, 3.4), [(0, "box", "content"), (54.9, "rest", "content"), (55.3, "wave", "smile")])]),
 # 24 "And online, Dad has now written four hundred five-star reviews..."
 (55.95, 58.80, "ware|s0=0|ty0=0|ty1=0.1|vb=0|count=400|ct=57.3", (0.02, 1.2, 0.05, 0.02, 0.93, -0.76, 40), (0.02, 1.24, 0.2, 0.02, 0.93, -0.76, 40), 5, []),
 # 25 "...for things he never ordered."
 (58.80, 61.20, DAY + "pile=60|garage=90", (-1.0, 1.55, 4.2, -1.3, 1.45, 1.2, 34), (-1.4, 2.8, 12.0, -1.2, 1.4, 0.4, 44), -8,
  [C("dad", (-1.3, PY, 1.25), [(0, "rest", "stunned"), (60.0, "shrug", "unimpressed")]), C("son", (-2.5, PY, 1.8), [(0, "rest", "giggle")])]),
]
HT = {"dad": 1.8, "dadpj": 1.8, "son": 1.45, "cop": 1.88, "copcap": 1.88, "mail": 1.86, "seller": 1.72, "neigh1": 1.74, "neigh2": 1.86, "clerk": 1.8}
def _proj(c, p):
    E, T = np.array(c[:3], float), np.array(c[3:6], float); f = T - E; f /= np.linalg.norm(f); rt = np.cross(f, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, f)
    d = np.array(p) - E; z = d @ f
    if z <= 0.05: return 9, 9
    th = math.tan(math.radians(c[6] / 2)); return (d @ rt) / z / (th * 9 / 16), (d @ up) / z / th
def _pts(cast):
    out = []
    for c in cast:
        x, y, z = c["pos"]; h = HT[c["cid"]]; out += [(x, y + h * 0.82, z), (x, y + h * 0.45, z)]
    return out
def _fits(c, P, mx=0.62, my=0.8): return all(abs(a) < mx and abs(b) < my for a, b in (_proj(c, p) for p in P))
def aim(c, cast):
    """look at the cast's middle (head-to-chest), keep the view direction and height offset, back off until all fit"""
    P = _pts(cast); cx = sum(p[0] for p in P) / len(P); cz = sum(p[2] for p in P) / len(P)
    cy = sum(p[1] for p in P) / len(P) + (0.15 if len(cast) == 1 else 0)
    d = np.array([c[0] - c[3], c[1] - c[4], c[2] - c[5]], float)
    c = [cx + d[0], cy + d[1], cz + d[2], cx, cy, cz, c[6]]
    k = 1.0
    while not _fits(c, P) and k < 4:
        k *= 1.06; c = [cx + d[0] * k, cy + d[1] * k, cz + d[2] * k, cx, cy, cz, c[6]]
    return tuple(c)
def swing(c0, c1, sw):
    ang0 = math.atan2(c0[2] - c1[5], c0[0] - c1[3]) + math.radians(sw); r1 = math.hypot(c1[0] - c1[3], c1[2] - c1[5])
    return (c1[3] + r1 * math.cos(ang0), c1[1], c1[5] + r1 * math.sin(ang0), c1[3], c1[4], c1[5], c1[6])
# Rick's camera never sits still: each shot swings round what it looks at (film arcs between c0 and c1); a swing that
# would carry someone out of frame is halved until it does not
for i, (a, b, sc, c0, c1, sw, cast) in enumerate(S):
    if cast and not any(c.get("free") for c in cast):
        c0, c1 = aim(c0, cast), aim(c1, cast)
    if sw:
        P = _pts(cast) if cast else []
        for _ in range(5):
            cs = swing(c0, c1, sw)
            if not P or _fits(cs, P, 0.75, 0.9): break
            sw /= 2
        c1 = swing(c0, c1, sw) if sw else c1
    S[i] = (a, b, sc, c0, c1, sw, cast)

FACE = {k: SC.M[k].get("face_dir", 1) for k in SC.M}
WALK = ["walk1", "walk2", "walk3", "walk4"]
EV = []
def walk_flip(cid, w, cam):
    fx, fz = cam[3] - cam[0], cam[5] - cam[2]; rx, rz = -fz, fx
    dx = (w[3][0] - w[2][0]) * rx + (w[3][2] - w[2][2]) * rz
    return (1 if dx > 0 else -1) != FACE[cid]
have = lambda cid, face: os.path.exists(f"{CH}{cid}_face_{face}.png")
_raw = subprocess.run(["ffmpeg", "-v", "error", "-i", VOICE, "-ac", "1", "-ar", "24000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
_v = np.frombuffer(_raw, np.float32); NF = int(len(_v) / 800) + 60
_fr = np.array([np.sqrt(np.mean(_v[f * 800:f * 800 + 800] ** 2)) if f * 800 < len(_v) else 0 for f in range(NF)])
_pk = np.percentile(_fr[_fr > 0.01], 90)
def mouth(f):
    a = _fr[min(f + 1, NF - 1)] / _pk; lo = _fr[max(0, f - 3):f + 5].min() / _pk
    if a < 0.25 or a - lo < 0.08 and f % 4 < 2: return 0
    return 2 if a > 0.8 else 1
made, geo = set(), {}
def img(cid, pose, face):
    name = f"{cid}.{pose}.{face}"
    if name not in made:
        fn = SP + f"pkkit/cards/a/{name}.png"
        if not os.path.exists(fn): SC.composite(cid, pose, face).save(fn)
        made.add(name)
    return f"cards/a/{name}.png"
def dims(cid):
    if cid not in geo:
        im = SC.composite(cid, "rest", "neutral"); bb = im.getbbox()
        geo[cid] = (HT[cid] * im.height / (bb[3] - bb[1]), bb[3] / im.height)
    return geo[cid]
shots = []
for i, (a, b, sc, c0, c1, sw, cast) in enumerate(S):
    f0, f1 = round(a * FPS), round(b * FPS)
    cards = []
    for k, c in enumerate(cast):
        cid = c["cid"]; h, sole = dims(cid); urls, idx, pos, flip = [], [], [], []
        def u(x):
            if x not in urls: urls.append(x)
            return urls.index(x)
        for f in range(f0, f1 + TAIL):
            t = f / FPS
            key = [kk for kk in c["keys"] if kk[0] <= t or kk is c["keys"][0]][-1]
            pose, face = key[1], key[2]
            x, y, z = c["pos"]; w = c["walk"]
            fl = walk_flip(cid, w, c0) if w else c["flip"]
            walking = w and t < w[1]
            if walking:
                q = max(0.0, (t - w[0]) / (w[1] - w[0])); q = q * q * (3 - 2 * q) * 0.35 + q * 0.65
                x, y, z = [w[2][j] + (w[3][j] - w[2][j]) * q for j in range(3)]
                if f"walk1" in SC.M[cid]["bodies"] and pose not in ("box",): pose = WALK[(f // 4) % 4]
                if f % 8 == 0 and f < f1: EV.append((round(t, 3), "step"))
                y += 0.035 * abs(math.sin(math.pi * f / 8))
            else:
                y += 0.012 * math.sin(2 * math.pi * t / 1.7 + k * 1.3)
            tk = next((tt for tt in c["talk"] if tt[0] <= t < tt[1]), None)
            if tk: face = f"{tk[2]}_{mouth(f)}"
            else:
                ph = (t * FPS + k * 23 + i * 7) % 120                      # Rick blinks rarely: every ~4 s, 3 frames
                if ph < 3 and not walking:
                    bf = f"blink_{face}" if have(cid, f"blink_{face}") else "blink"
                    if have(cid, bf): face = bf
            if not have(cid, face): print("missing", cid, face); face = "neutral"
            if pose not in SC.M[cid]["bodies"]: print("missing pose", cid, pose); pose = "rest"
            idx.append(u(img(cid, pose, face))); pos.append([round(x, 4), round(y, 4), round(z, 4)]); flip.append(1 if fl else 0)
        cards.append(dict(urls=urls, h=round(h, 4), sole=round(sole, 4), f0=f0, idx=idx, pos=pos, flip=flip))
    json.dump(dict(cards=cards), open(SP + f"pkkit/cards/anim_{i}.json", "w"))
    shots.append(dict(i=i, scene=f"{sc.rstrip('|')}|t0={a:.3f}|anim={i}", f0=f0, f1=f1, tail=TAIL, hard=False, c0=c0, c1=c1, arc=True))
# sound events at the story actions
for t in (7.7, 20.6, 22.5, 33.12, 54.9): EV.append((t, "thud"))
for t in (46.42, 46.55, 46.68, 46.81, 46.94): EV.append((t, "click"))
EV.append((49.5, "ding")); EV.append((57.3, "ding"))
json.dump(sorted(set(EV)), open(SP + "pk/events.json", "w"))
json.dump(shots, open(SP + "pk/shots.json", "w"))
print(len(shots), "shots;", len(made), "card images; last frame", shots[-1]["f1"])
# ---- framing check: every cast member's head and feet in frame at the start, middle and end of his shot
def camat(s, u):
    fin = 0 if s["i"] == shots[-1]["i"] else 0.18; e = (1 - fin) * (1 - (1 - u) ** 2.2) + fin * u
    c0, c1 = s["c0"], s["c1"]; c = [c0[j] + (c1[j] - c0[j]) * e for j in range(7)]
    pol = lambda q: (math.atan2(q[2] - q[5], q[0] - q[3]), math.hypot(q[0] - q[3], q[2] - q[5]))
    a0, r0 = pol(c0); a1, r1 = pol(c1)
    while a1 - a0 > math.pi: a1 -= 2 * math.pi
    while a1 - a0 < -math.pi: a1 += 2 * math.pi
    a, r = a0 + (a1 - a0) * e, r0 + (r1 - r0) * e
    return [c[3] + r * math.cos(a), c[1], c[5] + r * math.sin(a), c[3], c[4], c[5], c[6]]
def proj(c, p):
    E, T = np.array(c[:3]), np.array(c[3:6]); f = T - E; f /= np.linalg.norm(f); rt = np.cross(f, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, f)
    d = np.array(p) - E; z = d @ f
    if z <= 0.05: return 9, 9
    th = math.tan(math.radians(c[6] / 2)); return (d @ rt) / z / (th * 9 / 16), (d @ up) / z / th
for s, (a, b, sc, c0, c1, sw, cast) in zip(shots, S):
    for c in cast:
        for u in (0.0, 0.5, 1.0):
            t = a + (b - a) * u; cc = camat(s, u); p = list(c["pos"])
            if c["walk"] and t < c["walk"][1]: q = max(0, (t - c["walk"][0]) / (c["walk"][1] - c["walk"][0])); p = [c["walk"][2][j] + (c["walk"][3][j] - c["walk"][2][j]) * q for j in range(3)]
            hx, hy = proj(cc, [p[0], p[1] + HT[c["cid"]] * 0.82, p[2]]); fx, fy = proj(cc, p)
            if abs(hx) > 0.88 or abs(hy) > 0.95: print(f"shot {s['i']:2d} u={u} {c['cid']}: head off frame ({hx:+.2f}, {hy:+.2f})")
