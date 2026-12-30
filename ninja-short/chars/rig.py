"""Acting for the ninja cast: named body poses, keyframed action clips, walk / tiptoe / run cycles, breathing, and the
per-frame renderer. A track is a function t -> pose (a RIG dict for cast.py); frame() draws one pose, dedupes it by
content and queues the PNG; flush() renders the queue with 4 Chromium workers.

Arm numbers are ((elbow out, down), (hand out, down)) from the shoulder, "out" = away from the body (cast.RIG).
The research behind the timing (ricks-clips-check): bodies move on every frame (P076); a hit goes from its raised pose to
contact in 1-4 frames (P082) with smear copies on the fastest moves (P086); event moves take ~1.4 s, quick body reactions
~0.9 s (P084); idle figures only sway a little (P081)."""
import hashlib, math, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import cast
from cast import RIG, FACE

ARM = {
    "rest": ((40, 80), (27, 158)), "hang": ((30, 86), (20, 166)),
    "up": ((55, -45), (60, -150)), "flailA": ((85, -20), (140, -95)), "flailB": ((85, 25), (160, 5)),
    "out": ((80, 10), (160, 0)), "reach": ((70, 34), (150, 46)), "point": ((82, -4), (178, -26)),
    "hip": ((66, 54), (14, 104)), "belly": ((46, 86), (-36, 126)), "mouth": ((44, 40), (-52, -72)),
    "eye": ((60, -8), (-22, -122)), "scratch": ((78, -60), (-4, -214)), "stretch": ((54, -84), (66, -200)),
    "hug": ((46, 62), (-74, 40)), "sneak": ((62, 30), (46, -32)), "climb": ((40, -112), (30, -204)),
    "grab": ((56, 72), (112, 150)), "brace": ((70, 60), (120, 120)), "wave": ((80, -40), (110, -150)),
    "sip": ((40, 52), (-82, -44)), "cupdown": ((40, 70), (-20, 92)), "shrug": ((70, 30), (90, -40)),
    "spear": ((48, 46), (68, 15)), "spear_back": ((36, 58), (24, 44)), "thrust": ((62, 4), (166, -8)),
    "fan": ((54, 52), (78, -1)), "fanpoint": ((74, -8), (168, -36)),
}
FEET0 = ((0, 0), (0, 0))
REST = {}
VB = {}


def rest(cid, fan=True):
    k = (cid, fan)
    if k not in REST:
        RIG.clear(); FACE["fan"] = None if fan else "off"; d = cast.CHARS[cid](); FACE["fan"] = None
        REST[k] = dict(a0=d.rest[0], a1=d.rest[1], feet=FEET0, bob=0, shift=0, lean=0, head=(0, 0, 0))
        VB[cid] = d.vb
    return dict(REST[k])


def P(cid, **kw):
    """a full pose: the rest pose of cid with overrides; arms may be names from ARM. fan="off": the shogun's empty hand"""
    p = rest(cid, kw.get("fan") != "off")
    for k, v in kw.items():
        p[k] = ARM[v] if isinstance(v, str) and k in ("a0", "a1") else v
    return p


def lerp(a, b, u):
    if isinstance(a, (int, float)) and isinstance(b, (int, float)): return a + (b - a) * u
    if isinstance(a, (tuple, list)) and isinstance(b, (tuple, list)) and len(a) == len(b): return tuple(lerp(x, y, u) for x, y in zip(a, b))
    return a if u < 1 else b


EASE = {"io": lambda u: u * u * (3 - 2 * u), "lin": lambda u: u, "out": lambda u: 1 - (1 - u) ** 2.4, "in": lambda u: u ** 2.2,
        "snap": lambda u: 1 - (1 - u) ** 4, "hold": lambda u: 0.0,
        "back": lambda u: 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2}   # overshoots and settles


def keys(*ks):
    """ks = (t, pose[, ease]) ... -> track t -> pose; the ease belongs to the segment that ends at that key"""
    def tr(t):
        if t <= ks[0][0]: return dict(ks[0][1])
        for a, b in zip(ks, ks[1:]):
            if a[0] <= t < b[0]:
                u = EASE[b[2] if len(b) > 2 else "io"]((t - a[0]) / (b[0] - a[0]))
                return {k: lerp(a[1].get(k), b[1].get(k), u) if k in a[1] else b[1][k] for k in set(a[1]) | set(b[1])}
        return dict(ks[-1][1])
    return tr


def add(p, **kw):
    """offsets on top of a pose: numbers add, tuples add element-wise"""
    q = dict(p)
    for k, v in kw.items():
        q[k] = lerp(q[k], v, 1) if k not in q else _plus(q[k], v)
    return q


def _plus(a, b):
    if isinstance(a, (tuple, list)): return tuple(_plus(x, y) for x, y in zip(a, b))
    return a + b


# ------------------------------------------------------------------ cycles (f = frame number in the shot)
def walk(p, f, period=16, stride=22, lift=28, swing=1.0):
    ph = 2 * math.pi * f / period
    n = (math.cos(ph) * stride, max(0, math.sin(ph)) * lift); r = (-math.cos(ph) * stride, max(0, -math.sin(ph)) * lift)
    q = dict(p); q["feet"] = (n, r); q["bob"] = p.get("bob", 0) - 5 * abs(math.sin(ph))
    q["lean"] = p.get("lean", 0) + 1.5 * math.sin(ph)
    s = 14 * swing * math.cos(ph)   # arms swing against the legs
    for k, sg in (("a0", 1), ("a1", -1)):
        (eo, ed), (ho, hd) = q[k]; q[k] = ((eo + sg * s * 0.4, ed), (ho + sg * s, hd - abs(s) * 0.3))
    return q


