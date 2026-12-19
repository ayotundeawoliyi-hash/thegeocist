"""Runs story.py over every frame: writes <out>/plan.json (one job per render) and composites every card image the
film needs (body pose + face + hat, plus a sweat drop) into <out>/cards/. Plain Python 3 + PIL, outside Blender.
usage: python3 plan.py <out_dir>"""
import json, math, os, sys
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import story

CHARS = "/home/user/thegeocist/iceland-short/public/oranges/chars"
M = json.load(open("/home/user/thegeocist/iceland-short/src/videos/oranges/sprites.json"))
INK = (36, 23, 38, 255)

def sweat_drop(im, cid, pose):
    """one light-blue drop at the temple on the facing side (Rick's startle mark). His (30 fps clip): 0.06 W wide,
    0.11 W tall, its centre 0.41 W toward the facing side and 0.175 W over the head centre, just under the brim, with a
    thin rim; ours was 2.5x too big. At s = 1.5 the head is W = 390 px: r = 12 -> 24 x 43 px."""
    c = M[cid]; s = c["scale"]; b = c["bodies"][pose]
    hx, hy = b["hx"] * s, b["hy"] * s; fd = c.get("face_dir", 1)
    k = s / 1.5                                   # the numbers below are for the s = 1.5 cast
    x, y, r = hx + fd * 160 * k, hy - 68 * k, 12 * k
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    pts = [(x, y - 2.6 * r)] + [(x + r * math.cos(a / 20 * 6.283), y + r * math.sin(a / 20 * 6.283)) for a in range(-3, 14)]
    d.polygon(pts, fill=(150, 205, 255, 255), outline=INK, width=max(2, round(3 * k)))
    d.ellipse((x - r * 0.45, y - r * 0.35, x - r * 0.05, y + r * 0.15), fill=(255, 255, 255, 230))
    im.alpha_composite(lay)

_WARNED = set()
def face_layer(cid, face):
    """the face sprite; a blink or talk variant that was not built falls back to the plain one (warned once)"""
    p = f"{CHARS}/{cid}_face_{face}.png"
    if os.path.exists(p): return p
    alt = []
    if face.startswith("blink_half_"): alt = ["blink_half", "blink"]
    elif face.startswith("blink_"): alt = ["blink"]
    elif face.startswith("talk_") and face.count("_") >= 2: alt = [f"talk_{face.rsplit('_', 1)[1]}"]
    for a in alt:
        q = f"{CHARS}/{cid}_face_{a}.png"
        if os.path.exists(q):
            if (cid, face) not in _WARNED: _WARNED.add((cid, face)); print(f"warning: no sprite {cid}_face_{face}, using {a}")
            return q
    return p

def composite(cid, pose, face, sweat):
    c = M[cid]; s = c["scale"]; b = c["bodies"][pose]
    im = Image.open(f"{CHARS}/{cid}_body_{pose}.png").convert("RGBA")
    ox = round(b["hx"] * s - c["head"]["hx"] * s); oy = round(b["hy"] * s - c["head"]["hy"] * s)
    for layer in [face_layer(cid, face)] + ([f"{CHARS}/{cid}_hat.png"] if c.get("hat") else []):
        if not os.path.exists(layer): raise SystemExit(f"missing sprite {layer}")
        im.alpha_composite(Image.open(layer).convert("RGBA"), (ox, oy))
    if sweat: sweat_drop(im, cid, pose)
    return im

def main(out):
    os.makedirs(f"{out}/cards", exist_ok=True)
    jobs = story.jobs()
    keys = set()
    for j in jobs:
        for cd in j["cards"]:
            k = f"{cd['cid']}__{cd['pose']}__{cd['face']}{'__sw' if cd['sweat'] else ''}"
            cd["img"] = k; keys.add((k, cd["cid"], cd["pose"], cd["face"], cd["sweat"]))
    made = 0
    for k, cid, pose, face, sw in sorted(keys):
        p = f"{out}/cards/{k}.png"
        if not os.path.exists(p): composite(cid, pose, face, sw).save(p); made += 1
    meta = dict(fps=story.FPS, total=story.TOTAL, k_mpp=story.K_MPP, canvas=story.CANVAS, foot=story.FOOT_PX,
                shots=story.SHOTS, joins=story.JOINS, warmer_at=story.WARMER_AT)
    json.dump(dict(meta=meta, jobs=jobs), open(f"{out}/plan.json", "w"))
    print(len(jobs), "renders,", len(keys), "card images (", made, "new ),", story.TOTAL, "frames")

if __name__ == "__main__":
    main(sys.argv[1])
