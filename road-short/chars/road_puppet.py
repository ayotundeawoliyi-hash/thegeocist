"""Moving parts of the stolen-road cast for the 3D scenes. Per character: torso, skull, hat, boot, eyes (every mood x look left / middle / right + blink),
mouths (every mood + three talking shapes) and hands (fist, open, point and the thing they hold). Usage: python3 road_puppet.py OUTDIR [puppy_cast]   (a module with PUP, BACK and HANDS exports that cast instead)
hands: origin = the wrist; fist/open/point aim along +x, held things stay as drawn (upright)."""
import os, sys, json, math, subprocess
from concurrent.futures import ProcessPoolExecutor
os.environ["CARDS"] = "1"
import road_cast as RC
from road_cast import V, C, INK, mix, ink
import vodka_puppet as VP, road_backs as RB, road_hands as RH
CAST, BACK = RC.CAST, RB.BACK
ONLY = sys.argv[3].split(",") if len(sys.argv) > 3 else None
if len(sys.argv) > 2: import importlib; X = importlib.import_module(sys.argv[2]); CAST, BACK = X.PUP, X.BACK
V.P.update(CAST); V.P.update({n + '_b': dict(q, hat=BACK[n][0], fit=BACK[n][1], marks=None) for n, q in CAST.items()})
TB, HB, BB, EB, MB, GB = (-185, 60, 370, 330), (-165, -250, 330, 375), (-65, -45, 130, 135), (-110, -90, 220, 150), (-80, 5, 160, 115), (-18, -72, 124, 140)
CX = (-64, -60, 128, 110)
fist = lambda x, y: dict(k="fist", at=[x, y])
def right(item, y, box): return lambda w: (fist(-w * .72, 238), dict(k=item.__name__, item=item, g=(138, y, 6, 1), box=box))
def bitten(n):
    """the doughnut with n bites out of it: scalloped tooth marks, pale dough inside, an ink edge"""
    B = [[(-26, -34, 13), (-38, -20, 12), (-15, -42, 11), (-29, -27, 13)], [(-2, -36, 13), (-14, -24, 13), (10, -38, 11), (-4, -26, 12)], [(-40, -2, 12), (-30, -8, 13), (-22, -14, 12), (22, -30, 12), (12, -22, 12), (30, -18, 10)]]
    P = [c for b in B[:n] for c in b]; ci = lambda e, c: ''.join(f'<circle cx="{x}" cy="{y}" r="{r_+e}" fill="{c}"/>' for x, y, r_ in P)
    def f(d):
        if not n: RC.doughnut(d); return
        k = d.uid("bite"); T = 'transform="translate(140,122) rotate(14) scale(1.12)"'; d.defs.append(f'<mask id="{k}" maskUnits="userSpaceOnUse" x="60" y="40" width="170" height="170"><rect x="60" y="40" width="170" height="170" fill="#fff"/><g {T}>{ci(0, "#000")}</g></mask><clipPath id="{k}c"><circle r="37"/></clipPath>')
        d.add(f'<g mask="url(#{k})">'); RC.doughnut(d); d.add(f'<g {T}><g clip-path="url(#{k}c)">{ci(11, "#F6DDA6")}{ci(5, INK)}</g></g></g>')
    f.__name__ = "doughnut"; return f
def crumbs(d):
    for x, y, r_, c in ((-24, 50, 3.6, "#D99A52"), (-14, 57, 2.6, "#F08AB0"), (24, 52, 3.4, "#D99A52"), (32, 60, 2.6, "#F6DDA6"), (6, 82, 3, "#D99A52"), (-8, 79, 2.4, "#F08AB0"), (20, 78, 2.6, "#4FB4CC"), (-30, 64, 2.4, "#F6DDA6")): d.add(f'<circle cx="{x}" cy="{y}" r="{r_}" fill="{c}" stroke="{INK}" stroke-width="1.6"/>')
