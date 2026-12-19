"""The ice-oranges short as a plan in Blender space (metres, Z up): 19 shots timed to the Michael read, the camera per
frame, the set states (ice, frost, sprinklers, fires...) and the flat character cards (pose, face, place).
Pure Python (no bpy), so plan.py can run it outside Blender.

Built to the Rick's Clips research (ricks-clips-check):
- 10-22 shots, ~6-frame dissolves, one hard cut into the quoted line;
- the camera never locked off: push-ins by default, glides between framings;
- faces are drawn states swapped in one frame and held (>= 16 frames), changing about every 3 s;
- startle = ring eyes + sweat drop + arms up in one frame, then a jitter;
- mouths only move on the quoted line; idle figures sway a little;
- a settled last picture."""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
import sys
sys.path.insert(0, HERE)
from layout import *  # noqa

FPS = 30
_TS = open(os.path.join(HERE, "../../iceland-short/src/videos/oranges/timing.ts")).read()
LINES = json.loads(re.search(r"LINES[^=]*= (\[.*?\]);", _TS).group(1))
EV = {k: float(v) for k, v in re.findall(r"(\w+): ([\d.]+)", re.search(r"EV = \{(.*?)\}", _TS).group(1))}
END = float(re.search(r"END = ([\d.]+)", _TS).group(1))
TOTAL = round(END * FPS)
CAPS = json.loads(re.search(r"CAPS: Cap\[\] = (\[.*\]);", open(os.path.join(HERE, "../../iceland-short/src/videos/oranges/captions.ts")).read()).group(1))

def clamp01(x): return max(0.0, min(1.0, x))
def smooth(x): u = clamp01(x); return u * u * (3 - 2 * u)
def glide(u): x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10)
def ease_out(u): return 1 - (1 - clamp01(u)) ** 3
def F(t): return round(t * FPS)
def ramp(t, a, b): return smooth((t - a) / (b - a)) if b > a else float(t >= a)
def L(n, d=0.0): return LINES[n - 1]["s"] + d

# ---------------- the cards ----------------
K_MPP = 1.6 / 1187.0          # metres per sprite pixel (a standing figure is 1.6 m)
CANVAS = (1200, 1500); FOOT_PX = (600, 1464)
HEAD_D = 0.53                  # head width (m)
# head-centre height = (FOOT_PX y - body hy x 1.5) x K_MPP from sprites.json: standing 1.47 since the legs grew 1.25x to Rick's
# proportions (was 1.33 with hy 319.1; now hy 247.9); seated unchanged (hy 461.5)
HEAD_Z = {"stand": 1.47, "seat": 1.04}
def head(x, y, kind="stand", dz=0.0): return (x, y, HEAD_Z[kind] + dz)

# ---------------- cameras ----------------
ASPECT = 1080 / 1920
def _n(v):
    l = math.sqrt(sum(c * c for c in v)) or 1.0
    return tuple(c / l for c in v)
def fr(at, size, az=0.0, el=8.0, fov=40.0, y=0.38, x=0.5):
    """frame point `at` so a head takes `size` of the frame height (size < 0: a fixed distance of -size m), placing it at
    screen (x, y) (from the top-left), seen from azimuth az (deg; 0 = from the lane at -Y looking +Y, + = from +X) and
    elevation el (deg)"""
    th = math.tan(math.radians(fov) / 2)
    d = -size if size < 0 else HEAD_D / (2 * size * th)
    a, e = math.radians(az), math.radians(el)
    dirv = (math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))
    right = (math.cos(a), math.sin(a), 0.0)
    fwd = tuple(-c for c in dirv)
    up = (right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0])
    dy = (0.5 - y) * 2 * th * d; dx = (x - 0.5) * 2 * th * ASPECT * d
    off = tuple(-up[i] * dy - right[i] * dx for i in range(3))
    return dict(at=tuple(at), dir=dirv, d=d, off=off, fov=fov)
def _cam(a, k=1.0, roll=0.0):
    return dict(pos=tuple(a["at"][i] + a["dir"][i] * a["d"] * k for i in range(3)),
                look=tuple(a["at"][i] + a["off"][i] * k for i in range(3)), fov=a["fov"], roll=roll)
def _lerp(a, b, u): return tuple(a[i] + (b[i] - a[i]) * u for i in range(len(a)))
def _mixfr(a, b, u):
    return dict(at=_lerp(a["at"], b["at"], u), dir=_n(_lerp(a["dir"], b["dir"], u)), d=a["d"] + (b["d"] - a["d"]) * u,
                off=_lerp(a["off"], b["off"], u), fov=a["fov"] + (b["fov"] - a["fov"]) * u)