def tiptoe(p, f, period=26):
    """sneaking: big slow knee-high steps on the toes, body low and forward, hands up like paws"""
    q = walk(p, f, period, stride=26, lift=44, swing=0.25)
    q["bob"] += 14; q["lean"] += -6; q["head"] = _plus(q.get("head", (0, 0, 0)), (0, 0, 6 + 4 * abs(math.sin(2 * math.pi * f / period))))
    return q


def run(p, f, period=10):
    q = walk(p, f, period, stride=34, lift=52, swing=2.2); q["lean"] += -9; q["bob"] += 4
    return q


def breathe(p, f, seed=0):
    """the small idle sway every figure keeps (P081): shoulders rise and fall, the weight shifts, hands drift"""
    t = f / 30 + seed * 1.7
    q = dict(p); q["bob"] = p.get("bob", 0) + 2.2 * math.sin(t * 2.1)
    q["lean"] = p.get("lean", 0) + 1.2 * math.sin(t * 0.9 + 1)
    for k, ph in (("a0", 0.0), ("a1", 1.3)):
        (eo, ed), (ho, hd) = q[k]; q[k] = ((eo, ed), (ho + 3 * math.sin(t * 1.3 + ph), hd + 2 * math.sin(t * 2.1)))
    return q


def shiver(p, f):
    q = dict(p); q["shift"] = p.get("shift", 0) + 3 * math.sin(f * 2.3); q["bob"] = p.get("bob", 0) + 2 * abs(math.sin(f * 1.7))
    q["head"] = _plus(q.get("head", (0, 0, 0)), (2.5 * math.sin(f * 2.9), 0, 0))
    return q


def flail(p, f, period=7, amp=1.0):
    """arms windmilling and legs kicking (a slip, a fall): two arm poses blended back and forth, out of step"""
    u0 = 0.5 + 0.5 * math.sin(2 * math.pi * f / period); u1 = 0.5 + 0.5 * math.sin(2 * math.pi * f / period + 2.2)
    q = dict(p)
    q["a0"] = lerp(ARM["flailA"], ARM["up"], u0); q["a1"] = lerp(ARM["flailB"], ARM["flailA"], u1)
    k = math.sin(2 * math.pi * f / (period * 1.3))
    q["feet"] = ((-20 + 30 * k, 30 + 26 * k), (20 - 30 * k, 30 - 26 * k))
    return q


def smear(track, t, k, dt=(1 / 30, 2 / 30), ops=(0.32, 0.16)):
    """ghost copies of arm k at the last frames' positions (only when it moved far)"""
    p = track(t)
    g = []
    for d_, op in zip(dt, ops):
        q = track(t - d_)
        if math.dist(q[f"a{k}"][1], p[f"a{k}"][1]) > 22: g.append((k, q[f"a{k}"], op))
    if g: p = dict(p); p["ghost"] = tuple(g)
    return p


# ------------------------------------------------------------------ drawing frames
QUEUE = {}   # png path -> svg text


def _round(v):
    if isinstance(v, float): return round(v)
    if isinstance(v, (tuple, list)): return tuple(_round(x) for x in v)
    return v


def frame(cid, pose, face="", turn=0, res=0.8, outdir="cards/rig", kit=""):
    """the PNG (kit-relative url) for one pose + face of cid. face: '', blink, talk, talk2, talk_blink, m_<mood>"""
    RIG.clear(); RIG.update({k: _round(v) for k, v in pose.items() if v is not None})
    FACE.update(walk=None, spear=None, fan="off" if pose.get("fan") == "off" else None)
    FACE["turn"] = turn
    FACE["blink"], FACE["talk"], FACE["happy"] = "blink" in face, (2 if "talk2" in face else "talk" in face), False
    FACE["mood"] = face[2:] if face.startswith("m_") else None
    d = cast.CHARS[cid]()
    svg = cast.rig_svg(d, d.rbot, res)
    RIG.clear(); FACE.update(blink=False, talk=False, mood=None, turn=0, fan=None)
    h = hashlib.sha1(svg.encode()).hexdigest()[:14]
    url = f"{outdir}/{cid}_{h}.png"
    if not os.path.exists(kit + url): QUEUE[kit + url] = svg
    return url


def dims(cid, h, sole):
    """card height and sole of rig frames from the rest card's (rig frames add a margin on the sides and the top)"""
    rest(cid); H = VB[cid][3]
    return h * (H + cast.RIG_MT) / H, (sole * H + cast.RIG_MT) / (H + cast.RIG_MT)


def flush(workers=4):
    if not QUEUE: return 0
    import tempfile
    tmp = tempfile.mkdtemp(prefix="rig_")
    items = list(QUEUE.items()); QUEUE.clear()
    for p, _ in items: os.makedirs(os.path.dirname(p), exist_ok=True)
    chunks = [items[i::workers] for i in range(workers)]
    procs = []
    for ci, ch in enumerate(chunks):
        if not ch: continue
        args = []
        for j, (png, svg) in enumerate(ch):
            fn = f"{tmp}/{ci}_{j}.svg"; open(fn, "w").write(svg); args += [fn, png]
        procs.append(subprocess.Popen(["node", os.path.join(HERE, "../../dipper-short/chars2d/render_svg.js"), "1"] + args))
    for pr in procs:
        if pr.wait() != 0: raise SystemExit("rig render failed")
    return len(items)
