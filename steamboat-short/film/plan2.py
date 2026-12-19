# v2 film plan: shots (dissolves between them, one hard cut), and the animated cast per shot (cards/anim_<i>.json):
# walks (walk-cycle poses + bounce), blinks, an idle bob, expression keys on the story words, lip flap on spoken lines.
import json, os, sys, math
sys.path.insert(0, "/home/user/thegeocist/steamboat-short/blender")
SP = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/"
CH = "/home/user/thegeocist/steamboat-short/chars/sprites/"
FPS, TAIL, HARD = 30, 7, {21}           # TAIL frames rendered past each shot's end for the dissolve; HARD = shots that start on a hard cut
R = "race|"
# slots (world positions; the Wren's deck is at 0.75 with her 0.3 m lift)
EN, OD, PO = (-0.8, 0.75, 3.0), (-2.1, 0.75, 4.3), (2.0, 3.41, -3.0)
RV, S1, S2 = (17.5, 4.0, 5.0), (18.72, 0.6, 7.05), (20.12, 0.6, 7.05)   # each stands left of his fire door and shovels INTO it
TE, TM, VM, VE = (-18.9, 0.75, 272.0), (-26.5, 1.75, 271.0), (0.0, 0.0, -3.75), (0.6, 0.0, 1.25)
# each shot: start, end, scene (no cards), cam0, cam1, cast: {slot: (pos, [(t, pose, face[, purple])...], talk [(a, b, face)], walk (t0, t1, from, to) | None, flip)}
def C(pos, keys, talk=(), walk=None, flip=False, cid=None): return dict(pos=pos, keys=keys, talk=list(talk), walk=walk, flip=flip, cid=cid)
S = [
 (0.00, 4.30, R, (-1.30,2.00,4.70,-0.52,1.72,3.15,40), (-2.6,2.4,6.4,-0.7,1.85,2.9,44), [C(EN, [(0, "drill", "stern"), (2.6, "drill", "smirk")]), C(PO, [(0, "hips", "stern")])]),
 (4.30, 9.30, R, (40,34,70,8,0,-10,50), (26,16,44,10,3,0,50), [C(EN, [(0, "plug", "smile")]), C(RV, [(0, "cross", "smirk")])]),
 (9.30, 14.05, "vault", (0.9,0.42,-1.2,-0.35,1.5,-5.8,60), (0.5,0.7,-2.2,-0.2,1.45,-5.8,56), [C(VM, [(0, "contract", "smile"), (11.6, "point", "smirk")])]),
 (14.05, 17.70, R, (-4.6,2.3,6.4,-0.8,1.9,3,44), (-3.4,2.2,5.4,-0.8,1.9,3,40), [C(EN, [(0, "plug", "smile"), (16.3, "plug", "smirk")], walk=(14.05, 15.4, (-3.0, 0.75, 3.4), EN)), C(PO, [(0, "hips", "stern")])]),
 (17.70, 19.50, R, (-4.0,2.6,7.6,-2.1,2.0,4.3,32), (-3.5,2.55,6.8,-2.1,2.0,4.3,30), [C(OD, [(0, "hips", "suspicious"), (18.4, "hips", "angry", (18.5, 19.45))]), C(EN, [(0, "plug", "worried")])]),
 (19.50, 21.30, R, (-3.6,2.55,7.0,-2.1,2.0,4.3,30), (-3.2,2.5,6.3,-2.1,2.0,4.3,28), [C(OD, [(0, "point_l", "angry", 1)], talk=[(19.64, 20.90, "talk_angry")]), C(EN, [(0, "plug", "worried")])]),
 (21.30, 22.75, R, (-3.0,2.4,6.3,-0.8,1.9,3,42), (-2.6,2.3,5.6,-0.8,1.9,3,42), [C(EN, [(0, "cross", "smirk")]), C(OD, [(0, "point_l", "angry", 1)])]),
 (22.75, 25.10, R, (44,4,14,20,7,0,50), (40,4.5,8,20,7,0,50), [C(RV, [(0, "cross", "smirk")]), C(S1, [(0, "shovel", "neutral")]), C(S2, [(0, "shovel", "neutral")])]),
 (25.10, 26.60, R+"glow=0.3", (20,2.2,13,20,1.4,6,50), (20,2.0,11.5,20,1.4,6,48), [C(S1, [(0, "shovel", "smile")]), C(S2, [(0, "shovel", "smile")])]),
 (26.60, 28.30, R, (-20,4,10,0,3,-2,50), (-18,4,6,0,3,-2,50), [C(EN, [(0, "plug", "neutral")]), C(PO, [(0, "hips", "stern")])]),
 (28.30, 33.90, R+"stop=29.3", (-3.6,2.9,8.2,0,1.9,2,50), (-2.8,2.6,6.8,0,2.0,2,48), [C(EN, [(0, "plug", "worried"), (29.35, "both_up", "alarmed"), (31.6, "plug", "worried")]), C(PO, [(0, "hips", "stern"), (29.6, "hips", "alarmed")])]),
 (33.90, 35.80, "town", (-24.2,2.9,280.4,-28,2.75,283,42), (-26.6,3.2,287.7,-28,2.75,283,40), [C(TE, [(0, "plug", "unimpressed")]), C(TM, [(0, "contract", "smile")]), C((-28.0, 1.75, 283.0), [(0, "paper", "smile"), (34.75, "paper", "big_laugh")], cid="x5")]),
 (35.80, 40.00, R+"stop=38.2", (-24,3,8,10,5,0,55), (-22,3,-2,10,5,0,55), [C(EN, [(0, "plug", "suspicious"), (38.3, "both_up", "alarmed")]), C(PO, [(0, "hips", "stern")])]),
 (40.00, 43.40, R, (-4.0,2.6,7.6,-2.1,2.0,4.3,32), (-3.5,2.55,6.8,-2.1,2.0,4.3,30), [C(OD, [(0, "hips", "smirk"), (41.4, "point_l", "smirk")], talk=[(41.52, 42.88, "talk_one_brow")]), C(EN, [(0, "plug", "worried")])]),
 (43.40, 46.20, R+"glow=0.6", (12,8,14,17.5,6.5,4.5,42), (13,7.5,11,17.5,6.3,4.5,40), [C(RV, [(0, "cross", "smirk")], walk=(43.4, 45.0, (16.0, 4.0, 5.0), RV)), C(S1, [(0, "shovel", "smile")]), C(S2, [(0, "shovel", "smile")])]),
 (46.20, 49.30, R+"glow=0.7", (20.6,2.0,12.5,20,1.4,6,52), (20.3,1.9,11,20,1.4,6,50), [C(S1, [(0, "shovel", "content")]), C(S2, [(0, "shovel", "content"), (47.6, "wave", "smile")])]),
 (49.30, 52.40, R+"glow=1", (20,2.6,12.5,20,1.6,5.8,40), (20,2.3,10.8,20,1.57,5.8,34), [C(S1, [(0, "shovel", "content")]), C(S2, [(0, "shovel", "content")])]),
 (52.40, 55.40, R+"glow=1", (19.4,1.7,12.4,20.3,1.5,5.8,44), (19.7,1.65,11.2,20.3,1.5,5.8,40), [C(S1, [(0, "shovel", "oh")]), C(S2, [(0, "shovel", "worried")])]),
 (55.40, 58.60, R+"glow=1", (-16,6,42,10,4,0,50), (-12,5,34,10,4,0,50), [C(EN, [(0, "plug", "stern")]), C(RV, [(0, "cross", "smirk")])]),
 (58.60, 63.10, R+"stop=59.0|glow=1", (-3.6,2.9,8.2,0,1.9,2,50), (-6,4.3,12,0,2.8,0,55), [C(EN, [(0, "plug", "stern"), (58.75, "both_up", "alarmed"), (61.4, "shrug", "worried")]), C(PO, [(0, "hips", "alarmed")])]),
 (63.10, 67.30, R+"stop=0|qz=140|glow=1|quiet=1|blast=66.4", (-2,4,10,18,8,150,46), (5,5.5,62,18,9,150,26), []),   # pushes in on the Queen; the fireball then fills the frame
 (67.30, 71.10, "vault", (-0.8,1.2,7.0,0.45,1.85,-1.0,56), (-0.5,1.3,5.6,0.3,1.7,-1.5,52), [C(VM, [(0, "contract", "smile")] + [(69.45 + 0.17 * k, f"sign{k}", "smile") for k in range(6)] + [(70.5, "contract_s", "big_laugh")]), C(VE, [(0, "plug", "smile"), (69.6, "wave", "smile")], walk=(67.3, 68.9, (-1.4, 0.0, 1.25), VE))]),
 (71.10, 73.00, R+"wreck=1", (-14,6,30,14,2,0,52), (-12,5.5,26,14,2,0,52), [C(EN, [(0, "plug", "smirk")]), C(PO, [(0, "hips", "smile")])]),
]
# Rick's camera never sits still: every shot swings round what it looks at (film2 arcs between c0 and c1)
SWING = [0, -35, 15, -30, 20, -20, 30, 40, 8, 35, -25, 0, 30, -20, 8, -8, 8, -8, 30, -35, 0, -15, 35]
for i, sh in enumerate(S):
    a, b, sc, c0, c1, cast = sh
    if not SWING[i]: continue
    ang0 = math.atan2(c0[2] - c1[5], c0[0] - c1[3]) + math.radians(SWING[i]); r1 = math.hypot(c1[0] - c1[3], c1[2] - c1[5])
    S[i] = (a, b, sc, c0, (c1[3] + r1 * math.cos(ang0), c1[1], c1[5] + r1 * math.sin(ang0), c1[3], c1[4], c1[5], c1[6]), cast)