def chew(d, s): RC.ln(d, f"M {4-15},{64+s} Q {4+s*4},{60-s*3} 19,{63-s}"); RC.ln(d, f"M {4+s*30},{50} q {s*13},10 {s*2},21", 4.4)   # lips shut, one cheek full
HANDS = {
    "mailman": lambda w: (fist(-92, 204), dict(k="letter", item=lambda d: RC.letter(d, 144, 98, 12, 96, 64), g=(138, 134, 8, 1), box=(70, 40, 150, 165))),
    "boss": lambda w: (dict(k="clipboard", item=RC.clipboard, g=(-128, 194, -8, -1), box=(-215, 30, 165, 235)), fist(84, 240)),
    "cop": lambda w: (fist(-74, 238), dict(k="doughnut", item=bitten(0), g=(138, 162, 6, 1), box=(80, 65, 125, 170))),
    "digger": lambda w: (dict(k="shovel", item=RC.shovel, g=(-143, 196, -4, -1), box=(-200, 12, 115, 500)), fist(80, 240)),
    "crane": right(RC.remote, 134, (80, -15, 125, 220)), "driver": right(RC.mug, 140, (90, -5, 125, 215)), "barber": right(RC.scissors, 152, (85, -10, 110, 230)), "neighbor": right(RC.cane, 190, (85, 95, 145, 412)),
    "cop2": lambda w: (dict(k="telephone", item=RC.telephone, g=(-143, 236, 0, -1), box=(-222, 85, 155, 215)), dict(k="handset", item=RC.handset, g=(142, 96, 4, 1), box=(66, -22, 150, 235)))}
if CAST is not RC.CAST: HANDS = X.HANDS
_ring, _lid = RC.ring, RC.lid; LOOK = [0]; RC.LOOK = LOOK
RC.ring = lambda d, x, y=-14, px=7, py=-6, r=26, p=6.4: _ring(d, x, y, px if not LOOK[0] else LOOK[0] * 13, py if not LOOK[0] else py * .4, r, p)
RC.lid = lambda d, x, y=-14, a=0, look=2, r=12.5: _lid(d, x, y, a, look if not LOOK[0] else LOOK[0] * 9, r)
def wrap(d, q, f): dy = q["dy"]; d.add(f'<g transform="translate(0,{dy}) scale(.97)">'); f(); d.add('</g>')
def glove(d, q, kind):
    c, cf = q["glove"]; g = d.lin([(0, mix(c, "#ffffff", .22)), (.55, c), (1, mix(c, INK, .34))], 0, 0, 0, 1); dk = mix(c, INK, .5)
    d.add('<g transform="translate(20,0) scale(1.12)">')
    if kind == "fist": V.OPT["glove"] = q["glove"]; d.add('</g>'); V.hand(d, 20, 0, 0); return
    F = [((6, -13), (31, -23)), ((10, -5), (42, -9)), ((10, 4), (42, 6)), ((6, 12), (33, 20)), ((-6, -12), (5, -36))] if kind == "open" else [((4, -9), (50, -11))]
    S = lambda c, w: d.add(''.join(f'<path d="M {a[0]},{a[1]} L {b[0]},{b[1]}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"/>' for a, b in F))
    if kind == "open": S(INK, 21); d.add(f'<circle cx="2" cy="0" r="23.5" fill="{INK}"/>'); S(mix(c, "#ffffff", .1), 13); d.add(f'<circle cx="2" cy="0" r="19.5" fill="{g}"/><path d="M -6,6 Q 4,14 13,6" fill="none" stroke="{dk}" stroke-width="2.6" stroke-dasharray="5 4" stroke-linecap="round"/>')
    else: S(INK, 22); d.add(f'<path d="M -10,-14 C 0,-22 18,-20 24,-10 C 29,-1 27,12 19,17 C 8,22 -2,20 -10,15 Z" fill="{g}" {ink(8)}/>'); S(mix(c, "#ffffff", .1), 13.5); d.add(f'<path d="M 24,2 L 13,2 M 23,10 L 13,10" stroke="{dk}" stroke-width="3" stroke-linecap="round"/><path d="M -5,-2 C 2,-8 12,-6 13,1" fill="none" {ink(5)}/>')
    d.add(f'<path d="M -25,-17 L -9,-19 L -8,19 L -25,17 Q -28,0 -25,-17 Z" fill="{cf}" {ink(7)}/><path d="M -17,-11 L -16,11" stroke="{mix(cf, INK, .4)}" stroke-width="2.6" stroke-linecap="round"/></g>')
