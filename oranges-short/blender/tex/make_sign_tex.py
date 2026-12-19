"""Painted lettering textures for the sets (Rick's sets carry readable words on their items): run with python3 (PIL),
writes PNGs next to this file. Fonts: ../fonts (OFL / Apache, see SIGN_FONTS.md).
  sign_tower.png   the water tower's painted name, "TheGeocist" over "Co.", wrapped round the tank by grove.tower()"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "..", "fonts")


def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def fit(text, fname, width, start=400):
    s = start
    while s > 10:
        f = font(fname, s)
        if f.getbbox(text)[2] - f.getbbox(text)[0] <= width:
            return f
        s -= 4
    return font(fname, s)


def painted(d, xy, text, f, fill, ink, stroke):
    """letters with a thick outline, centred on xy"""
    d.text(xy, text, font=f, fill=fill, anchor="mm", stroke_width=stroke, stroke_fill=ink)


def tower(path, W=2048, H=1078):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cream, navy, orange, leaf = (247, 237, 212, 255), (30, 42, 78, 255), (247, 140, 32, 255), (58, 128, 52, 255)
    # two painted rails round the band
    for y in (int(H * 0.08), int(H * 0.92)):
        d.rounded_rectangle((int(W * 0.06), y - 14, int(W * 0.94), y + 14), radius=14, fill=navy)
        d.rounded_rectangle((int(W * 0.06) + 8, y - 6, int(W * 0.94) - 8, y + 6), radius=6, fill=cream)
    f1 = fit("TheGeocist", "alfa-slab-one-latin-400-normal.woff2", W * 0.84)
    painted(d, (W // 2, int(H * 0.38)), "TheGeocist", f1, cream, navy, 22)
    f2 = font("alfa-slab-one-latin-400-normal.woff2", int(f1.size * 0.62))
    painted(d, (W // 2, int(H * 0.72)), "Co.", f2, cream, navy, 16)
    # one painted orange each side of "Co." (single fruit, smooth: no dots)
    for cx in (W // 2 - int(f1.size * 0.95), W // 2 + int(f1.size * 0.95)):
        cy, r = int(H * 0.72), int(f2.size * 0.33)
        d.ellipse((cx - r - 8, cy - r - 8, cx + r + 8, cy + r + 8), fill=navy)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=orange)
        d.ellipse((cx - r * 0.55, cy - r * 0.62, cx - r * 0.05, cy - r * 0.25), fill=(255, 196, 110, 255))
        d.polygon([(cx + 2, cy - r - 2), (cx + r * 0.9, cy - r * 1.45), (cx + r * 0.25, cy - r * 0.8)], fill=leaf, outline=navy)
    im.save(path)


if __name__ == "__main__":
    tower(os.path.join(HERE, "sign_tower.png"))
    print("wrote sign_tower.png")