EV = []   # sound events for the mix: (time, kind)
# more walking (Rick's people are always on the move): (shot, card) -> (t0, t1, from); they walk to their mark
ADD = {(0, 1): (0.3, 1.8, (3.4, 3.41, -3.0)), (4, 0): (17.7, 18.5, (-0.7, 0.75, 4.9)), (7, 0): (22.75, 24.2, (19.2, 4.0, 5.0)),
       (9, 0): (26.6, 28.0, (-0.8, 0.75, 1.0)), (10, 1): (28.3, 29.2, (3.3, 3.41, -3.0)), (11, 0): (33.9, 35.2, (-17.6, 0.75, 272.0)),
       (12, 0): (35.8, 37.2, (-0.8, 0.75, 5.2)), (18, 1): (55.4, 57.0, (19.3, 4.0, 5.0)), (19, 1): (58.6, 59.5, (0.6, 3.41, -3.0)),
       (22, 0): (71.1, 72.6, (-0.8, 0.75, 0.8))}
for (i, k), (t0, t1, fr) in ADD.items(): S[i][5][k]["walk"] = (t0, t1, fr, S[i][5][k]["pos"])
# extras (more people about): passengers and deckhands on both boats, a crowd on the town wharf. One that would stand
# within 5 m of the camera, or in front of a main character's face, is left out of that shot.
def wav(a, b, face):  # waving on and off
    ks, t = [(0, "wave", face)], a + 0.9
    while t < b: ks.append((t, "rest" if len(ks) % 2 else "wave", face)); t += 0.9
    return ks
