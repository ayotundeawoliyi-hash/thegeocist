"""Card images for the steamboat short: body pose + face + hair from steamboat-short/chars/sprites, plus Rick's marks:
the sweat drop (startle), the steam puffs off a raging head and the purple flush that climbs the face from the chin up
(his boss on "goes purple": the bottom half violet first, then the whole head). Plain Python 3 + PIL."""
import json, math, os
from PIL import Image, ImageDraw, ImageFilter

CHARS = "/home/user/thegeocist/steamboat-short/chars/sprites"
M = json.load(open("/home/user/thegeocist/steamboat-short/chars/sprites.json"))
INK = (36, 23, 38, 255)
_WARNED = set()

def face_layer(cid, face):
    """the face sprite; a blink or talk variant that was not built falls back to the plain one (warned once)"""
    p = f"{CHARS}/{cid}_face_{face}.png"
    if os.path.exists(p): return p
    alt = []
    if face.startswith("blink_half_"): alt = ["blink_half", "blink"]
    elif face.startswith("blink_"): alt = ["blink"]
    elif face.startswith("talk_") and face.count("_") >= 2: alt = [f"talk_{face.rsplit('_', 1)[1]}"]
    alt.append("neutral")
    for a in alt:
        q = f"{CHARS}/{cid}_face_{a}.png"
        if os.path.exists(q):
            if (cid, face) not in _WARNED: _WARNED.add((cid, face)); print(f"warning: no sprite {cid}_face_{face}, using {a}")
            return q
    raise SystemExit(f"missing face {cid}_face_{face}")

def head_xy(cid, pose):
    c = M[cid]; s = c["scale"]; b = c["bodies"][pose]
    return b["hx"] * s, b["hy"] * s, c.get("face_dir", 1), s

def sweat_drop(im, cid, pose):
    """one light-blue drop at the temple on the facing side (Rick's startle mark), 24 x 43 px at s = 1.5"""
    hx, hy, fd, s = head_xy(cid, pose); k = s / 1.5
    x, y, r = hx + fd * 160 * k, hy - 68 * k, 12 * k
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    pts = [(x, y - 2.6 * r)] + [(x + r * math.cos(a / 20 * 6.283), y + r * math.sin(a / 20 * 6.283)) for a in range(-3, 14)]
    d.polygon(pts, fill=(150, 205, 255, 255), outline=INK, width=max(2, round(3 * k)))
    d.ellipse((x - r * 0.45, y - r * 0.35, x - r * 0.05, y + r * 0.15), fill=(255, 255, 255, 230))
    im.alpha_composite(lay)

# Rick's steam puffs (his boss, 18-20 s): white cumulus puffs with a thick plum outline, three a side, sitting off the
# top corners of the head at the brim line and above it; they swell and settle in turns (each one pops, holds, shrinks)
PUFFS = [  # (dx in head widths from the head centre (+ = facing side), dy in head widths (- = up), size, phase)
    # Rick's boss: two or three small puffs per side, shot out of the temples at the hair line and drifting up-out
    (-0.52, -0.22, 0.13, 0.0), (-0.66, -0.36, 0.15, 0.33), (-0.58, -0.54, 0.12, 0.66),
    (0.52, -0.22, 0.13, 0.5), (0.66, -0.37, 0.15, 0.83), (0.57, -0.55, 0.12, 0.16),
]
def puff_shape(d, x, y, r, outline_w):
    """one puff: four overlapping lobes, outlined as one shape (outline first, then the fill on top)"""
    lobes = [(-0.55, 0.15, 0.62), (0.0, -0.18, 0.78), (0.55, 0.12, 0.6), (0.05, 0.3, 0.6)]
    for ox, oy, rr in lobes:
        R = r * rr + outline_w
        d.ellipse((x + ox * r - R, y + oy * r - R, x + ox * r + R, y + oy * r + R), fill=INK)
    for ox, oy, rr in lobes:
        R = r * rr
        d.ellipse((x + ox * r - R, y + oy * r - R, x + ox * r + R, y + oy * r + R), fill=(252, 252, 252, 255))
    d.ellipse((x - r * 0.35, y - r * 0.55, x + r * 0.05, y - r * 0.22), fill=(255, 255, 255, 255))

def steam_puffs(im, cid, pose, k):
    """k = 0..11: the puff cycle step (a new step every 2 frames)"""
    hx, hy, fd, s = head_xy(cid, pose); W = 390 * s / 1.5
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for dx, dy, sz, ph in PUFFS:
        u = (k / 12.0 + ph) % 1.0
        g = 0.55 + 0.45 * math.sin(math.pi * min(1.0, u / 0.35)) if u < 0.35 else 1.0 - 0.25 * (u - 0.35) / 0.65
        rise = -0.06 * W * u
        puff_shape(d, hx + fd * dx * W, hy + dy * W + rise, sz * W * g, 5 * s / 1.5)
    im.alpha_composite(lay)