def bag(d): RC.grip_, a = RC.grip, RC.V.arm; RC.grip = RC.V.arm = lambda *k, **m: None; RC.p_mail(d, {"cuff": "", "glove": None}); RC.grip, RC.V.arm = RC.grip_, a
def soft_lit(path, box):
    """the same soft daylight on everybody: a gentle fall-off, dark cloth lifted, colours a little calmer"""
    import numpy as np; from PIL import Image
    a = np.asarray(Image.open(path).convert("RGBA")).astype(float); H, W = a.shape[:2]; x0, y0, w, h = box; x = ((x0 + np.linspace(0, 1, W) * w) + 310) / 620; y = ((y0 + np.linspace(0, 1, H) * h) + 235) / 815
    t = np.clip((x[None, :] - .24) / .5 * .62 + y[:, None] * .42, 0, 1)[..., None]; c = a[..., :3] / 255; l = (c @ np.array([.3, .59, .11]))[..., None]; k = np.clip((l - .1) / .12, 0, 1)   # k: leave the ink alone
    if CAST is RC.CAST: c = l + (c - l) * .97; c = c * (1 - k) + np.power(np.clip(c, 0, 1), .74) * k; L = np.array([1.03, 1.03, 1.02]) * (1 - t) + np.array([.93, .93, .97]) * t; b = 6
    else: c = l + (c - l) * 1.1; c = c * (1 - k) + np.power(np.clip(c, 0, 1), .80) * k; t = t * t * (3 - 2 * t); L = np.array([1.07, 1.06, 1.03]) * (1 - t) + (np.array([.90, .92, .97]) if "skull" in path else np.array([.80, .80, .90])) * t; b = 0   # the ship cast: bright on the lit side, deep on the other, strong colours
    if CAST is not RC.CAST and "_torso" in path:   # painted roundness, measured from the edge of the cloth inwards: a pool of light high on the left, deep colour round the rim and low on the right. It multiplies, so ink stays ink
        from PIL import ImageFilter; ys, xs = np.where(a[..., 3] > 128); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max(); w = (x1 - x0) / 2; h = y1 - y0
        pad = int(w * .4); M = Image.fromarray(np.pad((a[..., 3] > 128).astype("uint8") * 255, pad)); e = np.clip((1 - np.asarray(M.filter(ImageFilter.GaussianBlur(w * .2))).astype(float)[pad:-pad, pad:-pad] / 255) * 2, 0, 1)
        X, Y = np.meshgrid((np.arange(W) - (x0 + x1) / 2) / w, (np.arange(H) - y0) / h); pool = np.exp(-(((X + .24) / .5) ** 2 + ((Y - .44) / .34) ** 2)); low = np.exp(-(((X - .85) / .75) ** 2 + ((Y - .9) / .42) ** 2))
        L = L * (1 + .24 * pool[..., None]) * (1 - np.array([.62, .60, .46]) * (e ** 1.25)[..., None]) * (1 - np.array([.34, .32, .22]) * low[..., None])
    a[..., :3] = np.clip(c * L * 255 + b, 0, 255); im = Image.fromarray(a.astype("uint8")); im = im.resize((round(W * .66), round(H * .66)), Image.LANCZOS) if path.rsplit("_", 1)[-1][:-4].isdigit() else im; im.save(path)