def PF(a, t0, rate=0.0025, roll=0.0):
    """hold framing a with a slow push-in from t0 (the camera never stands still)"""
    return lambda f: _cam(a, math.exp(-rate * max(0, f - F(t0))), roll)
def TF(a, b, t0, t1, ease=smooth, rate=0.0025, roll=0.0):
    """travel from framing a to b between t0 and t1, then keep pushing in"""
    def s(f):
        u = ease((f / FPS - t0) / (t1 - t0))
        return _cam(_mixfr(a, b, u), math.exp(-rate * max(0, f - F(t1))), roll)
    return s
def _mixcam(a, b, k):
    return dict(pos=_lerp(a["pos"], b["pos"], k), look=_lerp(a["look"], b["look"], k), fov=a["fov"] + (b["fov"] - a["fov"]) * k,
                roll=a["roll"] + (b["roll"] - a["roll"]) * k)
def run(keys, f):
    cur = keys[0]["s"](f)
    for k in keys[1:]:
        kf = F(k["t"])
        if f < kf: break
        nxt = k["s"](f)
        cur = nxt if k.get("cut") else _mixcam(cur, nxt, glide((f - kf) / k.get("dur", 12)))
    return cur
def K(t, s, dur=12, cut=False): return dict(t=t, s=s, dur=dur, cut=cut)

# ---------------- face acting: Rick's timing, measured frame by frame on a 30 fps clip of his (scratchpad wf/expr) ----------------
# - faces are drawn states swapped in ONE frame and held 13-55 frames (never under 16 here);
# - blinks are sparse (one every 3-5 s) and short: half, shut, half; the brows never move; nobody blinks while talking;
# - an expression change between different kinds of eyes (half-lid <-> rings <-> full ovals) hides behind two closed
#   frames (a "blink-cut"); a startle (rings) lands at once;
# - the mouth flaps only on quoted lines, inside the words: a new mouth every 1-3 frames (19 drawings in 29 frames
#   in his clip), the open mouth peaking every 4-7 frames, and each clause closes 2 -> 1 -> 0 before the rest face;
#   the talker keeps his expression (talk:<kind> = that face's eyes and brows with the same talk mouths).
# Sprite names used here (make_oranges builds them): blink, blink_half, blink_<kind>, blink_half_<kind>, talk_<0|1|2>,
# talk_<kind>_<0|1|2>.
SHUT = {"content", "blissful", "lol", "laugh", "big_laugh", "giggle", "blink", "eyes_shut", "smug", "sleep"}
RINGS = {"stunned", "wow", "scream", "nervous", "alarmed", "look_up"}
OVALS = {"oh", "worried", "happy"}
STARTLE = {"stunned", "alarmed", "scream"}                 # these land at once (with the sweat drop), no blink-cut
NOBLINK = SHUT | RINGS | {"slit"}                           # eyes already shut or wide: no blinks
# faces with their own blink frames (= ricks_eyes.BLINK_KINDS): their brows and mouth stay through the blink
BLINK_KINDS = {"neutral", "unimpressed", "one_brow", "stern", "worried", "smirk", "angry", "suspicious", "smile", "oh", "bored"}
MIN_HOLD = 16
TALK_HOLD = [2, 1, 2, 2, 3, 1, 2, 1, 2, 3]                  # frames per mouth drawing (mean 1.9)
TALK_ORDER = [1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 2, 1, 0]        # 0 closed, 1 half, 2 open
WORDS = json.load(open(os.path.join(HERE, "../voice/words.json")))

def eye_type(face):
    face = face.split(":")[-1] if face.startswith("talk") else face
    if face in SHUT or face.startswith("blink"): return "shut"
    if face in RINGS: return "ring"
    if face in OVALS: return "oval"
    if face == "slit": return "slit"
    return "lid"

def clauses(t0, t1, gap=0.12):
    """the spoken clauses inside [t0, t1): runs of words with gaps under `gap` s, as frame spans [a, b)"""
    out = []
    for w in WORDS:
        if w["e"] <= t0 or w["s"] >= t1: continue
        a, b = F(max(w["s"], t0)), F(min(w["e"], t1))
        if out and a - out[-1][1] <= round(gap * FPS): out[-1][1] = b
        else: out.append([a, b])
    return [tuple(c) for c in out]