def flush_mask(size, cid, pose, u):
    """the purple flush climbing the head: 1 below a line that rises from the chin (u = 0) over the crown (u = 1),
    with a soft 14 px edge"""
    hx, hy, fd, s = head_xy(cid, pose); W = 390 * s / 1.5
    top, bot = hy - 0.62 * W, hy + 0.55 * W
    line = bot - (bot - top) * u
    m = Image.new("L", size, 0); d = ImageDraw.Draw(m)
    d.rectangle((0, line, size[0], size[1]), fill=255)
    return m.filter(ImageFilter.GaussianBlur(7))

# props rendered in Blender (sb_items.py, transparent PNG) pasted into a fist: (cid, pose) -> (file, hand, height px at
# scale 1.5, lean in degrees toward the face side, how far the fist covers the prop's bottom as a share of its height)
HELD = {("eng", "plug"): ("held_plug.png", "hand_r", 108, 8, 0.34)}
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex")

def held_prop(im, cid, pose):
    """paste the real (3D-rendered) prop so the fist closes over its bottom, then redraw the ball hand on top"""
    spec = HELD.get((cid, pose)); b = M[cid]["bodies"][pose]
    if not spec or spec[1] not in b: return
    fn, hand, hpx, lean, grip = spec; s = M[cid]["scale"]; fd = M[cid].get("face_dir", 1)
    pr = Image.open(os.path.join(TEX, fn)).convert("RGBA"); pr = pr.crop(pr.getbbox())
    k = hpx * s / 1.5 / pr.height; pr = pr.resize((round(pr.width * k), round(pr.height * k)), Image.LANCZOS)
    # pivot at the bottom centre, lean the top toward the face
    pad = Image.new("RGBA", (pr.width * 3, pr.height * 2), (0, 0, 0, 0)); pad.alpha_composite(pr, (pr.width, 0))
    pad = pad.rotate(lean * fd, resample=Image.BICUBIC, center=(pr.width * 1.5, pr.height))
    hx, hy = b[hand][0] * s, b[hand][1] * s
    im.alpha_composite(pad, (round(hx - pr.width * 1.5), round(hy + grip * pr.height - pr.height)))
    r = 12.0 * 1.3 * s                                   # make_characters.HAND_R x the cast scale, in PNG px
    ImageDraw.Draw(im).ellipse((hx - r, hy - r, hx + r, hy + r), fill=INK)

def composite(cid, pose, face, sweat=False, puff=None, flush=None):
    """flush = None (plain cid) or 0..1: the purple version (cid + 'p') revealed from the chin up over the plain one"""
    c = M[cid]; s = c["scale"]; b = c["bodies"][pose]
    def layer(cc):
        im = Image.open(f"{CHARS}/{cc}_body_{pose}.png").convert("RGBA")
        cm = M[cc]; ox = round(b["hx"] * s - cm["head"]["hx"] * s); oy = round(b["hy"] * s - cm["head"]["hy"] * s)
        fc = face_layer(cc, face)
        for p in [fc] + ([f"{CHARS}/{cc}_hat.png"] if cm.get("hat") else []):
            im.alpha_composite(Image.open(p).convert("RGBA"), (ox, oy))
        return im
    im = layer(cid)
    if flush is not None and flush > 0 and f"{cid}p" in M:
        pur = layer(f"{cid}p") if flush < 1 else None
        if flush >= 1: im = layer(f"{cid}p")
        else:
            m = flush_mask(im.size, cid, pose, flush)
            im = Image.composite(pur, im, m)
    held_prop(im, cid, pose)
    if sweat: sweat_drop(im, cid, pose)
    if puff is not None: steam_puffs(im, cid, pose, puff)
    return im

if __name__ == "__main__":
    S = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/steam/"
    ims = [composite("owner", "rest", "stern"), composite("owner", "point_l", "angry", flush=0.45),
           composite("owner", "point_l", "talk_angry_2", flush=1.0, puff=0), composite("owner", "fist_l", "talk_angry_1", flush=1.0, puff=5)]
    W = sum(i.width for i in ims); c = Image.new("RGBA", (W, 1500), (120, 170, 210, 255)); x = 0
    for i in ims: c.alpha_composite(i, (x, 0)); x += i.width
    c.convert("RGB").resize((W // 3, 500)).save(S + "owner_purple.jpg")


# ------------------------------------------------------------------------------------------- the cast check sheet
# each character in the pose and reaction he plays most (the real sprites, as the film composes them)
LINEUP = [("eng", "plug", "one_brow", {}), ("owner", "hips", "suspicious", {}),
          ("owner", "fist_l", "rage", dict(flush=1.0, puff=3)), ("rival", "cross", "smirk", {}),
          ("stoker1", "shovel", "big_laugh", {}), ("stoker2", "shovel", "nervous", {}),
          ("miner", "contract", "smile", {})]

def lineup(path, bg=(214, 168, 120, 255)):
    ims = [composite(cid, pose, face, **kw).crop((100, 120, 1100, 1500)) for cid, pose, face, kw in LINEUP]
    step = 560; out = Image.new("RGBA", (step * (len(ims) - 1) + 1000, 1380), bg)
    for i, im in enumerate(ims): out.alpha_composite(im, (i * step, 0))
    out = out.convert("RGB"); out.thumbnail((2400, 2400)); out.save(path, quality=92)
