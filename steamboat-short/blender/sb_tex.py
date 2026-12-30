"""Painted textures for the steamboat short (plain Python 3 + PIL, outside Blender): the contract with its real
wording and the signature, the dock banner, the betting chalkboard, the boats' name boards, the town signs, the
water-gauge plate, the engine telegraph dial, the ingot stamp, the gold-dust sack stamp and the flame sheet.
Everything is drawn here (no photos); fonts: Rye / Alfa Slab One / Permanent Marker (SIL OFL / Apache, see
oranges-short/blender/fonts/SIGN_FONTS.md) and the system serifs (FreeSerif, Liberation Serif).
Trypophobia rule: no dot fields or hole patterns; paper fibre is streaks, chalk dust is smudges.
usage: python3 sb_tex.py  ->  tex/*.png"""
import math, os, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "tex")
FD = "/home/user/thegeocist/oranges-short/blender/fonts"
RYE = f"{FD}/rye-latin-400-normal.woff2"
SLAB = f"{FD}/alfa-slab-one-latin-400-normal.woff2"
MARK = f"{FD}/permanent-marker-latin-400-normal.woff2"
SERIF = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
SERIF_B = "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"
SERIF_I = "/usr/share/fonts/truetype/freefont/FreeSerifItalic.ttf"
SERIF_BI = "/usr/share/fonts/truetype/freefont/FreeSerifBoldItalic.ttf"
def F(p, s): return ImageFont.truetype(p, s)

def streaks(im, n, col, alpha, length, width, seed, angle=0.0, jitter=0.25):
    """soft fibre / grain streaks (never dots)"""
    r = random.Random(seed); lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    W, H = im.size
    for _ in range(n):
        x, y = r.uniform(0, W), r.uniform(0, H); a = angle + r.uniform(-jitter, jitter); L = length * r.uniform(0.4, 1.3)
        d.line([(x, y), (x + L * math.cos(a), y + L * math.sin(a))], fill=col + (int(alpha * r.uniform(0.4, 1.0)),), width=max(1, int(width * r.uniform(0.6, 1.4))))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(1.2)))

def blotch(im, n, col, alpha, rad, seed, blur=40):
    """big soft stains / tone patches"""
    r = random.Random(seed); lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    W, H = im.size
    for _ in range(n):
        x, y = r.uniform(0, W), r.uniform(0, H); rr = rad * r.uniform(0.5, 1.5)
        d.ellipse((x - rr, y - rr * r.uniform(0.6, 1.0), x + rr, y + rr), fill=col + (int(alpha * r.uniform(0.5, 1.0)),))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(blur)))

def edge_burn(im, col, width, alpha):
    W, H = im.size; m = Image.new("L", (W, H), 0); d = ImageDraw.Draw(m)
    d.rectangle((width, width, W - width, H - width), fill=255); m = m.filter(ImageFilter.GaussianBlur(width * 0.8))
    lay = Image.new("RGBA", (W, H), col + (alpha,)); lay.putalpha(ImageChops.multiply(ImageChops.invert(m), Image.new("L", (W, H), alpha)))
    im.alpha_composite(lay)

def ctext(d, xy, s, font, fill, anchor="mm", spacing=0):
    d.text(xy, s, font=font, fill=fill, anchor=anchor)

def paper(W, H, seed, base=(240, 228, 196)):
    im = Image.new("RGBA", (W, H), base + (255,))
    blotch(im, 30, (214, 192, 146), 70, W * 0.18, seed)
    blotch(im, 12, (250, 242, 220), 60, W * 0.15, seed + 1)
    streaks(im, 900, (150, 125, 90), 26, W * 0.06, 2, seed + 2, 0.0, 0.5)
    edge_burn(im, (150, 105, 55), int(W * 0.06), 150)
    return im

# ------------------------------------------------------------------------------------------- the contract
CONTRACT = [
    ("title", "CONTRACT OF CARRIAGE"),
    ("sub", "~ for the Hauling of Gold upon the River ~"),
    ("gap", 18),
    ("body", "KNOW ALL MEN BY THESE PRESENTS, that the undersigned,"),
    ("body", "sole Proprietor of the GOLDEN FLEECE MINE, the richest"),
    ("body", "diggings in all the Territory, does hereby agree:"),
    ("gap", 14),
    ("art", "I.", "That the FASTEST STEAMBOAT upon this river shall"),
    ("art2", "", "haul ALL GOLD of the said Mine, from Copper"),
    ("art2", "", "Landing down to the United States Mint."),
    ("art", "II.", "That the said Steamboat shall be paid the sum of"),
    ("art2", "", "FIVE HUNDRED DOLLARS ($500) the trip,"),
    ("art", "III.", "PLUS a BONUS of ONE HUNDRED DOLLARS ($100)"),
    ("art2", "", "for EVERY SINGLE TRIP, paid in gold dust."),
    ("art", "IV.", "That the matter be settled by a FINAL RACE, and the"),
    ("art2", "", "first Boat to reach the Mint shall win this Contract."),
    ("gap", 16),
    ("body", "In witness whereof I set my hand and seal. Done at"),
    ("body", "Copper Landing, this fourteenth day of June, 1871."),
    ("gap", 30),
    ("sig", "Proprietor", "Master of the Vessel"),
]

