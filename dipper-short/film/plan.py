# The dipper short's film plan: shots (dissolves between them, one zoom-dive), the animated cast per shot
# (cards/anim_<i>.json): story expressions keyed on the narration's words, a small take when a face changes (real jumps
# only on story beats: a startle, a cheer, the jump to slap the sticker), lip flap
# on the spoken lines (mouth open from the voice's loudness), blinks every few seconds, an idle bob.
# Writes $SP/dp/shots.json, events.json and the cards.
import json, os, math, subprocess
import numpy as np
from PIL import Image

SP = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/"
KIT = SP + "dpkit/"
FPS, TAIL = 30, 7
VOICE = SP + "dp_voice.wav"
os.makedirs(SP + "dp", exist_ok=True)

# ---- the world's numbers (sets.ts)
COURSE_Z, BORDER, HILL = 900, 1250, 200
def sm(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def H(x, z):
    r = math.hypot(x * 0.75, z); out = sm(230, 420, r)
    roll = 16 + 12 * math.sin(x * 0.011 + 1.0) * math.sin(z * 0.013 + 0.4) + 8 * math.sin(x * 0.027 - z * 0.019)
    dz = z - COURSE_Z
    row = 42 * (0.5 - 0.5 * math.cos(2 * math.pi * (x - 40) / HILL)) ** 1.3 * (0.78 + 0.22 * math.sin(x * 0.0041 + 0.7)) * (0.8 + 0.2 * math.cos(2 * math.pi * dz / 300))
    near = sm(420, 140, abs(dz))
    return out * (roll * (1 - 0.7 * near) + row * near + 4)
ENEMY = (1540, COURSE_Z - 20)
EB = H(*ENEMY) - 0.5                       # enemy radar tower foot; dish top ~ +20
MODEL_C, TABLE_Y = (890, COURSE_Z), 0.82
def model_pt(x, y, z): return ((x - MODEL_C[0]) / 260, TABLE_Y + 0.004 + y / 260, (z - MODEL_C[1]) / 260)
TW = model_pt(ENEMY[0], 0, ENEMY[1])      # the little radar on the war-room map (flat map, 1:260)

WAR_G = (TW[0] + 1.05, TW[2] + 0.35)      # where the general stands so his pointer's tip lands on the little radar

# ---- cast
HT = {"general": 1.9, "eng": 1.85, "rival": 1.85, "pilot": 1.85, "radar": 1.8}
def C(cid, pos, keys=(), talk=(), flip=False, look=(), stick=False, pose=(), hop=()):
    """look: [(t, target)] where the head turns: a cid in the shot, a world point, or 0 for straight ahead;
    pose: [(t, gesture)] arm gestures (mstyle POSES: wide fist hips / point shrug / present / down up), "" = resting arms;
    hop: [(t, dx, dz, height)] real jumps only where the story earns one (a startle, a cheer, the jump to the sticker)"""
    return dict(cid=cid, pos=pos, keys=[(0, "base")] + list(keys), talk=list(talk), flip=flip, look=list(look), stick=stick,
                pose=[(0, "")] + list(pose), hop=list(hop))
def F(cid, face, turn=0, stick=False, pose=""):
    return F0(cid, face, turn, stick) + (f"__{pose}" if pose and not stick else "")
def F0(cid, face, turn=0, stick=False):
    """sprite file for a face: base / open (mouth open) / blink / happy shock angry worried / proud (general), with the
    head turned left (-1) or right (+1) in the image; the general's pointer cards face ahead"""
    if stick:
        return {"base": "general_stick_talk", "open": "general_stick", "blink": "general_stick_talk_blink"}.get(face, "general_stick_m_angry")
    if face == "base": n = "general_talk" if cid == "general" else cid
    elif face == "open": n = "general" if cid == "general" else cid + "_talk"
    elif face == "blink": n = "general_talk_blink" if cid == "general" else cid + "_blink"
    elif face == "proud": n = "general_happy"
    else: n = f"{cid}_m_{face}"
    return n + {0: "", -1: "_l", 1: "_r"}[turn]

G = "field|"
HUG = lambda x0, v=120, clr=14, sway=0: f"hug:{x0}:{COURSE_Z}:{v}:{clr}:{sway}"
GOLD = "line:-400:400:150:190"
SLAP, STK = 24.03, (-33.9, 2.3, -42.5)    # the sticker lands on "dipper"; where it goes on the parked dipper
S = [
 # 0 "He built a jet for the air force, and it couldn't fly in a straight line."
 dict(t=(0.0, 3.33), sc=G + f"d={HUG(300)}|fol=d|fw=0.72|dof=jet:12", c0=(-28, 7.5, 28, -2, 3.5, 0, 41), c1=(-9, 2.8, 13, 2.5, 1.1, 0, 38)),
 # 1 "It's bouncing like a yo-yo!" the general yelled
 dict(t=(3.33, 5.70), sc=G + "d=wob:-55:150:40:30:10:1.0|dof=-6:1.6:-50:14", c0=(-5.4, 0.95, -54.6, -6.0, 2.0, -50, 38), c1=(-5.6, 1.0, -54.0, -6.1, 2.0, -50, 37),
      cast=[C("general", (-6, 0, -50), [(4.62, "angry")], talk=[(3.32, 4.61)], look=[(0, (-30, 30, 150)), (4.75, 0)],
              pose=[(3.36, "wide"), (3.95, "fist"), (4.4, "wide"), (4.8, "hips")], hop=[(3.86, 0, 0, 0.12)])]),
 # 2 "Good." he said.
 dict(t=(5.70, 6.95), sc=G + "dof=-3.8:1.5:-49.6:14", c0=(-3.35, 1.5, -53.0, -3.8, 1.48, -49.6, 34), c1=(-3.5, 1.48, -52.4, -3.8, 1.48, -49.6, 32),
      cast=[C("eng", (-3.8, 0, -49.6), [(6.2, "smirk")], talk=[(5.73, 6.17)], look=[(0, (-6, 1.7, -50)), (6.45, 0)], pose=[(5.75, "point"), (6.5, "")])]),
 # 3 "So why would anyone want a jet that wobbles?"
 dict(t=(6.95, 9.22), sc=G + "d=wob:-33:-20:34:12:4:1.1", c0=(-10, 1.5, -57.5, 6, 7, -20, 52), c1=(-11, 1.9, -59, 8, 9, -20, 54),
      cast=[C("general", (-6, 0, -50), [(0, "shock"), (8.0, "angry")], look=[(0, "eng")], pose=[(0, "wide"), (8.0, "fist")]),
            C("eng", (-3.8, 0, -49.6), [(0, "smirk")], look=[(0, "general"), (8.1, 0)], pose=[(7.4, "shrug")])]),
 # 4 "The air force needed a jet that could sneak past enemy..."  (war room; dives into the model)
 dict(t=(9.22, 11.0), sc="war|dof=3.2:1.0:-0.1:10", ease="in", c0=(2.3, 1.75, 3.6, 3.35, 1.15, -0.1, 54),
      c1=(TW[0] - 0.35, TW[1] + 0.42, TW[2] + 0.55, TW[0], TW[1] + 0.16, TW[2], 36),
      cast=[C("general", (WAR_G[0], 0, WAR_G[1]), [(9.85, "angry")], stick=True),
            C("eng", (2.5, 0, -2.35), [(10.3, "smirk")], look=[(0, "general")]), C("rival", (3.3, 0, -2.45), look=[(0, "general")], pose=[(9.55, "present")])]),
 # 5 "...radar."  (the real enemy radar on its hill, camera still diving)
 dict(t=(11.0, 12.40), sc=G + f"dof={ENEMY[0]}:{EB + 12}:{ENEMY[1]}:10", c0=(ENEMY[0] + 60, EB + 70, ENEMY[1] + 70, ENEMY[0], EB + 14, ENEMY[1], 42),
      c1=(ENEMY[0] + 26, EB + 6, ENEMY[1] + 30, ENEMY[0], EB + 12.5, ENEMY[1], 42)),
 # 6 "Two engineers would each build one, and the loser would never build another."
 dict(t=(12.40, 15.98), sc=G + "dof=-27.6:1.4:-63:14", fit=1, c0=(-22.5, 1.75, -53.5, -27.6, 1.0, -63, 44), c1=(-29, 1.7, -55.0, -27.6, 1.0, -63, 44), sw=-14,
      cast=[C("eng", (-30.2, 0, -62.6), [(14.5, "smirk")], look=[(0, "general"), (14.0, "rival"), (15.0, 0)], pose=[(14.6, "shrug")]),
            C("general", (-27.6, 0, -64.4), [(14.45, "angry")], look=[(0, 0), (12.9, "eng"), (13.9, "rival")], pose=[(12.6, "wide"), (13.6, ""), (14.45, "fist")]),
            C("rival", (-25.0, 0, -62.9), look=[(0, "general"), (14.3, "eng")], pose=[(14.3, "present")])]),
 # 7 "The first engineer's jet flew high, fast, and perfectly straight,"
 dict(t=(15.98, 22.0), sc=G + f"g={GOLD}|t0=15.98|fol=g|gp=pilot|dof=jet:10", c0=(-24, 5, 22, 2, 1, 0, 40), c1=(7.6, 1.15, 5.6, 3.9, 0.55, 0, 38), ease="io"),
 # 8 "with the general's name painted on the nose in gold."
  # 9 "The general called it perfect, and the other one... the dipper,"
 dict(t=(22.0, 24.40), sc=G + f"pg=-44.4:-47.0:0|pd=-29.5:-43.15:{math.pi:.5f}|slap={SLAP}|dof=-35.4:1.5:-42.0:14", fit=1,
      c0=(-35.6, 1.45, -34.2, -35.9, 1.3, -41.8, 44), c1=(-35.0, 1.4, -35.0, -35.5, 1.35, -41.8, 42), sw=-8,
      cast=[C("general", (-35.65, 0, -41.55), [(0, "proud"), (23.4, "angry")], flip=True, look=[(0, "rival"), (23.3, STK)], pose=[(0, "hips"), (23.62, "fist")],
              hop=[(23.68, 0.6, -0.15, 0.26)]),
            C("rival", (-37.35, 0, -41.3), [(22.75, "happy")], look=[(0, "general"), (24.0, STK)], pose=[(22.75, "present")], hop=[(22.7, 0, 0, 0.13)])]),
 # 10 "because its pilot never flew without a sick bag."
 dict(t=(24.40, 27.07), sc=G + "pd=-14:-54:0.25|bags=-9.3:-48.7:20|dof=-10.4:1.3:-47.6:14", c0=(-7.0, 1.6, -41.6, -10.2, 1.35, -48, 40), c1=(-9.4, 1.55, -41.4, -10.2, 1.35, -48, 38), sw=-12,
      cast=[C("pilot", (-10.6, 0, -47.6), [(25.1, "worried"), (26.4, "shock")], look=[(0, (-8.6, 0.3, -48.6)), (26.3, 0)], pose=[(25.1, "down"), (26.4, "up")], hop=[(26.36, 0, 0, 0.14)])]),
 # 11 "Then came the war game. The golden jet was spotted miles away."
 dict(t=(27.07, 29.95), sc="radar|scope=blip|dof=0.4:1.5:-2.0:12", c0=(-0.9, 1.62, 2.2, 0.5, 1.25, -1.8, 56), c1=(-0.5, 1.58, 1.6, 0.55, 1.25, -1.8, 54),
      cast=[C("radar", (1.0, 0, -1.35), [(29.1, "shock")], look=[(0, (0, 1.5, -2.5)), (29.05, 0)], pose=[(29.1, "point")], hop=[(29.06, 0, 0, 0.1)])]),
 # 12 "Practice missile, splat."
 dict(t=(29.95, 31.50), sc=G + f"g={GOLD}|t0=29.95|fol=g|gp=pilot|m1=g:30.2:31.04|dof=jet:9", c0=(-34, 9, 30, -6, 0, 0, 44), c1=(-18, 5, 24, 2, 0, 0, 42)),
 # 13 "The next day, two more. Splat, splat."
 dict(t=(31.50, 33.40), sc=G + "g=line:-400:385:150:190|g2=line:-430:415:150:184|t0=31.5|fol=g|gp=pilot|m1=g:31.8:32.46|m2=g2:32.15:32.84|dof=jet:7",
      c0=(-46, 12, 64, -10, -3, 18, 44), c1=(-30, 9, 58, -6, -3, 18, 44)),
 # 14 "But here's the strange part. The dipper had crossed the border twenty times,"
 dict(t=(33.40, 36.90), sc=G + f"d={HUG(950, 120, 13, 6)}|t0=33.4|fol=d|dof=jet:10", c0=(-20, 6, 22, 3, 2.5, 0, 42), c1=(9, 2.8, 14, 1.5, 1.1, 0, 40)),
 # 15 "and the radar screen hadn't blinked once."
 dict(t=(36.90, 38.98), sc="radar|scope=empty|dof=0.9:1.45:-1.8:12", c0=(2.0, 1.55, 2.2, 0.85, 1.2, -1.7, 52), c1=(1.7, 1.5, 1.6, 0.85, 1.2, -1.7, 50),
      cast=[C("radar", (1.35, 0, -1.2), [(37.6, "worried")], flip=True, look=[(0, (0, 1.5, -2.5)), (37.9, 0)], pose=[(37.6, "shrug")])]),
 # 16 "So the general flew the golden jet himself. Higher, faster,"
  # 17 "and a paint missile turned his golden name bright pink."
 dict(t=(38.98, 45.16), sc=G + "g=line:-200:400:170:150:14|t0=38.98|fol=g|cock=1|cockshock=43.3|m1=g:42.6:43.3|pink=43.3|dof=jet:9",
      c0=(7.8, 2.3, 8.8, 3.4, 0.9, 0, 38), c1=(7.0, 1.0, 5.6, 3.7, 0.5, 0, 36), ease="io"),
 # 18 "You see, radar sees in straight lines, like a flashlight. It can't see behind a hill."
 dict(t=(45.16, 49.40), sc=G + f"night=1|beam=46.6|d={HUG(1000, 60, 12)}", c0=(ENEMY[0] + 60, EB + 75, ENEMY[1] - 70, ENEMY[0] - 260, EB - 10, COURSE_Z, 50),
      c1=(ENEMY[0] + 25, EB + 60, ENEMY[1] - 45, ENEMY[0] - 330, EB - 14, COURSE_Z, 50)),
 # 19 "Fly high and you're lit up for miles,"
 dict(t=(49.40, 51.50), sc=G + "night=1|beam=45|lit=50.3|g=line:900:900:120:120|t0=49.4|fol=g|gp=pilot|dof=jet:8", c0=(-32, 8, 34, 4, 0, 0, 42), c1=(-18, 5, 28, 4, 0, 0, 42)),
 # 20 "but dip behind every hill and you stay in the shadows."
 dict(t=(51.50, 54.10), sc=G + f"night=1|beam=45|d={HUG(880, 110, 12)}|t0=51.5|fol=d|dof=jet:8", c0=(-17, 4.5, 22, 4, 2.2, 0, 42), c1=(-8.5, 2.6, 14.5, 3, 1.7, 0, 40)),
 # 21 "The next morning, the general ordered ten more dippers and a lot more sick bags."
 dict(t=(54.10, 58.40), sc=G + "pd=" + ";".join(f"{x}:-63:-0.9" for x in range(-72, 88, 16)) + "|bags=-1.6:-51.6:30|dof=-4.8:1.4:-50.6:12", ease="io",
      c0=(-4.6, 1.45, -44.5, -4.6, 1.3, -50.8, 40), c1=(14, 7.5, -40, -28, 2.0, -63, 48),
      cast=[C("general", (-6.0, 0, -50.6), [(0, "proud")], pose=[(0, "hips")]),
            C("pilot", (-3.4, 0, -50.9), [(0, "worried"), (56.85, "shock")], look=[(0, "general"), (56.8, 0)], pose=[(0, "down"), (56.85, "up")], hop=[(56.82, 0, 0, 0.15)])]),
]

# ---- framing helpers (cast shots: keep heads and feet in frame)
def _proj(c, p):
    E, T = np.array(c[:3], float), np.array(c[3:6], float); f = T - E; f /= np.linalg.norm(f); rt = np.cross(f, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, f)
    d = np.array(p) - E; z = d @ f
    if z <= 0.05: return 9, 9
    th = math.tan(math.radians(c[6] / 2)); return (d @ rt) / z / (th * 9 / 16), (d @ up) / z / th
def swing(c0, c1, sw):
    ang0 = math.atan2(c0[2] - c1[5], c0[0] - c1[3]) + math.radians(sw); r1 = math.hypot(c1[0] - c1[3], c1[2] - c1[5])
    return (c1[3] + r1 * math.cos(ang0), c1[1], c1[5] + r1 * math.sin(ang0), c1[3], c1[4], c1[5], c1[6])
def _pts(cast):
    out = []
    for c in cast:
        x, y, z = c["pos"]; h = HT[c["cid"]]; out += [(x, y + h * 0.98, z), (x, y + 0.02, z), (x - 0.45, y + h * 0.5, z), (x + 0.45, y + h * 0.5, z)]
    return out
def _fits(c, P, mx=0.8, my=0.86): return all(abs(a) < mx and abs(b) < my for a, b in (_proj(c, p) for p in P))
def fit(c, cast):
    """keep the view direction and target, back the camera off until every head and foot is in frame"""
    P = _pts(cast); d = np.array([c[0] - c[3], c[1] - c[4], c[2] - c[5]], float); k = 1.0
    while not _fits([c[3] + d[0] * k, c[4] + d[1] * k, c[5] + d[2] * k, c[3], c[4], c[5], c[6]], P) and k < 5: k *= 1.05
    return (c[3] + d[0] * k, c[4] + d[1] * k, c[5] + d[2] * k, c[3], c[4], c[5], c[6])
for s in S:
    if s.get("sw"): s["c1"] = swing(s["c0"], s["c1"], s["sw"]); s["arc"] = True
    if s.get("cast") and s.get("fit"):
        s["c0"], s["c1"] = fit(s["c0"], s["cast"]), fit(s["c1"], s["cast"])

# ---- mouth from the voice
_raw = subprocess.run(["ffmpeg", "-v", "error", "-i", VOICE, "-ac", "1", "-ar", "24000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
_v = np.frombuffer(_raw, np.float32); NF = int(len(_v) / 800) + 60
_fr = np.array([np.sqrt(np.mean(_v[f * 800:f * 800 + 800] ** 2)) if f * 800 < len(_v) else 0 for f in range(NF)])
_pk = np.percentile(_fr[_fr > 0.01], 90)
def mouth_open(f):
    a = _fr[min(f + 1, NF - 1)] / _pk
    return a > 0.3 and not (f % 5 == 4 and a < 0.7)

geo = {}
def dims(cid):
    if cid not in geo:
        im = Image.open(KIT + f"cards/{cid}.png"); bb = im.getbbox()
        geo[cid] = (HT[cid] * im.height / (bb[3] - bb[1]), bb[3] / im.height)
    return geo[cid]

def turn_at(s, c, t):
    tg = [q for q in c["look"] if q[0] <= t]
    if not tg or tg[-1][1] == 0: return 0
    tgt = tg[-1][1]
    if isinstance(tgt, str): o = [q for q in s["cast"] if q["cid"] == tgt][0]; tgt = (o["pos"][0], o["pos"][1] + HT[o["cid"]] * 0.8, o["pos"][2])
    a, b = s["t"]; u = min(1, max(0, (t - a) / (b - a))); cam = [s["c0"][k] + (s["c1"][k] - s["c0"][k]) * u for k in range(7)]
    me = (c["pos"][0], c["pos"][1] + HT[c["cid"]] * 0.8, c["pos"][2])
    d = _proj(cam, tgt)[0] - _proj(cam, me)[0]
    if abs(d) < 0.04: return 0
    tr = 1 if d > 0 else -1
    return -tr if c["flip"] else tr

shots, EV = [], []
for i, s in enumerate(S):
    a, b = s["t"]; f0, f1 = round(a * FPS), round(b * FPS)
    cards = []
    for k, c in enumerate(s.get("cast", [])):
        cid = c["cid"]; h, sole = dims(cid); urls, idx, pos, flip = [], [], [], []
        def u(x):
            x = f"cards/{x}.png"
            if x not in urls: urls.append(x)
            return urls.index(x)
        keys = sorted(c["keys"], key=lambda q: q[0]); prev_face, take0 = None, -99
        poses = sorted(c["pose"], key=lambda q: q[0]); xf = []; amp_s, lean_s = 0.0, None
        ph = k * 1.3 + i * 0.7; mot = 0.3 if c["stick"] else 1.0
        for f in range(f0, f1 + TAIL):
            t = f / FPS
            face = [q for q in keys if q[0] <= t][-1][1]
            pose = [q for q in poses if q[0] <= t][-1][1]
            if prev_face is not None and (face, pose) != prev_face: take0 = f
            prev_face = (face, pose)
            x, y, z = c["pos"]
            y += 0.012 * math.sin(2 * math.pi * t / 1.7 + k * 1.3)
            # real jumps: 3 frames crouch, ~10 frames in the air (moving by dx, dz), 5 frames landing squash; after it he
            # stays where he landed
            jsq, jst = 0.0, 0.0
            for (ht, dx, dz, hh) in c["hop"]:
                jf = f - round(ht * FPS); air = 9 + round(hh * 8)
                if jf >= 3 + air: x += dx; z += dz
                elif jf >= 3: ua = (jf - 3) / air; x += dx * ua; z += dz * ua; y += hh * math.sin(math.pi * ua); jst = 0.07 * (1 - 2 * ua) if ua < 0.5 else 0.0
                elif jf >= 0: jsq = 0.06 * math.sin(math.pi * jf / 3)
                lf = jf - 3 - air
                if 0 <= lf < 6: jsq = 0.075 * math.sin(math.pi * lf / 6)
            hf = f - take0
            shown = face
            tk = any(t0 <= t < t1 for t0, t1 in c["talk"])
            if tk and face == "base": shown = "open" if mouth_open(f) else "base"
            elif face == "base" and (f + k * 37 + i * 11) % 105 < 3: shown = "blink"   # a blink every ~3.5 s
            tr = 0 if c["stick"] else turn_at(s, c, t)
            if not os.path.exists(KIT + f"cards/{F(cid, shown, tr, c['stick'], pose)}.png"): print("missing", F(cid, shown, tr, c["stick"], pose)); shown, tr, pose = "base", 0, ""
            idx.append(u(F(cid, shown, tr, c["stick"], pose))); pos.append([round(x, 4), round(y, 4), round(z, 4)]); flip.append(1 if c["flip"] else 0)
            # body acting about the feet: breathing, a bounce on the loud syllables, stretch on the hop then a landing
            # squash, an idle sway, a talking rock, and a lean toward whoever he looks at
            br = 0.011 * math.sin(2 * math.pi * t / 1.9 + ph)
            amp = min(1.0, _fr[min(f + 1, NF - 1)] / _pk) if tk else 0.0
            amp_s += (amp - amp_s) * (0.6 if amp > amp_s else 0.25)
            sy, sx = 1 + br + 0.035 * amp_s, 1 - 0.6 * br - 0.02 * amp_s
            if 0 <= hf < 5: q = math.sin(math.pi * hf / 5); sy -= 0.03 * q; sx += 0.02 * q            # a small take on a new face
            elif 5 <= hf < 10: q = math.sin(math.pi * (hf - 5) / 5); sy += 0.015 * q; sx -= 0.01 * q
            sy += jst - jsq; sx += 0.7 * jsq - 0.5 * jst
            rz = 0.009 * math.sin(2 * math.pi * t / 2.7 + ph) + (0.022 * math.sin(2 * math.pi * t / 0.95 + ph) if tk else 0)
            lean = -0.035 * (-tr if c["flip"] else tr)
            lean_s = lean if lean_s is None else lean_s + (lean - lean_s) * 0.18
            rz += lean_s
            xf.append([round(1 + (sx - 1) * mot, 4), round(1 + (sy - 1) * mot, 4), round(rz * mot, 4)])
        cards.append(dict(urls=urls, h=round(h, 4), sole=round(sole, 4), f0=f0, idx=idx, pos=pos, flip=flip, xf=xf))
    json.dump(dict(cards=cards), open(KIT + f"cards/anim_{i}.json", "w"))
    sc = s["sc"].rstrip("|")
    if "t0=" not in sc: sc += f"|t0={a:.3f}"
    if cards: sc += f"|anim={i}"
    shots.append(dict(i=i, scene=sc, f0=f0, f1=f1, tail=TAIL, hard=False, c0=list(s["c0"]), c1=list(s["c1"]), arc=bool(s.get("arc")), ease=s.get("ease", "out")))

# ---- sound events at the story actions
for t in (30.2, 31.8, 32.15, 42.6): EV.append((t, "missile"))
for t in (31.04, 32.46, 32.84, 43.3): EV.append((t, "splat"))
for t in (0.0, 6.95, 15.98, 33.4, 38.98): EV.append((t, "jet"))
EV.append((46.6, "beam")); EV.append((29.1, "blip")); EV.append((50.3, "blip"))
EV.append((10.95, "whoosh")); EV.append((SLAP, "slap"))
json.dump(sorted(EV), open(SP + "dp/events.json", "w"))
json.dump(shots, open(SP + "dp/shots.json", "w"))
print(len(shots), "shots; last frame", shots[-1]["f1"])
for s in shots:
    print(s["i"], s["f0"], s["f1"], s["scene"][:110])