def talk_state(d, n=None, seed=0):
    """the mouth d frames into a clause n frames long: 0 closed, 1 half, 2 open. Starts on 1 or 2 and ends 2, 1, 0."""
    if n is not None and d >= n - 3: return (2, 1, 0)[min(2, d - (n - 3))]
    k = (seed * 5) % len(TALK_ORDER)
    while TALK_ORDER[k] == 0: k = (k + 1) % len(TALK_ORDER)
    t, i = 0, seed % len(TALK_HOLD)
    while t + TALK_HOLD[i % len(TALK_HOLD)] <= d:
        t += TALK_HOLD[i % len(TALK_HOLD)]; i += 1; k += 1
    return TALK_ORDER[k % len(TALK_ORDER)]

def talk(f, seed=0, n=None):
    """the old API: a plain talk frame f frames into a line"""
    return f"talk_{talk_state(f, n, seed)}"

def blinking(f, seed=0):
    """None, or "half" / "shut": a blink every 3-5 s (90 + 0..59 frames), drawn half, shut, half; one in eight is a
    double (the second starts 5 frames after the first)"""
    t = (seed * 37) % 90; i = 0
    while t <= f:
        d = f - t; dbl = (seed * 7 + i * 3) % 8 == 0
        if d < 3: return ("half", "shut", "half")[d]
        if dbl and 5 <= d < 8: return ("half", "shut", "half")[d - 5]
        t += 90 + ((seed * 13 + i * 29) % 60); i += 1
    return None

def keys(track):
    """the track's key frames, each held at least MIN_HOLD frames before the next one lands"""
    out = []
    for t, v in track:
        kf = F(t)
        if out: kf = max(kf, out[-1][0] + MIN_HOLD)
        out.append((kf, v))
    return out

def _blink_name(face, state):
    if face in BLINK_KINDS: return f"blink_{face}" if state == "shut" else f"blink_half_{face}"
    return "blink" if state == "shut" or face in OVALS else "blink_half"

def face_at(track, f, seed=0, blink=True, cut=True):
    """track = [(time_s, face), ...]: the last key at or before f wins (a one-frame swap, then held >= 16 frames).
    "talk" / "talk:<kind>" flaps the mouth inside the spoken words of that stretch (closed between clauses) keeping
    <kind>'s eyes and brows; open-eyed faces blink every 3-5 s; a change between kinds of eyes hides behind 2 shut frames"""
    ks = keys(track)
    i = 0
    for j, (kf, _) in enumerate(ks):
        if kf <= f: i = j
    kf, face = ks[i]
    nxt = ks[i + 1] if i + 1 < len(ks) else None
    if face.startswith("talk"):
        expr = face.split(":")[1] if ":" in face else None
        end = nxt[0] if nxt else 10 ** 9
        st = 0
        for c, (a, b) in enumerate(clauses(kf / FPS, end / FPS)):
            if a <= f < b: st = talk_state(f - a, b - a, seed + c); break
        name = f"talk_{expr}_{st}" if expr else f"talk_{st}"
        if cut and nxt and _cuts(face, nxt[1]) and nxt[0] - 2 <= f < nxt[0]: return _blink_name(expr or "neutral", "shut")
        return name
    if face == "sleep": return "blink"
    if cut and nxt and _cuts(face, nxt[1]) and nxt[0] - 2 <= f < nxt[0] and f - kf >= 4:
        return _blink_name(face, "shut")
    if blink and face not in NOBLINK and f - kf >= 4 and not (nxt and nxt[0] - f <= 3):
        b = blinking(f, seed)
        if b: return _blink_name(face, b)
    return face

def _cuts(a, b):
    """a blink-cut between two open-eyed faces with different kinds of eyes (not into a startle)"""
    ta, tb = eye_type(a), eye_type(b)
    bb = b.split(":")[-1]
    return ta != "shut" and tb != "shut" and ta != tb and bb not in STARTLE

def pose_at(track, f):
    p = track[0][1]
    for t, v in track:
        if F(t) <= f: p = v
    return p

def lean(track, f, ease=3):
    """a held whole-card roll (deg) for leans: [(time_s, angle), ...], each change eased over `ease` frames (his leans
    take 2-4 frames and hold 8-25 deg). The card pivots at the feet: 10 deg moves the head ~0.57 heads sideways."""
    a = track[0][1]
    for t, v in track[1:]:
        u = clamp01((f - F(t)) / ease)
        if u <= 0: break
        a = a + (v - a) * smooth(u)
    return a