def contract():
    W, H = 1536, 2048
    im = paper(W, H, 11)
    d = ImageDraw.Draw(im)
    ink = (52, 36, 28, 255); red = (150, 34, 30, 255)
    # ornamental double border
    for k, w in ((70, 6), (88, 2)):
        d.rounded_rectangle((k, k, W - k, H - k), radius=18, outline=(92, 62, 40, 230), width=w)
    for cx, cy in ((70, 70), (W - 70, 70), (70, H - 70), (W - 70, H - 70)):
        d.ellipse((cx - 22, cy - 22, cx + 22, cy + 22), outline=(92, 62, 40, 230), width=5)
    y = 200
    ft_t = F(RYE, 104); ft_s = F(SERIF_I, 50); ft_b = F(SERIF, 47); ft_bb = F(SERIF_B, 47); ft_n = F(SERIF_B, 50)
    for item in CONTRACT:
        k = item[0]
        if k == "title":
            ctext(d, (W / 2, y), item[1], ft_t, ink); y += 110
            d.line([(W * 0.2, y - 20), (W * 0.8, y - 20)], fill=red, width=5); y += 20
        elif k == "sub": ctext(d, (W / 2, y), item[1], ft_s, (90, 60, 40, 255)); y += 70
        elif k == "gap": y += item[1]
        elif k == "body":
            d.text((150, y), item[1], font=ft_b, fill=ink, anchor="lm"); y += 64
        elif k in ("art", "art2"):
            if item[1]: d.text((150, y), item[1], font=ft_n, fill=red, anchor="lm")
            # capitalised words in bold
            x = 250
            for w in item[2].split(" "):
                bold = w.strip(",.:()$").isupper() and len(w.strip(",.:()$")) > 1
                f_ = ft_bb if bold else ft_b
                d.text((x, y), w, font=f_, fill=ink, anchor="lm"); x += f_.getlength(w + " ")
            y += 64
        elif k == "sig":
            for i, lab in enumerate(item[1:]):
                x0 = 150 + i * 660
                d.line([(x0, y + 60), (x0 + 560, y + 60)], fill=ink, width=3)
                d.text((x0, y + 100), lab, font=F(SERIF_I, 44), fill=(90, 60, 40, 255), anchor="lm")
            y += 160
    # the proprietor has already signed (left line); the right line stays empty for the owner (sb_tex: contract_sig)
    sig(d, 170, y - 115, 470, 0.9, 11, ink)
    # wax seal with ribbon tails, bottom right
    sx, sy = W - 300, H - 330
    for dx in (-40, 40):
        d.polygon([(sx + dx - 26, sy + 20), (sx + dx + 26, sy + 20), (sx + dx * 2.1 + 26, sy + 260), (sx + dx * 2.1, sy + 220), (sx + dx * 2.1 - 26, sy + 260)], fill=(170, 30, 32, 255))
    pts = [(sx + 105 * (1 + 0.07 * math.sin(7 * a)) * math.cos(a), sy + 105 * (1 + 0.07 * math.sin(7 * a)) * math.sin(a)) for a in [i / 60 * 6.283 for i in range(60)]]
    d.polygon(pts, fill=(176, 28, 30, 255)); d.ellipse((sx - 72, sy - 72, sx + 72, sy + 72), outline=(120, 14, 18, 255), width=6)
    ctext(d, (sx, sy - 4), "GF", F(RYE, 70), (120, 14, 18, 255))
    ctext(d, (sx, sy + 52), "MINE", F(SERIF_B, 24), (120, 14, 18, 255))
    # the recorder's rubber stamp, bottom left, in blue ink and a little crooked
    st = Image.new("RGBA", (560, 300), (0, 0, 0, 0)); dst = ImageDraw.Draw(st); blue = (40, 60, 140, 200)
    dst.rounded_rectangle((10, 10, 550, 290), radius=22, outline=blue, width=8); dst.rounded_rectangle((28, 28, 532, 272), radius=14, outline=blue, width=3)
    dst.text((280, 82), "RECORDED", font=F(SLAB, 66), fill=blue, anchor="mm")
    dst.text((280, 160), "COPPER LANDING", font=F(SERIF_B, 46), fill=blue, anchor="mm")
    dst.text((280, 222), "ASSAY OFFICE  No. 1187", font=F(SERIF_B, 36), fill=blue, anchor="mm")
    mk = Image.new("L", st.size, 0); dm = ImageDraw.Draw(mk); rr = random.Random(5)
    for _ in range(300): xx, yy = rr.uniform(0, 560), rr.uniform(0, 300); dm.line([(xx, yy), (xx + rr.uniform(10, 40), yy + rr.uniform(-3, 3))], fill=255, width=3)
    st.putalpha(ImageChops.subtract(st.getchannel("A"), mk.filter(ImageFilter.GaussianBlur(1)).point(lambda v: v // 2)))
    st = st.rotate(-7, resample=Image.BICUBIC, expand=True)
    im.alpha_composite(st, (170, H - 470))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
    dl.line([(0, H * 0.5), (W, H * 0.5 + 8)], fill=(120, 90, 60, 70), width=6); dl.line([(0, H * 0.5 + 6), (W, H * 0.5 + 14)], fill=(255, 250, 235, 60), width=4)
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(2)))
    im.save(f"{OUT}/contract.png")
    # the owner's signature on its own (alpha), drawn left to right so the shader can reveal it by u
    s = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(s)
    sig(ds, 830, y - 115, 520, 1.0, 21, (28, 24, 60, 255))
    s.save(f"{OUT}/contract_sig.png")
    print("contract: signature line at v =", 1 - (y - 55) / H)

SIGS = {11: "Silas P. Whitmore", 21: "Horace T. Dunmore"}
def sig(d, x0, y0, w, k, seed, col):
    """a handwritten signature: a name in a slanted bold italic, sized to the line, with a swash underline"""
    name = SIGS.get(seed, "J. Smith"); size = 86
    while F(SERIF_BI, size).getlength(name) > w: size -= 2
    f = F(SERIF_BI, size)
    im = d._image
    lay = Image.new("RGBA", (int(w * 1.3), 220), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
    dl.text((20, 120), name, font=f, fill=col, anchor="ls")
    tw = f.getlength(name)
    dl.line([(30, 140), (tw * 0.5, 150), (tw + 10, 132)], fill=col, width=4, joint="curve")
    lay = lay.transform(lay.size, Image.AFFINE, (1, 0.22, -30, 0, 1, 0), resample=Image.BICUBIC)   # a writer's slant
    lay = lay.rotate(3, resample=Image.BICUBIC)
    im.alpha_composite(lay, (int(x0 - 20), int(y0 - 114)))

# ------------------------------------------------------------------------------------------- the dock banner
def banner():
    W, H = 2400, 560
    im = Image.new("RGBA", (W, H), (166, 34, 34, 255))
    streaks(im, 1400, (110, 18, 18), 50, 60, 2, 3, 0.0, 0.05)
    streaks(im, 600, (205, 70, 60), 40, 40, 2, 4, 1.57, 0.05)
    blotch(im, 20, (120, 20, 20), 60, 260, 5, 80)
    d = ImageDraw.Draw(im)
    cream = (250, 236, 200, 255); gold = (238, 190, 70, 255)
    d.rectangle((24, 24, W - 24, H - 24), outline=gold, width=14)
    d.rectangle((54, 54, W - 54, H - 54), outline=cream, width=4)
    def fit(font, txt, size, wmax):
        while F(font, size).getlength(txt) > wmax: size -= 4
        return F(font, size)
    ctext(d, (W / 2, 190), "GOLD HAULING CONTRACT", fit(RYE, "GOLD HAULING CONTRACT", 190, W - 300), cream)
    d.line([(420, 312), (W - 420, 312)], fill=gold, width=6)
    l1, l2 = "FASTEST BOAT WINS", "BONUS EVERY TRIP"; gap = 150
    sub = fit(SLAB, l1 + l2 + "    ", 104, W - 340)
    w1, w2 = sub.getlength(l1), sub.getlength(l2); x0 = W / 2 - (w1 + gap + w2) / 2
    d.text((x0, 412), l1, font=sub, fill=gold, anchor="lm"); d.text((x0 + w1 + gap, 412), l2, font=sub, fill=gold, anchor="lm")
    sx, sy, R1, R2 = x0 + w1 + gap / 2, 410, 42, 17            # a drawn five-point star between the two lines
    d.polygon([(sx + (R1 if i % 2 == 0 else R2) * math.cos(math.radians(-90 + i * 36)), sy + (R1 if i % 2 == 0 else R2) * math.sin(math.radians(-90 + i * 36))) for i in range(10)], fill=cream)
    im.save(f"{OUT}/banner.png")

# ------------------------------------------------------------------------------------------- the betting chalkboard
def wood(W, H, base, seed, grain=(0, 0, 0), vertical=False):
    """painted plank wood: a soft top-lit gradient, long grain streaks and a few knots drawn as stretched rings"""
    im = Image.new("RGBA", (W, H), base + (255,)); r = random.Random(seed)
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    for y in range(H):
        t = y / max(1, H - 1); d.line([(0, y), (W, y)], fill=(255, 240, 210, int(46 * (1 - t))) if t < 0.5 else (40, 20, 10, int(60 * (t - 0.5))))
    im.alpha_composite(sh)
    streaks(im, int(W * H / 900), grain, 40, W * 0.25 if not vertical else H * 0.25, 3, seed + 1, math.pi / 2 if vertical else 0.0, 0.03)
    return im

def chalk_layer(size):
    return Image.new("RGBA", size, (0, 0, 0, 0))

def chalk_finish(im, lay, seed):
    """dry chalk: the strokes lose bits along the drag direction (stretched grain, never a dot field) and leave a
    faint dust halo on the slate"""
    W, H = lay.size; r = random.Random(seed)
    g = Image.new("L", (W // 8, H), 0); px = g.load()
    for y in range(H):
        for x in range(W // 8): px[x, y] = r.randint(0, 255)
    g = g.resize((W, H), Image.BILINEAR).filter(ImageFilter.GaussianBlur(0.7))
    g = g.point(lambda v: 255 if v > 92 else int(v * 2.2))
    a = ImageChops.multiply(lay.getchannel("A"), g)
    halo = lay.copy(); halo.putalpha(lay.getchannel("A").filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * 0.22)))
    im.alpha_composite(halo)
    lay.putalpha(a); im.alpha_composite(lay)

def chalk_text(im, xy, txt, font, col, anchor="lm", rot=0.0, seed=1):
    W, H = im.size; lay = chalk_layer((W, H)); dl = ImageDraw.Draw(lay)
    dl.text(xy, txt, font=font, fill=col, anchor=anchor)
    if rot: lay = lay.rotate(rot, resample=Image.BICUBIC, center=xy)
    chalk_finish(im, lay, seed)
    return dl.textbbox(xy, txt, font=font, anchor=anchor)

def wob(pts, amp, seed):
    """a hand-drawn line: the points nudged a little"""
    r = random.Random(seed); return [(x + r.uniform(-amp, amp), y + r.uniform(-amp, amp)) for x, y in pts]

def bez(p0, p1, p2, p3, n=24):
    out = []
    for i in range(n + 1):
        t = i / n; u = 1 - t
        out.append((u**3*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t**3*p3[0], u**3*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t**3*p3[1]))
    return out

def chalkboard():
    """the dock's betting board: a painted plank header, a wooden frame, a slate with old rubbed-out sums, today's odds
    (the boat's real name crossed out for its nickname, its odds pushed from 20 to 50), a tally of how often it
    stopped, a kettle doodle, and a chalk tray with sticks and a felt eraser"""
    W, H = 1400, 1300
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    # header plank with painted letters
    hp = wood(W - 120, 150, (142, 92, 52), 31, (70, 40, 20))
    dh = ImageDraw.Draw(hp)
    dh.rounded_rectangle((6, 6, hp.width - 7, hp.height - 7), 14, outline=(60, 34, 18, 255), width=8)
    ctext(dh, (hp.width / 2 + 4, 80), "RIVER RACE BETS", F(RYE, 92), (40, 20, 10, 150))
    ctext(dh, (hp.width / 2, 76), "RIVER RACE BETS", F(RYE, 92), (250, 226, 150, 255))
    im.alpha_composite(hp, (60, 0))
    # two short posts from the plank to the frame
    for x in (250, W - 280):
        im.alpha_composite(wood(30, 60, (110, 70, 40), x, (60, 35, 18), True), (x, 140))
    # frame
    fy = 190; fr = wood(W, H - fy - 40, (120, 76, 42), 41, (62, 36, 18))
    im.alpha_composite(fr, (0, fy))
    d = ImageDraw.Draw(im)
    d.rectangle((0, fy, W - 1, H - 41), outline=(54, 30, 16, 255), width=6)
    # mitred corners
    for (x0, y0, sx, sy) in ((0, fy, 1, 1), (W, fy, -1, 1), (0, H - 40, 1, -1), (W, H - 40, -1, -1)):
        d.line([(x0, y0), (x0 + sx * 60, y0 + sy * 60)], fill=(70, 40, 20, 200), width=4)
    # the slate
    sx0, sy0, sx1, sy1 = 60, fy + 60, W - 60, H - 100
    sl = Image.new("RGBA", (sx1 - sx0, sy1 - sy0), (40, 54, 48, 255))
    blotch(sl, 46, (66, 82, 74), 80, 150, 7, 55)                      # rubbed-out chalk haze
    blotch(sl, 20, (30, 42, 38), 80, 160, 8, 60)
    # eraser swipes: long soft arcs, as a real board gets wiped
    sw = Image.new("RGBA", sl.size, (0, 0, 0, 0)); dsw = ImageDraw.Draw(sw); r = random.Random(9)
    for _ in range(22):
        cx, cy, rr = r.uniform(0, sl.width), r.uniform(0, sl.height), r.uniform(150, 420)
        a0 = r.uniform(0, 360); dsw.arc((cx - rr, cy - rr * 0.5, cx + rr, cy + rr * 0.5), a0, a0 + r.uniform(40, 110), fill=(190, 205, 198, r.randint(18, 34)), width=r.randint(30, 60))
    sl.alpha_composite(sw.filter(ImageFilter.GaussianBlur(10)))
    # ghosts of old sums under today's writing
    for (gx, gy, t, sz, rot) in ((560, 880, "17 to 2", 70, 4), (640, 760, "Sat. 6 bales", 56, -3), (1000, 120, "Ferry 3c", 60, 2), (80, 620, "Mon", 50, -6)):
        lay = chalk_layer(sl.size); ImageDraw.Draw(lay).text((gx, gy), t, font=F(MARK, sz), fill=(205, 215, 208, 34), anchor="lm")
        sl.alpha_composite(lay.rotate(rot, center=(gx, gy)).filter(ImageFilter.GaussianBlur(5)))
    # chalk dust drifting down onto the tray
    dust = Image.new("RGBA", sl.size, (0, 0, 0, 0)); dd = ImageDraw.Draw(dust)
    for y in range(80):
        dd.line([(0, sl.height - 80 + y), (sl.width, sl.height - 80 + y)], fill=(210, 220, 214, int(40 * y / 80)))
    sl.alpha_composite(dust)
    chalk = (240, 240, 230, 255); yel = (247, 222, 116, 255); pink = (243, 150, 150, 255); blue = (150, 200, 240, 255)
    S = sl
    # today's race
    chalk_text(S, (S.width / 2, 78), "TODAY'S RACE", F(MARK, 116), yel, "mm", 1.2, 11)
    lay = chalk_layer(S.size); dl = ImageDraw.Draw(lay)
    dl.line(wob([(300, 146), (640, 150), (980, 144)], 3, 1), fill=yel, width=7, joint="curve")
    dl.line(wob([(340, 164), (660, 169), (940, 163)], 3, 2), fill=yel, width=5, joint="curve")
    chalk_finish(S, lay, 12)
    chalk_text(S, (S.width / 2, 210), "Copper Landing  to  the Mint", F(MARK, 50), chalk, "mm", -0.8, 13)
    # IRON QUEEN row with a little sternwheeler doodle
    lay = chalk_layer(S.size); dl = ImageDraw.Draw(lay); bx, by = 50, 350
    dl.line(wob([(bx, by), (bx + 26, by + 34), (bx + 190, by + 34), (bx + 214, by)], 2, 3), fill=chalk, width=7, joint="curve")
    dl.line([(bx + 4, by), (bx + 214, by)], fill=chalk, width=6)
    dl.rectangle((bx + 40, by - 40, bx + 150, by), outline=chalk, width=6)
    for sx in (bx + 66, bx + 104):
        dl.line([(sx, by - 40), (sx, by - 98)], fill=chalk, width=9)
        dl.line([(sx - 10, by - 98), (sx + 10, by - 98)], fill=chalk, width=6)
    dl.arc((bx + 160, by - 46, bx + 226, by + 20), 0, 360, fill=chalk, width=6)
    for k in range(4):
        a = math.radians(k * 45); cx, cy = bx + 193, by - 13
        dl.line([(cx - 30 * math.cos(a), cy - 30 * math.sin(a)), (cx + 30 * math.cos(a), cy + 30 * math.sin(a))], fill=chalk, width=4)
    for k, (ox, oy, rr) in enumerate(((60, -122, 18), (84, -142, 22), (116, -150, 16))):
        dl.arc((bx + ox - rr, by + oy - rr, bx + ox + rr, by + oy + rr), 0, 360, fill=chalk, width=5)
    chalk_finish(S, lay, 14)
    chalk_text(S, (290, 330), "IRON QUEEN", F(MARK, 92), chalk, "lm", 0.6, 15)
    chalk_text(S, (1236, 328), "1 to 5", F(MARK, 88), chalk, "rm", 1.5, 16)
    # the Teakettle row: its real name crossed out, the nickname written over, the odds pushed out
    bb = chalk_text(S, (290, 450), "LITTLE WREN", F(MARK, 60), chalk, "lm", 0.0, 17)
    lay = chalk_layer(S.size); dl = ImageDraw.Draw(lay)
    dl.line(wob([(bb[0] - 10, 457), (bb[2] + 12, 443)], 2, 4), fill=chalk, width=7)
    dl.line(wob([(bb[0] - 6, 439), (bb[2] + 8, 461)], 2, 5), fill=chalk, width=6)
    chalk_finish(S, lay, 18)
    chalk_text(S, (60, 540), "THE TEAKETTLE", F(MARK, 96), pink, "lm", -1.4, 19)
    ob = chalk_text(S, (1220, 446), "20 to 1", F(MARK, 58), chalk, "rm", 0.0, 20)
    lay = chalk_layer(S.size); dl = ImageDraw.Draw(lay)
    dl.line(wob([(ob[0] - 8, 450), (ob[2] + 10, 442)], 2, 6), fill=chalk, width=7)
    chalk_finish(S, lay, 21)
    chalk_text(S, (1232, 540), "50 to 1", F(MARK, 88), pink, "rm", -2.0, 22)
    lay = chalk_layer(S.size); dl = ImageDraw.Draw(lay)
    ring = [(1100 + 168 * math.cos(math.radians(a)), 540 + 66 * math.sin(math.radians(a)) + 4 * math.sin(math.radians(a * 3))) for a in range(-20, 345, 12)]
    dl.line(ring, fill=pink, width=6, joint="curve")
    dl.line(wob([(56, 606), (460, 614), (830, 608)], 3, 7), fill=pink, width=6, joint="curve")
    chalk_finish(S, lay, 23)
    # stops tally (strokes, five-bar gates)
    chalk_text(S, (640, 700), "stopped:", F(MARK, 58), chalk, "lm", -1.0, 24)
    lay = chalk_layer(S.size); dl = ImageDraw.Draw(lay); r = random.Random(25); tx = 900
    for g in range(3):
        n = 4 if g < 2 else 2
        for k in range(n):
            x = tx + k * 26 + r.uniform(-3, 3); dl.line([(x, 664 + r.uniform(-4, 4)), (x + r.uniform(-4, 4), 736 + r.uniform(-4, 4))], fill=chalk, width=7)
        if n == 4: dl.line([(tx - 12, 728), (tx + 96, 672)], fill=chalk, width=6)
        tx += 128
    chalk_finish(S, lay, 26)
    # the kettle doodle: a real kettle silhouette, lid, knob, curved spout, arched handle, steam from the spout
    K = 0.78; KX, KY = 250, 820
    kc = chalk_layer((800, 600)); dl = ImageDraw.Draw(kc); kx, ky = 330, 400   # drawn full size, then scaled by K
    body = bez((kx - 170, ky + 70), (kx - 200, ky - 40), (kx - 120, ky - 110), (kx, ky - 112)) + bez((kx, ky - 112), (kx + 120, ky - 110), (kx + 200, ky - 40), (kx + 170, ky + 70))[1:]
    dl.line(wob(body, 1.5, 8), fill=chalk, width=9, joint="curve")
    dl.line(wob([(kx - 186, ky + 70), (kx + 186, ky + 72)], 2, 9), fill=chalk, width=9)
    dl.line(wob(bez((kx - 160, ky + 78), (kx - 150, ky + 96), (kx + 150, ky + 96), (kx + 160, ky + 78)), 1, 10), fill=chalk, width=6, joint="curve")
    dl.line(wob(bez((kx - 70, ky - 104), (kx - 60, ky - 136), (kx + 60, ky - 136), (kx + 70, ky - 104)), 1, 11), fill=chalk, width=7, joint="curve")
    dl.ellipse((kx - 16, ky - 162, kx + 16, ky - 130), outline=chalk, width=7)
    dl.line(wob(bez((kx - 120, ky - 70), (kx - 110, ky - 230), (kx + 110, ky - 230), (kx + 120, ky - 70)), 1.5, 12), fill=chalk, width=10, joint="curve")
    sp = bez((kx + 150, ky - 10), (kx + 210, ky - 10), (kx + 220, ky - 60), (kx + 270, ky - 100))
    sp2 = bez((kx + 160, ky + 30), (kx + 230, ky + 30), (kx + 250, ky - 50), (kx + 290, ky - 86))
    dl.line(wob(sp, 1, 13), fill=chalk, width=8, joint="curve"); dl.line(wob(sp2, 1, 14), fill=chalk, width=8, joint="curve")
    dl.line([(kx + 270, ky - 100), (kx + 290, ky - 86)], fill=chalk, width=8)
    for j, (ox, ph) in enumerate(((0, 0.0), (34, 1.7))):          # two wavy steam strands rising from the spout
        pts = [(kx + 296 + ox + 16 * math.sin(ph + t * 0.075) + t * 0.18, ky - 104 - t) for t in range(0, 150 - j * 40, 6)]
        dl.line(pts, fill=chalk, width=6, joint="curve")
    # a little face on the kettle: sleepy lids (it stops), drawn as two arcs and a flat mouth
    dl.arc((kx - 80, ky - 30, kx - 30, ky + 10), 200, 340, fill=chalk, width=6)
    dl.arc((kx + 30, ky - 30, kx + 80, ky + 10), 200, 340, fill=chalk, width=6)
    dl.line([(kx - 26, ky + 34), (kx + 26, ky + 34)], fill=chalk, width=6)
    kc = kc.resize((round(800 * K), round(600 * K)), Image.LANCZOS)
    lay = chalk_layer(S.size); lay.alpha_composite(kc, (round(KX - kx * K), round(KY - ky * K)))
    chalk_finish(S, lay, 27)
    chalk_text(S, (930, 850), "ha ha!", F(MARK, 104), yel, "mm", 6.0, 28)
    chalk_text(S, (96, 712), "Z", F(MARK, 56), blue, "mm", -8.0, 29)
    chalk_text(S, (54, 668), "Z", F(MARK, 44), blue, "mm", -8.0, 30)
    S = S.filter(ImageFilter.GaussianBlur(0.5))
    im.alpha_composite(S, (sx0, sy0))
    # the frame's inner shadow on the slate
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    ds.rectangle((sx0, sy0, sx1, sy0 + 16), fill=(0, 0, 0, 90)); ds.rectangle((sx0, sy0, sx0 + 14, sy1), fill=(0, 0, 0, 70))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(im)
    d.rectangle((sx0 - 4, sy0 - 4, sx1 + 3, sy1 + 3), outline=(60, 34, 18, 255), width=6)
    # chalk tray: a ledge in front of the slate, with sticks and a felt eraser
    tr = wood(W - 40, 60, (134, 86, 48), 51, (62, 36, 18))
    dt = ImageDraw.Draw(tr); dt.rectangle((0, 0, tr.width - 1, 14), fill=(168, 118, 72, 255)); dt.rectangle((0, 0, tr.width - 1, tr.height - 1), outline=(54, 30, 16, 255), width=5)
    im.alpha_composite(tr, (20, H - 104))
    for (x, col, L, rot) in ((170, (244, 244, 236), 120, 3), (330, (248, 224, 120), 90, -4), (430, (244, 160, 160), 70, 8), (1120, (244, 244, 236), 54, 0)):
        st = Image.new("RGBA", (L + 20, 40), (0, 0, 0, 0)); dS = ImageDraw.Draw(st)
        dS.rounded_rectangle((4, 8, L + 4, 30), 10, fill=col + (255,), outline=(60, 40, 40, 255), width=3)
        dS.line([(10, 14), (L - 6, 14)], fill=(255, 255, 255, 140), width=3)
        st = st.rotate(rot, expand=True, resample=Image.BICUBIC); im.alpha_composite(st, (x, H - 132))
    ex, ey = 720, H - 150
    d.rounded_rectangle((ex, ey, ex + 190, ey + 38), 8, fill=(150, 100, 58, 255), outline=(54, 30, 16, 255), width=4)
    d.rectangle((ex + 6, ey + 38, ex + 184, ey + 58), fill=(120, 122, 128, 255), outline=(54, 30, 16, 255), width=4)
    d.line([(ex + 14, ey + 12), (ex + 176, ey + 12)], fill=(190, 140, 90, 255), width=4)
    # rope hook on the header so it hangs from the dock post
    im.save(f"{OUT}/chalkboard.png")

# ------------------------------------------------------------------------------------------- the boiler maker's plate
def maker_plate():
    """the cast brass plate riveted on every boiler: raised polished letters and rim on a dark sunk ground"""
    W, H = 1200, 640
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    brass, dark, hi = (214, 168, 74, 255), (58, 40, 22, 255), (250, 224, 150, 255)
    d.ellipse((0, 0, W - 1, H - 1), fill=brass)
    d.ellipse((34, 34, W - 35, H - 35), fill=dark)
    d.ellipse((60, 60, W - 61, H - 61), outline=brass, width=10)
    def emb(xy, txt, size, font=SLAB):
        f = F(font, size)
        d.text((xy[0] + 3, xy[1] + 4), txt, font=f, fill=(20, 12, 6, 255), anchor="mm")
        d.text(xy, txt, font=f, fill=brass, anchor="mm")
        d.text((xy[0] - 1, xy[1] - 2), txt, font=f, fill=(250, 224, 150, 120), anchor="mm")
    emb((W / 2, 196), "GEOCIST", 132)
    emb((W / 2, 318), "HEATING CO.", 104)
    d.line([(300, 392), (W - 300, 392)], fill=brass, width=8)
    emb((W / 2, 452), "STEAM BOILER  No. 7", 54, SERIF_B)
    emb((W / 2, 520), "TESTED 150 LBS  ·  1868", 42, SERIF_B)
    for (x, y) in ((W / 2, 22), (W / 2, H - 22), (22, H / 2), (W - 22, H / 2)):
        d.ellipse((x - 14, y - 14, x + 14, y + 14), fill=(150, 112, 44, 255)); d.ellipse((x - 9, y - 11, x + 5, y + 1), fill=hi)
    im.save(f"{OUT}/maker_plate.png")

# ------------------------------------------------------------------------------------------- name boards and signs
def board(name, text, W, H, bg, fg, trim, font=RYE, size=None, seed=1):
    im = Image.new("RGBA", (W, H), bg + (255,))
    streaks(im, 500, tuple(max(0, c - 30) for c in bg), 50, W * 0.2, 2, seed, 0.0, 0.03)
    blotch(im, 10, tuple(min(255, c + 20) for c in bg), 50, H * 0.8, seed + 1, 30)
    d = ImageDraw.Draw(im)
    d.rectangle((8, 8, W - 8, H - 8), outline=trim + (255,), width=max(6, H // 18))
    size = size or int(H * 0.62)
    f = F(font, size)
    while f.getlength(text) > W * 0.9: size -= 4; f = F(font, size)
    ctext(d, (W / 2 + 4, H / 2 + 6), text, f, (0, 0, 0, 120))
    ctext(d, (W / 2, H / 2), text, f, fg + (255,))
    im.save(f"{OUT}/{name}.png")

def gauge_plate():
    W, H = 256, 1024
    im = Image.new("RGBA", (W, H), (226, 216, 190, 255)); d = ImageDraw.Draw(im)
    streaks(im, 200, (150, 130, 100), 30, 50, 2, 31, 1.57, 0.1)
    d.rectangle((6, 6, W - 6, H - 6), outline=(80, 60, 40, 255), width=10)
    f = F(SLAB, 60)
    ctext(d, (W / 2, 120), "FULL", f, (40, 90, 50, 255))
    for i in range(9):
        y = 200 + i * 70; d.line([(40 if i % 2 == 0 else 80, y), (W - 40 if i % 2 == 0 else W - 80, y)], fill=(60, 50, 40, 255), width=6)
    d.rectangle((20, 812, W - 20, 828), fill=(200, 30, 30, 255))
    ctext(d, (W / 2, 900), "LOW", F(SLAB, 84), (200, 30, 30, 255))
    im.save(f"{OUT}/gauge_plate.png")

def dial():
    W = 1024; im = Image.new("RGBA", (W, W), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    c = W / 2
    d.ellipse((10, 10, W - 10, W - 10), fill=(236, 226, 196, 255), outline=(120, 90, 40, 255), width=18)
    # sectors along the top arc (needle at -60 deg .. +60 deg from up)
    labs = [("STOP", (60, 60, 60)), ("SLOW", (40, 110, 60)), ("HALF", (190, 140, 30)), ("FULL", (190, 40, 30))]
    for i, (lab, col) in enumerate(labs):
        a0 = -150 + i * 30; a1 = a0 + 30           # PIL degrees, clockwise from 3 o'clock: the top arc, 10 to 2 o'clock
        d.pieslice((70, 70, W - 70, W - 70), a0, a1, fill=col + (255,), outline=(250, 245, 230, 255), width=4)
    d.ellipse((230, 230, W - 230, W - 230), fill=(236, 226, 196, 255))
    for i, (lab, col) in enumerate(labs):
        a = math.radians(-150 + i * 30 + 15)
        r = 356; x, y = c + r * math.cos(a), c + r * math.sin(a)
        t = Image.new("RGBA", (300, 120), (0, 0, 0, 0)); ImageDraw.Draw(t).text((150, 60), lab, font=F(SLAB, 54), fill=(250, 245, 230, 255), anchor="mm")
        t = t.rotate(-math.degrees(a) - 90, resample=Image.BICUBIC, expand=True)
        im.alpha_composite(t, (int(x - t.width / 2), int(y - t.height / 2)))
    ctext(d, (c, c + 170), "ENGINE", F(RYE, 70), (90, 60, 30, 255))
    ctext(d, (c, c + 250), "ORDERS", F(RYE, 52), (90, 60, 30, 255))
    d.ellipse((c - 46, c - 46, c + 46, c + 46), fill=(120, 90, 40, 255))      # the needle hub (the needle is 3D)
    im.save(f"{OUT}/dial.png")

def ingot():
    W, H = 512, 256
    im = Image.new("RGBA", (W, H), (255, 255, 255, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((60, 50, W - 60, H - 50), radius=20, outline=(255, 255, 255, 255), width=8)
    ctext(d, (W / 2, H / 2 - 22), "FINE GOLD", F(SLAB, 56), (255, 255, 255, 255))
    ctext(d, (W / 2, H / 2 + 34), "999.9", F(SLAB, 44), (255, 255, 255, 255))
    im.save(f"{OUT}/ingot_stamp.png")

def sack():
    W, H = 512, 512
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    ctext(d, (W / 2, 150), "GOLDEN", F(RYE, 82), (70, 40, 26, 230))
    ctext(d, (W / 2, 250), "FLEECE", F(RYE, 82), (70, 40, 26, 230))
    ctext(d, (W / 2, 350), "GOLD DUST", F(SLAB, 56), (150, 34, 30, 230))
    im = im.filter(ImageFilter.GaussianBlur(1.2))
    im.save(f"{OUT}/sack_stamp.png")

def flame():
    """a stylised flame sheet: three tongues, yellow-white core to orange to red edges, soft alpha"""
    W, H = 512, 1024
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for k, (col, sc) in enumerate([((230, 60, 20), 1.0), ((255, 140, 30), 0.78), ((255, 215, 90), 0.52), ((255, 250, 210), 0.3)]):
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        for cx, h, w in ((0.5, 0.92, 0.42), (0.26, 0.6, 0.24), (0.74, 0.7, 0.26)):
            pts = []
            for i in range(41):
                t = i / 40; y = H - 20 - t * h * H * sc
                ww = w * W * sc * math.sin(math.pi * min(1, t * 1.15) ** 0.6) * (1 - t) ** 0.35
                pts.append((cx * W + ww / 2 + 18 * math.sin(t * 9 + cx * 7) * t, y))
            for i in range(40, -1, -1):
                t = i / 40; y = H - 20 - t * h * H * sc
                ww = w * W * sc * math.sin(math.pi * min(1, t * 1.15) ** 0.6) * (1 - t) ** 0.35
                pts.append((cx * W - ww / 2 + 18 * math.sin(t * 9 + cx * 7) * t, y))
            d.polygon(pts, fill=col + (255,))
        im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(6 + 4 * (3 - k))))
    im.save(f"{OUT}/flame.png")

def shingle(name, text, W, H, bg, fg, font=RYE, seed=3):
    board(name, text, W, H, bg, fg, (60, 40, 30), font, None, seed)

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    contract(); banner(); chalkboard(); maker_plate(); gauge_plate(); dial(); ingot(); sack(); flame()
    board("name_queen", "IRON QUEEN", 2048, 300, (122, 22, 30), (246, 204, 92), (246, 204, 92), RYE, seed=41)
    board("name_wren", "LITTLE WREN", 2048, 300, (32, 74, 138), (246, 240, 222), (246, 240, 222), RYE, seed=42)
    shingle("sign_assay", "ASSAY OFFICE", 1600, 360, (58, 82, 60), (246, 230, 180), seed=51)
    shingle("sign_store", "GENERAL STORE", 1600, 360, (140, 60, 36), (250, 236, 200), seed=52)
    shingle("sign_freight", "FREIGHT & GOLD", 1600, 360, (40, 52, 96), (246, 210, 110), seed=53)
    shingle("sign_hotel", "RIVER HOTEL", 1600, 360, (96, 40, 70), (250, 236, 200), seed=54)
    shingle("sign_landing", "COPPER LANDING", 1800, 340, (226, 214, 180), (60, 40, 30), SLAB, seed=55)
    print("textures written to", OUT)
