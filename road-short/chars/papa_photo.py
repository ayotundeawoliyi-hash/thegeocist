"""Alfie's photograph: his father in his 1914 uniform with a laughing Alfie beside him, taken at a studio in Plymouth, in an oak frame.
Run: PUPINK=#2c1f29 PUPLINE=0.72 python3 papa_photo.py WORKDIR OUT.png"""
import os, sys, math, random, subprocess
import puppy_cast as PC
from puppy_cast import V, RC, INK, mix, ink, clean_shape, GOLD, st, line, peaked, btn, person, FRE, NO, PUP
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps, ImageChops
import numpy as np
W, O = sys.argv[1:3]; K, KD = "#A08656", "#7C6640"
def badge(d): d.add(f'<path d="M 0,-134 C 20,-126 22,-104 0,-92 C -22,-104 -20,-126 0,-134 Z" fill="{GOLD}" {ink(4.5)}/><path d="M 0,-126 L 0,-100 M -9,-115 L 9,-115" stroke="{mix(GOLD, INK, .5)}" stroke-width="4" stroke-linecap="round"/>')
def cap(d): peaked(d, K, KD, "#6B4630", badge, visor="#4A3828")
def tunic(d, top, bot):
    top += 14; lt = mix(K, "#ffffff", .12)
    d.add(f'<path d="M 0,{top+20} L 2,{bot}" {ink(4.5)}/>')
    for s in (-1, 1):
        clean_shape(d, f"M 0,{top+30} L {s*8},{top-10} L {s*64},{top-6} L {s*70},{top+26} L {s*30},{top+44} Z", lt, light=.2, dark=.26)                        # turned-down collar
        d.add(f'<circle cx="{s*40}" cy="{top+14}" r="7" fill="{GOLD}" {ink(3)}/>')
        clean_shape(d, f"M {s*20},{top+84} l {s*52},-4 l {s*2},52 l {s*-52},5 Z", lt, light=.12, dark=.2)                                                          # breast pockets with a pleat and a flap
        d.add(f'<path d="M {s*46},{top+100} l {s*1},34" stroke="{mix(K, INK, .4)}" stroke-width="3.4"/>'); clean_shape(d, f"M {s*17},{top+78} l {s*58},-4 l {s*1},16 l {s*-28},12 l {s*-30},-7 Z", K, light=.2, dark=.24); btn(d, s * 46, top + 90, 5)
        clean_shape(d, f"M {s*62},{top-2} L {s*120},{top+14} L {s*116},{top+32} L {s*60},{top+20} Z", KD, light=.2, dark=.2)                                       # shoulder straps
    for y in (top + 52, top + 86, top + 120, top + 154): btn(d, 1, y, 7.4)
    y = top + 176; d.add(f'<path d="M -190,{y} Q 0,{y+10} 190,{y} L 190,{y+26} Q 0,{y+36} -190,{y+26} Z" fill="#7A4E2C" {ink(5)}/><rect x="-19" y="{y+1}" width="38" height="33" rx="4" fill="{GOLD}" {ink(4.5)}/><rect x="-9" y="{y+10}" width="18" height="15" rx="2" fill="#7A4E2C" {ink(3)}/>'); st(d, f"M -160,{y+7} Q 0,{y+16} 160,{y+7}", "#D9A878", 2.6)
V.P.update(RC.CAST); V.P.update(PUP); V.P["papa"] = person(K, tunic, (150, 200), 392, cap, "happy", "#6B4630", ("bushy", "#6B4630"), "#5A4030", K, ("#F0B9A0", KD), None, 38, (0, 2, 4), FRE)
J = []
for n, f in (("papa", "happy"), ("alfie", "laugh")): open(f"{W}/{n}.svg", "w").write(V.draw(n, f).svg()); J += [f"{W}/{n}.svg", f"{W}/{n}.png"]
assert not subprocess.call(["node", V.REND, "2.2"] + J)
fit = lambda k, h: (lambda i: i.resize((round(i.width * h / i.height), h), Image.LANCZOS))((lambda i: i.crop(i.getbbox()))(Image.open(f"{W}/{k}.png").convert("RGBA")))
# ---- the photograph itself: a painted studio cloth, a draped curtain, a carpet
random.seed(4); PW, PH = 760, 960; bg = Image.new("RGB", (PW, PH), "#cfc6b4"); a = np.zeros((PH, PW), np.float32); rs = np.random.RandomState(6)
for s, w in ((5, 1), (10, .6), (22, .3)): a += w * np.asarray(Image.fromarray(rs.rand(s + 1, s).astype(np.float32)).resize((PW, PH), Image.BICUBIC))
a = (a - a.min()) / (a.max() - a.min()); y = np.linspace(0, 1, PH)[:, None]; x = np.linspace(-1, 1, PW)[None]; L = 150 + 62 * a - 34 * np.abs(x + .1) ** 2 + 26 * np.exp(-((x * 1.3) ** 2 + ((y - .3) * 2.6) ** 2)); bg = Image.fromarray(np.clip(L, 0, 255).astype(np.uint8)).convert("RGB"); d = ImageDraw.Draw(bg)
cur = Image.new("RGBA", (PW, PH)); c = ImageDraw.Draw(cur)
for i in range(190):                                                                                                                                          # folds of the curtain, gathered by a cord
    t = i / 190; pts = [(PW - 190 * (1 - t) * (1 - .52 * math.exp(-((v - .56) / .13) ** 2)) + 3, v * PH) for v in np.linspace(-.02, .86, 60)]; g = int(96 + 52 * math.sin(t * 24) + 14 * math.sin(t * 61)); c.line(pts, fill=(g, g, g, 255), width=5)