def jitter(f, amp=0.012, seed=0):
    """strain (trembling): a whole-figure vibration of a few pixels per frame. Not at rest, not on a startle (his
    startled heads move < 0.6 px per frame)."""
    return (amp * math.sin(f * 2.7 + seed * 1.3) * math.cos(f * 1.9), amp * 0.6 * math.sin(f * 3.3 + seed))
def sway(f, seed=0):
    """a figure at rest is near-still: a slow sway (0.7 deg, 1.9 s) and a breathing bob (0.6 %, 2 s: about +-0.02 head
    widths at the head, like his captain's 4.6 px at W = 117 px)"""
    return dict(tilt=0.7 * math.sin(2 * math.pi * f / 57 + seed), sy=1 + 0.006 * math.sin(2 * math.pi * f / 60 + seed * 2))
def pop(track, f):
    """a tiny squash as a new face lands (his faces swap cleanly: kept very small)"""
    sq = 1.0
    for t, _ in track[1:]:
        d = f - F(t)
        if 0 <= d <= 12: sq *= 1 + (0.985 - 1) * math.exp(-d / 3) * math.cos(d * 0.55)
    return sq
def walk(f, a, b, t0, t1):
    """walk from a to b between t0 and t1: position, walk frame, bob"""
    u = clamp01((f / FPS - t0) / (t1 - t0))
    p = _lerp(a, b, u)
    moving = 0 < u < 1
    k = int(f / 4) % 4
    return p, (f"walk{k + 1}" if moving else None), (0.02 * abs(math.sin(math.pi * f / 8)) if moving else 0.0)

def card(cid, pos, pose, face, seed=0, sweat=False, push=0.0, still=False, dz=0.0, sx=1.0, sy=1.0, tilt=0.0, f=0, jit=0.0):
    sw = sway(f, seed) if not still else dict(tilt=0.0, sy=1.0)
    x, y = pos[0], pos[1]
    if jit: jx, jz = jitter(f, jit, seed); x += jx; dz += jz
    return dict(cid=cid, x=x, y=y, dz=dz, pose=pose, face=face, sweat=sweat, push=push, sx=sx, sy=sy * sw["sy"], tilt=tilt + sw["tilt"])

# ---------------- set state defaults ----------------
def base_set(**kw):
    s = dict(ice=0.0, frost=0.0, crack=0.0, farmer_on=0.0, neigh_on=0.0, fires=[0.0] * len(BARRELS), choke=0.0, valve=0.0,
             thermos=None, warmer=None, truck=0.0, glow=0.0)
    s.update(kw); return s

# ---------------- shots ----------------
FA, NE = "farmer", "neigh"
FR1, FR2, FR3 = "fr1", "fr2", "fr3"
CH = CHAIRS
SH = [  # (id, start s, rig)
    (1, 0.0, "night"), (2, L(2), "dusk"), (3, L(3), "dusk"), (4, L(4), "dusk"), (5, L(5), "dusk"), (6, L(6), "night"),
    (7, L(7), "night"), (8, L(8), "late"), (9, EV["pump"] - 0.15, "late"), (10, L(9), "sunrise"), (11, L(10), "sunrise"),
    (12, L(11), "explain"), (13, L(12), "explain"), (14, EV["orange12"] - 0.25, "explain"), (15, L(13), "night"),
    (16, EV["liquid"] - 0.2, "night"), (17, EV["same"] - 0.12, "explain"), (18, L(14), "dusk"), (19, L(15), "night"),
]
SHOTS = []
for i, (sid, a, rig) in enumerate(SH):
    b = SH[i + 1][1] if i + 1 < len(SH) else END
    SHOTS.append(dict(id=sid, a=F(a), b=F(b), t0=a, rig=rig))
HARD = {5}          # a hard cut INTO these shots (the quoted line); every other join is a 6-frame dissolve
JOINS = [dict(f=s["a"], frm=SHOTS[i]["id"], to=s["id"], d=0 if s["id"] in HARD else 6) for i, s in enumerate(SHOTS[1:])]
def shot_at(f):
    for s in SHOTS:
        if s["a"] <= f < s["b"]: return s
    return SHOTS[-1]
def sh(i): return SHOTS[i - 1]["t0"]