XR = [("x1", (22.6, 4.0, 5.2), "wave", "smile"), ("x3", (24.3, 4.0, 4.8), "hips", "big_laugh"), ("x2", (23.6, 0.6, 7.6), "cross", "content"),
      ("x4", (0.7, 0.75, 5.5), "cross", "smile"), ("x5", (-0.5, 3.41, -3.4), "rest", "content")]
XT = [("x1", (-29.5, 1.75, 266.0), "wave", "smile"), ("x3", (-31.0, 1.75, 276.0), "hips", "big_laugh"), ("x5", (-28.5, 1.75, 279.0), "point", "oh"),
      ("x2", (-30.0, 1.75, 268.5), "rest", "wow")]
XWALK = {("x2", "town"): (-34.0, 1.75, 261.0), ("x4", "race"): (2.6, 0.75, 6.2)}
import numpy as _np
def blocks(cam, e, mains):
    c = _np.array(cam[:3]); E = _np.array(e) + [0, 1.5, 0]; dE = _np.linalg.norm(E - c)
    if dE < 5: return True
    for m in mains:
        M = _np.array(m) + [0, 1.5, 0]; dM = _np.linalg.norm(M - c)
        if dE < dM + 0.5:
            ang = math.acos(max(-1, min(1, _np.dot(E - c, M - c) / dE / dM)))
            if ang < math.atan(1.0 / dE): return True
    return False