c.line([(PW - 104, PH * .555), (PW, PH * .575)], fill=(214, 214, 214, 255), width=15); c.line([(PW - 104, PH * .555), (PW, PH * .575)], fill=(120, 120, 120, 255), width=3); bg.paste(cur.filter(ImageFilter.GaussianBlur(1.6)), (0, 0), cur.filter(ImageFilter.GaussianBlur(1.6)))
fl = Image.new("L", (PW, PH), 0); ImageDraw.Draw(fl).rectangle((0, int(PH * .86), PW, PH), fill=255); bg.paste(Image.new("RGB", (PW, PH), "#7d7d7d"), (0, 0), fl); d.line((0, PH * .86, PW, PH * .86), fill="#5a5a5a", width=5)
pa, al = fit("papa", 1120), fit("alfie", 820)
def put(im, cx, top):
    sh = Image.new("RGBA", im.size, (30, 26, 24, 0)); sh.putalpha(im.getchannel("A").point(lambda v: v * .42)); q = Image.new("RGBA", (PW, PH)); q.paste(sh, (cx - im.width // 2 + 26, top + 16)); q = q.filter(ImageFilter.GaussianBlur(13)); bg.paste(q, (0, 0), q); bg.paste(im, (cx - im.width // 2, top), im)
put(pa, 268, 64); put(al, 530, 380)
# ---- printing: warm sepia with deep browns, a pale edge, grain, a few scratches and a crease
g = np.asarray(ImageOps.autocontrast(bg.convert("L"), cutoff=(.5, .3))).astype(np.float32) / 255; g = g * .93 + .04; g += rs.normal(0, .014, g.shape); r = np.sqrt((x * .9) ** 2 + ((y - .5) * 1.9) ** 2); g = g + (0.95 - g) * np.clip((r - .98) / .4, 0, .75)
A0, A1, A2 = (np.array(v, np.float32) for v in ((46, 26, 18), (168, 118, 72), (252, 238, 206))); g = np.clip(g, 0, 1)[..., None]; ph = np.where(g < .5, A0 + (A1 - A0) * g * 2, A1 + (A2 - A1) * (g * 2 - 1)); ph = Image.fromarray(np.clip(ph, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(ph, "RGBA")
for _ in range(9): X, Y = random.random() * PW, random.random() * PH; d.line((X, Y, X + random.uniform(-9, 9), Y + random.uniform(20, 90)), fill=(255, 246, 220, 80), width=1)
d.line((PW - 74, 0, PW, 88), fill=(255, 244, 214, 170), width=3); d.line((PW - 71, 0, PW, 84), fill=(90, 56, 34, 120), width=2)
# ---- the card mount and an oak frame with mitred corners, lit from the upper left
FW, FH, B, M = 1000, 1270, 74, 46; f = Image.new("RGB", (FW, FH), "#8a5a34"); n = np.asarray(Image.fromarray(rs.rand(260, 9).astype(np.float32)).resize((max(FW, FH), max(FW, FH)), Image.BICUBIC)); n2 = np.asarray(Image.fromarray(rs.rand(700, 14).astype(np.float32)).resize((max(FW, FH), max(FW, FH)), Image.BICUBIC)); gr = (n * .6 + n2 * .4 - .5); base = np.array((150, 97, 54), np.float32); yy, xx = np.mgrid[0:FH, 0:FW]; side = np.argmin(np.stack([yy, xx, FH - 1 - yy, FW - 1 - xx]), 0); dep = np.min(np.stack([yy, xx, FH - 1 - yy, FW - 1 - xx]), 0) / B
gh, gv = gr[:FH, :FW], gr.T[:FH, :FW]; w = np.where((side % 2) == 0, gh, gv); lit = np.choose(side, [1.16, 1.06, .8, .86]); prof = np.where(dep < .2, .86 + dep, np.where(dep < .74, 1.04 - .08 * np.cos((dep - .2) * 11), .72)); f = Image.fromarray(np.clip(base * ((1 + w * .75) * lit * prof)[..., None], 0, 255).astype(np.uint8)); d = ImageDraw.Draw(f)
for p in ((0, 0, B, B), (FW, 0, FW - B, B), (0, FH, B, FH - B), (FW, FH, FW - B, FH - B)): d.line(p, fill="#4a2c1a", width=4)
gold = (224, 178, 88); d.rectangle((B - 11, B - 11, FW - B + 11, FH - B + 11), outline=gold, width=9); d.rectangle((B - 2, B - 2, FW - B + 2, FH - B + 2), outline="#4a2c1a", width=3); mt = np.clip(np.array((240, 226, 194), np.float32) + rs.normal(0, 3, (FH - 2 * B, FW - 2 * B, 1)), 0, 255).astype(np.uint8); f.paste(Image.fromarray(mt), (B, B)); d.line((B, B + 4, FW - B, B + 4), fill="#a8936c", width=9); d.line((B + 4, B, B + 4, FH - B), fill="#a8936c", width=9)
pw = FW - 2 * B - 2 * M; hh = round(pw * PH / PW); f.paste(ph.resize((pw, hh), Image.LANCZOS), (B + M, B + M)); d.rectangle((B + M - 5, B + M - 5, B + M + pw + 4, B + M + hh + 4), outline="#6e4c30", width=5)
F = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s); d.text((FW / 2, (B + M + hh + FH - B) / 2 + 3), "THEGEOCIST STUDIO · 1914", font=F(35), fill="#6e4c30", anchor="mm"); d.rectangle((0, 0, FW - 1, FH - 1), outline=INK, width=13); f.save(O); print(O, f.size, hh)