# marks
FA_HERO = (-3.85, -5.75)       # the farmer beside his front tree (the hero orange at his right)
NE_HERO = (3.85, -5.75)        # the neighbour beside his front tree
FA_VALVE = (VALVE[0] - 0.72, VALVE[1] - 0.05)
NE_BARREL0 = (BARRELS[0][0] + 0.95, BARRELS[0][1] - 0.55)
FENCE_FA, FENCE_NE = (-0.72, -7.1), (0.72, -7.1)
SEATS = [(c[0], c[1]) for c in CH]
PUMP_STAND = (PUMP[0] - 1.2, PUMP[1] + 1.15)

CAMS = {
    # 1 hook: high over the glittering iced orchard at night, down the rows to the farmer beside his glazed tree
    1: [K(0, TF(fr((-9, 10, 1.5), -30, -18, 24, 52, 0.46), fr(head(*FA_HERO), 0.12, 22, 5, 44, 0.40, 0.40), 0, EV["covered"] + 0.7, smooth, 0.002))],
    # 2 dusk: both groves, then the two farmers at the fence looking at the sky
    2: [K(sh(2), TF(fr((0, 2, 1.6), -18, 0, 10, 50, 0.48), fr((0, -7.1, 1.1), -6.2, 0, 6, 44, 0.44), sh(2), EV["night"] + 0.9, smooth, 0.002))],
    # 3 the neighbour lights his barrels with a torch; then the line of fires between his trees
    3: [K(sh(3), PF(fr(head(*NE_BARREL0), 0.12, -28, 6, 44, 0.40, 0.58), sh(3), 0.003)),
        K(EV["trees"] - 0.35, PF(fr((9, -3, 1.2), -13, -32, 9, 48, 0.5), EV["trees"], 0.002), 16)],
    # 4 the farmer at his valve; pull back as his sprinklers burst on
    4: [K(sh(4), PF(fr(head(*FA_VALVE), 0.14, 28, 5, 42, 0.40, 0.44), sh(4), 0.003)),
        K(EV["sprinklers"] - 0.25, PF(fr((-6, -3, 1.6), -11, 24, 8, 48, 0.5), EV["sprinklers"], 0.002), 14)],
    # 5 hard cut: the neighbour, close: "You're watering them? It's freezing!" (the farmer's spraying trees behind)
    5: [K(sh(5), PF(fr(head(*FENCE_NE), 0.2, 22, 3, 40, 0.42, 0.62), sh(5), 0.004))],
    # 6 midnight: in to the hero orange as the ice glazes over it
    6: [K(sh(6), TF(fr(HERO_ORANGE, -2.6, 12, 4, 44, 0.45), fr(HERO_ORANGE, -0.78, 22, 2, 40, 0.46), sh(6), EV["candy"] + 0.5, smooth, 0.002))],
    # 7 the neighbour laughs and waves his friends over; they arrive with chairs and snacks
    7: [K(sh(7), PF(fr(head(5.4, -8.4), 0.13, -30, 5, 44, 0.40, 0.45), sh(7), 0.003)),
        K(EV["friends"] - 0.2, PF(fr((7.4, -9.4, 1.0), -8.4, -18, 8, 46, 0.46), EV["friends"], 0.002), 18)],
    # 8 three a.m.: the friends asleep in their chairs
    8: [K(sh(8), PF(fr((8.4, -9.7, 0.95), -6.2, -16, 10, 44, 0.48), sh(8), 0.003))],
    # 9 the pump chokes; the farmer runs out in his pajamas and keeps it going
    9: [K(sh(9), PF(fr((PUMP[0], PUMP[1] + 0.6, 0.8), -2.8, 12, 8, 44, 0.48), sh(9), 0.004)),
        K(EV["runs"] - 0.3, PF(fr((PUMP[0] - 2.5, PUMP[1] + 1.2, 1.0), -7.5, 16, 6, 46, 0.5), EV["runs"], 0.002), 14),
        K(EV["keep"] - 0.25, PF(fr(head(*PUMP_STAND), 0.14, 22, 5, 42, 0.40, 0.42), EV["keep"], 0.003), 12)],
    # 10 sunrise: he cracks the ice; in to the perfect orange; out to his face
    10: [K(sh(10), PF(fr((-3.4, -5.4, 1.45), -2.7, 16, 4, 44, 0.42), sh(10), 0.002)),
         K(EV["orange"] - 0.3, PF(fr(HERO_ORANGE, -1.0, 14, 2, 40, 0.45), EV["orange"], 0.003), 16),
         K(EV["fine"] - 0.25, PF(fr(head(*FA_HERO), 0.16, 24, 4, 42, 0.40, 0.42), EV["fine"], 0.003), 12)],
    # 11 next door: the neighbour's frosted orange, then his face as it sinks in
    11: [K(sh(11), PF(fr(NEIGH_ORANGE, -1.1, -14, 3, 42, 0.45), sh(11), 0.003)),
         K(EV["frozen"] - 0.4, PF(fr(head(*NE_HERO), 0.15, -26, 4, 42, 0.40, 0.58), EV["frozen"], 0.003), 10)],
    # 12 why? crane up over both groves: glazed on one side, frosted on the other
    12: [K(sh(12), TF(fr((0, 3, 1.0), -16, 0, 12, 48, 0.56), fr((0, 4, 0.0), -34, 0, 38, 50, 0.5), sh(12), EV["latent"] + 0.8, smooth, 0.0015))],
    # 13 macro: water freezing on the orange gives off heat
    13: [K(sh(13), PF(fr(HERO_ORANGE, -0.62, 26, 6, 38, 0.47), sh(13), 0.003))],
    # 14 the two thermometers: air below zero, the orange at zero
    14: [K(sh(14), PF(fr((-3.2, -5.9, 1.15), -2.9, 10, 4, 44, 0.45), sh(14), 0.0025))],
    # 15 a friend clicks his hand warmer
    15: [K(sh(15), PF(fr(head(*SEATS[1], "seat"), 0.15, -22, 6, 42, 0.42, 0.5), sh(15), 0.003))],
    # 16 macro: the warmer turns to crystals and glows
    16: [K(sh(16), PF(fr((0, 0, 0), -0.5, -20, 18, 40, 0.5), sh(16), 0.004))],      # re-aimed at the warmer in film.py
    # 17 same trick: the glazed orange
    17: [K(sh(17), PF(fr(HERO_ORANGE, -0.72, -10, 3, 40, 0.46), sh(17), 0.004))],
    # 18 next cold night: the neighbour's sprinklers are on first
    18: [K(sh(18), PF(fr((0, -4, 1.4), -12, 0, 8, 48, 0.5), sh(18), 0.002)),
         K(EV["sprinklers2"] - 0.3, PF(fr(head(4.8, -7.6), 0.1, -16, 6, 46, 0.42, 0.55), EV["sprinklers2"], 0.002), 16)],
    # 19 the fires warm his hands (settled last picture)
    19: [K(sh(19), PF(fr((3.5, -6.45, 1.1), -3.3, -10, 5, 44, 0.45), sh(19), 0.002))],
}
WARMER_AT = (SEATS[1][0] + 0.45, SEATS[1][1] - 0.6, 0.55)      # the 3D warmer prop for the macro (on the cooler lid)