for i, sh in enumerate(S):
    a, b, sc, c0, c1, cast = sh
    base = sc.split("|")[0]
    X = XR if base == "race" and "wreck" not in sc else XT if base == "town" else []
    mains = [c["pos"] for c in cast]
    for cid, pos, pose, face in X:
        if base == "town" and cid == "x5": continue   # he is the man reading the paper
        if blocks(c0, pos, mains) or blocks(c1, pos, mains): continue
        keys = wav(a, b, face) if pose == "wave" else [(0, pose, face)]
        w = (a + 0.2, min(b, a + 2.2), XWALK[(cid, base)], pos) if (cid, base) in XWALK else None
        if base == "town":   # "People call it the Teakettle": the whole wharf points at the little boat and shakes with laughter
            keys = [(a + j * 0.133, "point", "big_laugh" if j % 2 == 0 else "content") for j in range(int((b - a) / 0.133) + 2)]
        cc = C(pos, keys, walk=w, cid=cid, flip=(cid == "x3")); cc["laugh"] = base == "town"; cast.append(cc)
CID = {EN: "eng", PO: "owner", OD: "owner", RV: "rival", S1: "stoker1", S2: "stoker2", TE: "eng", TM: "miner", VM: "miner", VE: "eng"}
FACE = {"x1": 1, "x2": 1, "x3": -1, "x4": -1, "x5": 1, "eng": 1, "owner": -1, "rival": -1, "stoker1": 1, "stoker2": 1, "miner": 1}
def walk_flip(cid, w, cam):
    """mirror the card when the walk goes the other way on screen from where the sprite faces"""
    fx, fz = cam[3] - cam[0], cam[5] - cam[2]; rx, rz = -fz, fx                 # camera right = forward x up
    dx = (w[3][0] - w[2][0]) * rx + (w[3][2] - w[2][2]) * rz
    return (1 if dx > 0 else -1) != FACE[cid]
