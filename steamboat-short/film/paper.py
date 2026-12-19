"""Rick-style newspaper insert for "People call it the Teakettle": a front page spins in, holds with a wobble, flies off."""
import math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
MONT = "/home/user/thegeocist/iceland-short/public/fonts/montserrat-latin-900-normal.woff2"
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
INK = (36, 23, 38)
def page(photo):
    W, H = 760, 940; im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((6, 6, W - 6, H - 6), 10, fill=(243, 234, 210), outline=INK, width=10)
    try: mast = ImageFont.truetype(SERIF, 52)
    except OSError: mast = ImageFont.truetype(MONT, 58)
    head = ImageFont.truetype(MONT, 96); sub = ImageFont.truetype(MONT, 36)
    def ctext(y, s, f, fill=INK):
        bb = d.textbbox((0, 0), s, font=f); d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], y), s, font=f, fill=fill)
    ctext(34, "THE RIVER GAZETTE", mast)
    d.line((30, 112, W - 30, 112), fill=INK, width=6); d.line((30, 124, W - 30, 124), fill=INK, width=3)
    ctext(132, "“THE", head, (180, 40, 34)); ctext(232, "TEAKETTLE!”", head, (180, 40, 34))
    ctext(350, "Little boat stops dead mid-race", sub)
    ph = photo.convert("L").convert("RGB"); ph = Image.blend(ph, Image.new("RGB", ph.size, (150, 120, 80)), 0.28)
    ph = ph.resize((W - 120, 330)); im.paste(ph, (60, 410)); d.rectangle((60, 410, W - 60, 740), outline=INK, width=6)
    for c in range(2):                                   # columns of text as grey bars
        x0 = 60 + c * (W - 120) // 2 + (12 if c else 0); x1 = x0 + (W - 120) // 2 - 24
        for r in range(6):
            y = 768 + r * 25; xe = x1 - (60 if r == 5 else (r * 37) % 40)
            d.rounded_rectangle((x0, y, xe, y + 11), 5, fill=(140, 126, 110))
    return im
def overlay(frame, t, p, t0, t1):
    """paste page p over frame at time t: spin in over 0.35 s, hold with a little wobble, quick fly-out over the last 0.2 s"""
    if not t0 <= t < t1: return frame
    u = t - t0
    if u < 0.35: k = u / 0.35; e = 1 - (1 - k) ** 3; sc = 0.05 + 0.95 * e; rot = 720 * (1 - e) - 6
    else: sc = 1 + 0.015 * math.sin(u * 7); rot = -6 + 1.5 * math.sin(u * 4.3)
    if t1 - t < 0.2: q = (t1 - t) / 0.2; sc *= q; rot -= 200 * (1 - q)
    if sc < 0.03: return frame
    pp = p.resize((max(1, int(p.width * sc)), max(1, int(p.height * sc))), Image.LANCZOS).rotate(rot, expand=True, resample=Image.BICUBIC)
    sh = Image.new("RGBA", pp.size, (0, 0, 0, 0)); sh.putalpha(pp.getchannel("A").point(lambda a: a * 0.45)); sh = sh.filter(ImageFilter.GaussianBlur(14))
    out = frame.convert("RGBA"); cx, cy = 540, 800
    out.alpha_composite(sh, (cx - pp.width // 2 + 14, cy - pp.height // 2 + 22)); out.alpha_composite(pp, (cx - pp.width // 2, cy - pp.height // 2))
    return out.convert("RGB")