def cam_at(sid, f):
    keys = CAMS[sid]
    if sid == 16:
        keys = [K(sh(16), PF(fr(WARMER_AT, -0.5, -20, 22, 40, 0.5), sh(16), 0.004))]
    if sid == 19:   # the last picture settles: the push eases to a stop
        T0 = TOTAL - 30; d = f - T0
        if d > 0: f = T0 + min(d, 30) - min(d, 30) ** 2 / 60
    return run(keys, f)

# ---------------- what is in each shot ----------------
def shot_state(sid, f):
    t = f / FPS
    S = base_set(); C = []
    if sid == 1:
        S.update(ice=1.0, farmer_on=1.0, fires=[1.0] * 5, valve=1.0)
        C.append(card(FA, FA_HERO, "hips", face_at([(0, "smile"), (EV["ice"], "content")], f, 1), 1, f=f))
    elif sid == 2:
        C.append(card(FA, FENCE_FA, pose_at([(0, "cross"), (EV["harvest"], "shrug")], f),
                      face_at([(0, "neutral"), (EV["coldest"], "unimpressed"), (EV["freeze"] - 0.1, "oh")], f, 1), 1, f=f))
        C.append(card(NE, FENCE_NE, "hips", face_at([(0, "neutral"), (EV["night"], "suspicious"), (EV["freeze"], "nervous")], f, 2), 2, f=f))
    elif sid == 3:
        lit = [ramp(t, EV["lights"] + 0.15, EV["lights"] + 0.55), ramp(t, EV["fires"] + 0.35, EV["fires"] + 0.75),
               ramp(t, EV["trees"] - 0.2, EV["trees"] + 0.2), ramp(t, EV["fires"] + 0.6, EV["fires"] + 1.0), ramp(t, EV["trees"], EV["trees"] + 0.4)]
        S.update(fires=lit)
        C.append(card(NE, NE_BARREL0, "torch", face_at([(0, "neutral"), (EV["lights"] + 0.2, "smirk")], f, 2), 2, f=f))
    elif sid == 4:
        v = ramp(t, EV["switches"] - 0.1, EV["sprinklers"] - 0.1)
        S.update(fires=[1.0] * 5, valve=v, farmer_on=ramp(t, EV["sprinklers"] - 0.15, EV["sprinklers"] + 0.35))
        C.append(card(FA, FA_VALVE, "valve", face_at([(0, "neutral"), (EV["sprinklers"], "smile")], f, 1), 1, f=f))
    elif sid == 5:
        S.update(fires=[1.0] * 5, farmer_on=1.0, valve=1.0)
        q = (EV["q1"], EV["q1e"])
        # the quoted line keeps one expression per clause (his chef held one face for 37 talking frames): a raised brow
        # on "You're watering them?", rings on "It's freezing!" (the switch hides in the pause behind 2 shut frames)
        C.append(card(NE, FENCE_NE, pose_at([(0, "hips"), (q[0] + 0.15, "shrug"), (EV["freezing2"] - 0.1, "both_up")], f),
                      face_at([(0, "talk:one_brow"), (q[1] + 0.05, "unimpressed")], f, 2), 2, f=f))
    elif sid == 6:
        S.update(fires=[1.0] * 5, farmer_on=1.0, valve=1.0, ice=0.12 + 0.88 * ramp(t, sh(6) + 0.2, EV["candy"] + 0.2))
    elif sid == 7:
        S.update(fires=[1.0] * 5, farmer_on=1.0, valve=1.0, ice=1.0, truck=1.0)
        C.append(card(NE, (5.4, -8.4), pose_at([(0, "hips"), (EV["calls"], "wave"), (EV["watch"], "hips")], f),
                      face_at([(0, "big_laugh"), (EV["calls"] + 0.1, "laugh"), (EV["snacks"], "giggle")], f, 2), 2, f=f))
        starts = [(12.2, -10.9), (13.0, -11.3), (13.8, -10.8)]
        for i, cid in enumerate((FR1, FR2, FR3)):
            ta, tb = EV["friends"] - 0.1 + i * 0.12, EV["watch"] + 0.1 + i * 0.12
            if t < tb:
                p, wk, bob = walk(f, starts[i], SEATS[i], ta, tb)
                if f / FPS < ta: p = starts[i]
                C.append(card(cid, p, wk or "rest", face_at([(0, "smile")], f, 3 + i), 3 + i, f=f, dz=bob))
            else:
                ps = "seat_chips" if (cid != FR2 and t >= EV["snacks"]) else "seat_rest"
                fc = face_at([(0, "smile"), (EV["snacks"] + 0.1 * i, "giggle" if i != 1 else "laugh")], f, 3 + i)
                C.append(card(cid, SEATS[i], ps, fc, 3 + i, push=0.4, f=f))
    elif sid == 8:
        S.update(fires=[0.55] * 5, farmer_on=1.0, valve=1.0, ice=1.0)
        for i, cid in enumerate((FR1, FR2, FR3)):
            C.append(card(cid, SEATS[i], "seat_rest", "blissful" if i == 1 else "blink", 3 + i, push=0.4, f=f))
    elif sid == 9:
        choke = ramp(t, EV["chokes"] - 0.05, EV["chokes"] + 0.15) * (1 - ramp(t, EV["keep"] + 0.1, EV["going"] + 0.1))
        S.update(fires=[0.5] * 5, valve=1.0, ice=1.0, choke=choke, farmer_on=1.0 - 0.75 * choke)
        if t >= EV["runs"] - 0.6:
            p, wk, bob = walk(f, (PUMP_STAND[0] - 5.0, PUMP_STAND[1] + 0.8), PUMP_STAND, EV["runs"] - 0.6, EV["keep"] - 0.35)
            strain = EV["keep"] - 0.3 <= t < EV["going"] + 0.15
            ps = wk or ("crank" if t >= EV["keep"] - 0.35 else "rest")
            C.append(card("farmpj", p, ps, face_at([(0, "nervous"), (EV["going"] + 0.2, "content")], f, 1, blink=False), 1,
                          f=f, dz=bob, jit=0.012 if strain else 0.0))
    elif sid == 10:
        S.update(ice=1.0, crack=ramp(t, EV["cracks"] + 0.05, EV["cracks"] + 0.9))
        C.append(card(FA, FA_HERO, pose_at([(0, "rest"), (EV["cracks"] - 0.12, "crack"), (EV["orange"] + 0.3, "rest")], f),
                      face_at([(0, "neutral"), (EV["orange"], "oh"), (EV["fine"], "content")], f, 1), 1, f=f))
    elif sid == 11:
        S.update(ice=1.0, crack=1.0, frost=1.0)
        # his startle: ring eyes and the sweat drop on the same frame, the arms 11 frames later, the drop held 37
        # frames (1.23 s); no jitter (his startled heads hardly move)
        d = f - F(EV["frozen"] - 0.05); startle = d >= 0
        C.append(card(NE, NE_HERO, "both_up" if d >= 11 else "rest", face_at([(0, "neutral"), (EV["frozen"] - 0.05, "stunned")], f, 2, blink=not startle),
                      2, sweat=0 <= d < 37, f=f))
    elif sid == 12:
        S.update(ice=1.0, frost=1.0)
        C.append(card(FA, (-1.4, -6.9), "hips", face_at([(0, "smirk")], f, 1), 1, f=f))
        C.append(card(NE, (1.4, -6.9), "cross", face_at([(0, "unimpressed")], f, 2), 2, f=f))
    elif sid == 13:
        S.update(ice=1.0, farmer_on=1.0, glow=ramp(t, EV["gives"] - 0.1, EV["heat"] + 0.3) * (1 - 0.6 * ramp(t, EV["heat"] + 1.2, EV["new"] + 0.8)))
    elif sid == 14:
        S.update(ice=1.0, farmer_on=1.0, thermos=(-2.0 - 4.0 * ramp(t, sh(14), EV["zero"]), 0.0), glow=0.25)
        C.append(card(FA, (-4.35, -6.55), "present", face_at([(0, "neutral"), (EV["zero"], "smirk")], f, 1), 1, f=f))
    elif sid == 15:
        S.update(ice=1.0, farmer_on=1.0, fires=[0.8] * 5)
        C.append(card(FR1, SEATS[0], "seat_rest", face_at([(0, "neutral")], f, 3), 3, push=0.4, f=f))
        C.append(card(FR2, SEATS[1], "seat_warmer", face_at([(0, "neutral"), (EV["clicked"], "oh"), (EV["hand"] + 0.3, "smile")], f, 4), 4, push=0.4, f=f))
        C.append(card(FR3, SEATS[2], "seat_rest", face_at([(0, "neutral"), (EV["clicked"] + 0.15, "suspicious")], f, 5), 5, push=0.4, f=f))
    elif sid == 16:
        S.update(fires=[0.8] * 5, warmer=ramp(t, EV["liquid"] + 0.1, EV["crystals"] + 0.5), glow=0.0)
    elif sid == 17:
        S.update(ice=1.0, farmer_on=1.0, glow=0.55 + 0.25 * math.sin(t * 5))
    elif sid == 18:
        S.update(neigh_on=ramp(t, EV["sprinklers2"] - 0.2, EV["sprinklers2"] + 0.3))
        C.append(card(FA, (-2.6, -7.9), "cross", face_at([(0, "neutral"), (EV["sprinklers2"], "oh"), (EV["first"], "smile")], f, 1), 1, f=f))
        C.append(card(NE, (4.8, -7.6), pose_at([(0, "rest"), (EV["sprinklers2"] - 0.1, "hips")], f), face_at([(0, "neutral"), (EV["sprinklers2"], "smirk")], f, 2), 2, f=f))
    elif sid == 19:
        S.update(neigh_on=1.0, fires=[1.0, 0, 0, 0, 0])
        C.append(card(NE, NE_BARREL0, "warm", face_at([(0, "content"), (EV["hands"] - 0.1, "blissful")], f, 2), 2, f=f))
    return S, C

def frame_job(sid, f):
    s = SHOTS[sid - 1]
    S, C = shot_state(sid, f)
    return dict(f=f, shot=sid, rig=s["rig"], cam=cam_at(sid, f), set=S, cards=C)

def jobs():
    """every render: the main picture of each frame, plus the outgoing shot's picture during a dissolve"""
    out = []
    for f in range(TOTAL):
        s = shot_at(f)
        out.append(dict(frame_job(s["id"], f), tag="m"))
        for j in JOINS:
            if j["d"] and j["f"] <= f < j["f"] + j["d"]:
                out.append(dict(frame_job(j["frm"], f), tag="d", alpha=(f - j["f"] + 1) / (j["d"] + 1)))
    return out