HT = {"x1": 1.8, "x2": 1.75, "x3": 1.75, "x4": 1.7, "x5": 1.8, "eng": 1.75, "owner": 1.8, "rival": 1.85, "stoker1": 1.75, "stoker2": 1.75, "miner": 1.8}
WALK = {"x2": ["walk1", "walk2", "walk3", "walk4"], "x4": ["walk1", "walk2", "walk3", "walk4"], "eng": ["walk1", "walk2", "walk3", "walk2"], "owner": ["walk1", "walk2", "walk3", "walk4"], "rival": ["walk1", "walk2", "walk3", "walk4"]}
have = lambda cid, face, p=0: os.path.exists(f"{CH}{cid}{'p' if p else ''}_face_{face}.png")
from sb_cards import composite
import subprocess, numpy as np
_raw = subprocess.run(["ffmpeg", "-v", "error", "-i", SP + "steam/voice/voice_raw.wav", "-ac", "1", "-ar", "24000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
_v = np.frombuffer(_raw, np.float32); _fr = np.array([np.sqrt(np.mean(_v[int(f * 800):int(f * 800) + 800] ** 2)) if f * 800 < len(_v) else 0 for f in range(2400)])
_pk = np.percentile(_fr[_fr > 0.01], 90)
def mouth(f):
    """open-ness of the mouth from the voice's loudness on frame f (the frame before: the mouth leads the sound a touch): 0 shut, 1 half, 2 open"""
    a = _fr[min(f + 1, len(_fr) - 1)] / _pk; lo = _fr[max(0, f - 3):f + 5].min() / _pk
    if a < 0.25 or a - lo < 0.08 and f % 4 < 2: return 0                     # gaps, and a short close inside long held vowels
    return 2 if a > 0.8 else 1
os.makedirs(SP + "sbweb/cards/a", exist_ok=True)
made, geo = set(), {}
def img(cid, pose, face, p=0, puff=None):
    sfx = "" if not p else ".p" if p >= 1 else f".p{int(p * 100)}"
    name = f"{cid}.{pose}.{face}{sfx}{'' if puff is None else f'.f{puff}'}"
    if name not in made:
        fn = SP + f"sbweb/cards/a/{name}.png"
        if not os.path.exists(fn): composite(cid, pose, face, flush=p if p else None, puff=puff).save(fn)
        made.add(name)
    return f"cards/a/{name}.png"
def dims(cid):
    if cid not in geo:
        bb = composite(cid, "rest", "neutral").getbbox(); geo[cid] = (HT[cid] * 1500 / (bb[3] - bb[1]), bb[3] / 1500)
    return geo[cid]
shots = []
for i, (a, b, sc, c0, c1, cast) in enumerate(S):
    f0, f1 = round(a * FPS), round(b * FPS)
    cards = []
    for k, c in enumerate(cast):
        cid = c["cid"] or CID[c["pos"]]; h, sole = dims(cid); urls, idx, pos, flip = [], [], [], []
        def u(x):
            if x not in urls: urls.append(x)
            return urls.index(x)
        for f in range(f0, f1 + TAIL):
            t = f / FPS
            key = [kk for kk in c["keys"] if kk[0] <= t or kk is c["keys"][0]][-1]
            pose, face, pur = key[1], key[2], (key[3] if len(key) > 3 else 0)
            if isinstance(pur, tuple): q_ = max(0.0, min(1.0, (t - pur[0]) / (pur[1] - pur[0]))); pur = math.ceil((q_ * q_ * (3 - 2 * q_)) * 12) / 12   # the flush rises smoothly up the face
            if pose == "shovel" and i != 17:
                pose = f"shovel{(f // 4 + 3 * k) % 6}"
                if f % 24 == (12 - 12 * k) % 24 and f < f1: EV.append((round(t, 3), "coal"))                                     # shovelling coal, out of step
            x, y, z = c["pos"]; fl = walk_flip(cid, c["walk"], c0) if c["walk"] else c["flip"]
            w = c["walk"]
            if w and t < w[1]:
                q = max(0.0, (t - w[0]) / (w[1] - w[0])); q = q * q * (3 - 2 * q) * 0.35 + q * 0.65
                x, y, z = [w[2][j] + (w[3][j] - w[2][j]) * q for j in range(3)]
                cyc = WALK[cid]; pose = cyc[(f // 4) % len(cyc)]
                if f % 8 == 0 and f < f1: EV.append((round(t, 3), "step"))
                y += 0.035 * abs(math.sin(math.pi * f / 8))
            else:
                y += 0.012 * math.sin(2 * math.pi * t / 1.7 + k * 1.3)          # idle breathing bob
                if c.get("laugh"): y += 0.035 * abs(math.sin(math.pi * f / 5))      # bouncing with laughter
            if pose.startswith("sign") and pose == "sign0" and f < f1 and (not EV or EV[-1] != (round(t, 3), "quill")) and all(e[1] != "quill" for e in EV): EV.append((round(t, 3), "quill"))
            if pose == "drill":                                                 # cranking: the brace spins, he shakes with it
                pose = f"drill{(f // 2) % 6}"; y += 0.01 * math.sin(f * 2.3); x += 0.006 * math.sin(f * 3.1)
            tk = next((tt for tt in c["talk"] if tt[0] <= t < tt[1]), None)
            if tk: face = f"{tk[2]}_{mouth(f)}"
            else:
                ph = (t * FPS + k * 23 + i * 7) % 130                              # Rick blinks rarely: every ~4 s, 3 frames
                if ph < 3 and not (w and t < w[1]):
                    bf = f"blink_{face}" if have(cid, f"blink_{face}", pur) else "blink"
                    if have(cid, bf, pur): face = bf
            if not have(cid, face, pur) or (0 < pur < 1 and not have(cid, face)): face = "neutral"
            idx.append(u(img(cid, pose, face, pur, (f // 2) % 12 if pur >= 1 and cid == "owner" else None))); pos.append([round(x, 4), round(y, 4), round(z, 4)]); flip.append(1 if fl else 0)
        cards.append(dict(urls=urls, h=round(h, 4), sole=round(sole, 4), f0=f0, idx=idx, pos=pos, flip=flip))
    json.dump(dict(cards=cards), open(SP + f"sbweb/cards/anim_{i}.json", "w"))
    shots.append(dict(i=i, scene=sc.rstrip("|") + ("|" if sc.rstrip("|") != sc.split("|")[0] or "|" in sc.rstrip("|") else "|") + f"t0={a:.3f}|anim={i}", f0=f0, f1=f1, tail=TAIL, hard=i in HARD, c0=c0, c1=c1))
for s in shots: s["scene"] = s["scene"].replace("||", "|")
for sh in shots: sh["arc"] = True
EV.append((33.95, "paper")); EV.append((34.75, "laugh"))
json.dump(sorted(set(EV)), open(SP + "film/events.json", "w"))
json.dump(shots, open(SP + "film/shots2.json", "w"))
print(len(shots), "shots;", len(made), "card images")