if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); jobs = []; meta = {}
    def doc(n, box): d = V.M.Doc(n, seed=9); d.clean = False; d.vb = box; return d
    for n, q in CAST.items():
        if ONLY and n not in ONLY: continue
        add = lambda k, d, box, off: (setattr(d, "vb", box), jobs.append((f"{n}_{k}", d, box, off)))
        d = V.draw(n, torso=True); add("torso", d, TB, (0, 0))
        if n == "mailman": d = doc("mbag", TB); bag(d); add("bag", d, TB, (0, 0))
        d = V.draw(n, "neutral", True, part="skull"); m = q["marks"]
        if m: V.dots(d, V.FREC if m[0] == "F" else V.STUB, m[1] if m[0] == "F" else "#6A5A60", 3.2 if m[0] == "F" else 2.1)
        d.add(f'<path d="M -98,-66 Q 0,-34 98,-66 L 99,-40 Q 60,-20 0,-17 Q -60,-20 -99,-40 Z" fill="#8E86B0" opacity=".34"/>')   # the hat shades the forehead
        add("skull", d, HB, (0, 75)); add("hat", V.draw(n, "neutral", True, part="hat"), HB, (0, 75))
        d = V.draw(n + "_b", torso=True); add("torso_b", d, TB, (0, 0)); add("skull_b", V.draw(n + "_b", "neutral", True, part="skull"), HB, (0, 75)); add("hat_b", V.draw(n + "_b", "neutral", True, part="hat"), HB, (0, 75))
        if CAST is not RC.CAST: import turn_parts as TP; TP.frames(n, doc, add, TB, HB); add("skull", V.draw(n + "_b", "neutral", True, part="skull"), HB, (0, 75))
        for k in RC.MOODS + ["blink"]:
            for s, l in ((("_l", -1), ("", 0), ("_r", 1)) if k != "blink" else (("", 0),)): LOOK[0] = l; d = doc(f"{n}e{k}{s}", EB); wrap(d, q, lambda: RC.eyes(d, k, q["brow"])); add(f"e_{k}{s}", d, EB, (0, 75))
        LOOK[0] = 0
        for k in RC.MOODS + ["t0", "t1", "t2"] + (["c0", "c1", "t2c", "happyc"] if n == "cop" else []):
            d = doc(f"{n}m{k}", MB)
            def f():
                if k == "t0": RC.ln(d, "M -11,62 Q 4,66 18,61") if CAST is RC.CAST else RC.mouth(d, "t0")
                elif k == "t1": RC.hole(d, 12, 7, 64)
                elif k[:2] == "t2": RC.grin(d, 40, 26)
                elif k in ("c0", "c1"): chew(d, 1 if k == "c0" else -1)
                else: RC.mouth(d, k.replace("happyc", "happy"))
                V.stache(d, *q["st"])
                if k in ("c0", "c1", "t2c", "happyc"): crumbs(d)
            wrap(d, q, f); add(f"m_{k}", d, MB, (0, 75))
        d = doc(n + "boot", BB); V.boot(d, 0, 0, q["boots"], 1, 0, False); add("boot", d, BB, (0, 440)); d = doc(n + "bootb", BB); RC.boot_back(d, 0, 0, q["boots"]); add("boot_b", d, BB, (0, 440))
        for k in ("fist", "open", "point"):
            for b in ("", "b"): d = doc(n + k + b, RH.HX); RH.frame(d, RH.HX); RH.loose(d, q, k, bool(b)); add(f"h_{k}{b}", d, RH.HX, (60, 200))
        for l in ("u", "o", "bu", "bo"): d = doc(n + "grip" + l, RH.HX); RH.frame(d, RH.HX); RH.grip(d, q, l); add(f"h_grip{l}", d, RH.HX, (60, 200))
        for l in "uo": d = doc(n + "hold" + l, RH.HX); RH.frame(d, RH.HX); RH.hold(d, q, l); add(f"h_hold{l}", d, RH.HX, (60, 200))
        for l in "uo": d = doc(n + "tray" + l, RH.HX); RH.frame(d, RH.HX); RH.tray(d, q, l); add(f"h_tray{l}", d, RH.HX, (60, 200))
        for b in ("", "b"): d = doc(n + "cap" + b, CX); RH.frame(d, CX); RH.cap(d, q, bool(b)); add(f"h_cap{b}", d, CX, (60, 200))
        d = doc(n + "cuff", RH.HX); RH.frame(d, RH.HX); d.add(RH._cuff(q["glove"][1])); add("h_cuff", d, RH.HX, (60, 200))
        L, R = HANDS[n](q["w"][1] / 2); hs = {k: dict(box=RH.HX) for k in ("fist", "open", "point", "grip")}; hs["cap"] = dict(box=CX); rest = {}
        def held(k, item, g, box, back=None):   # the thing alone; 0,0 = where the hand closes on it, off = from there to the wrist
            x, y, r, _ = g; a = math.radians(r); rel = [box[0] - x, box[1] - y, box[2], box[3]]
            for suf, f in (("", item), ("_b", back)):
                if f: d = doc(n + "i" + k + suf, box); RH.frame(d, box); f(d); add(f"i_{k}{suf}", d, box, (0, 0))
            hs[k] = dict(box=rel, held=1, off=[-40 * math.sin(a), 40 * math.cos(a)], **({"back": 1} if back else {})); return [x - 40 * math.sin(a), y + 40 * math.cos(a)]
        for s, h in (("L", L), ("R", R)):
            if h["k"] == "cane": d = doc("ncane", (-60, -40, 120, 320)); RH.frame(d, (-60, -40, 120, 320)); RH.cane(d); add("i_cane", d, (-60, -40, 120, 320), (110, 228)); hs["cane"] = dict(box=[-60, -40, 120, 320], held=1, cap=1, off=[-22, -20], tip=[-25, 257]); h["at"] = [90, 208]
            elif "item" in h:
                h["at"] = held(h["k"], h["item"], h["g"], h["box"], RH.BACKS.get(h["k"]))
                if n == "cop":
                    for i in (1, 2, 3): held(f"doughnut{i}", bitten(i), h["g"], h["box"])
            rest[s] = dict(k=h["k"], at=h["at"])
        if n == "digger":   # the shovel alone, stuck in the ground
            b = hs["shovel"]["box"]; bx = (-200, 12, 115, 500); d = doc("shovelfree", bx); RC.shovel(d); add("h_shovelfree", d, bx, (0, 0)); hs["shovelfree"] = dict(box=b, held=1)
        if n == "mailman":   # the letter alone, falling
            bx = (70, 40, 150, 165); d = doc("letterfree", bx); RC.letter(d, 144, 98, 12, 96, 64); add("h_letterfree", d, bx, (0, 0)); hs["letterfree"] = dict(box=[-74, -58, 150, 165], held=1)
        for h in RB.EXTRA.get(n, []): held(h["k"], h["item"], h["g"], h["box"], RH.BACKS.get(h["k"]))
        wt, wb = q["w"]; hx, hy, rot = q["head"]
        meta[n] = dict(bot=90 + (q["bot"] - 90) * V.S, wt=wt * V.S, wb=wb * V.S, head=[hx, hy + 16, rot], legs=[l[1][0] * .86 for l in q["legs"]], hands=hs, rest=rest, **({"turn": TP.STEP, "carry": 1} if CAST is not RC.CAST else {}))
    tmp = os.path.join(os.path.dirname(os.path.abspath(out)), "_svg_road"); os.makedirs(tmp, exist_ok=True); args = []
    for k, d, *_ in jobs: open(f"{tmp}/{k}.svg", "w").write(d.svg()); args.append((f"{tmp}/{k}.svg", f"{out}/{k}.png"))
    ps = [subprocess.Popen(["node", V.REND, "2.6"] + [x for p in args[k::4] for x in p]) for k in range(4)]; assert not any(p.wait() for p in ps)
    with ProcessPoolExecutor(4) as ex: list(ex.map(soft_lit, [f"{out}/{j[0]}.png" for j in jobs], [(j[2][0] + j[3][0], j[2][1] + j[3][1], j[2][2], j[2][3]) for j in jobs]))
    old = json.load(open(f"{out}/puppets.json"))["who"] if ONLY and os.path.exists(f"{out}/puppets.json") else {}; meta = {**old, **meta}; json.dump(dict(moods=RC.MOODS, boxes=dict(torso=TB, head=HB, boot=BB, eyes=EB, mouth=MB), who=meta), open(f"{out}/puppets.json", "w")); print(len(jobs), "layers")
