"""The decision card for one build step: the version before (red frame) beside the version after (green frame) on a
dark navy board, with the step's name ("6  The characters · step 6 of 13"). One card per step, sent to the user, who
picks. Several frames per side are allowed (they are stacked in rows: pair 1 before/after, pair 2 ...).

usage: python3 -I step_pair.py out.png "<step number>" "<step name>" before1.png after1.png [before2.png after2.png ...]
"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

out, num, name, *imgs = sys.argv[1:]
assert imgs and len(imgs) % 2 == 0, "give before/after images in pairs"
H = 900                     # height of each frame on the card
PAD, GAP, TOP = 70, 120, 150
BG = (24, 32, 64)
RED, GREEN = (226, 64, 64), (52, 190, 110)

def font(px):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        try: return ImageFont.truetype(f, px)
        except OSError: pass
    return ImageFont.load_default()

def framed(path, col):
    im = Image.open(path).convert("RGB"); w = round(im.width * H / im.height); im = im.resize((w, H), Image.LANCZOS)
    r, b = 28, 10
    card = Image.new("RGBA", (w + 2 * b + 60, H + 2 * b + 60), (0, 0, 0, 0))
    glow = Image.new("RGBA", card.size, (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
    gd.rounded_rectangle([30, 30, 30 + w + 2 * b, 30 + H + 2 * b], r + b, outline=col + (170,), width=b + 8)
    card = Image.alpha_composite(card, glow.filter(ImageFilter.GaussianBlur(14)))
    mask = Image.new("L", (w, H), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, H - 1], r, fill=255)
    card.paste(im, (30 + b, 30 + b), mask)
    ImageDraw.Draw(card).rounded_rectangle([30, 30, 30 + w + 2 * b, 30 + H + 2 * b], r + b, outline=col + (255,), width=b)
    return card

pairs = [(framed(imgs[i], RED), framed(imgs[i + 1], GREEN)) for i in range(0, len(imgs), 2)]
W = PAD * 2 + max(a.width + GAP + b.width for a, b in pairs)
Ht = TOP + sum(max(a.height, b.height) for a, b in pairs) + PAD
board = Image.new("RGBA", (W, Ht), BG + (255,))
d = ImageDraw.Draw(board)
# the step badge: a red disc with the number, the name, "step N of 13"
f1, f2 = font(44), font(40)
label = f"{name}"; sub = f" · step {num} of 13"
lw = d.textlength(label, font=f1) + d.textlength(sub, font=f2)
d.rounded_rectangle([PAD - 20, 40, PAD + 90 + lw + 30, 112], 36, fill=(14, 20, 44))
d.ellipse([PAD - 4, 52, PAD + 44, 100], fill=(232, 72, 48))
d.text((PAD + 20, 76), str(num), font=font(30), fill="white", anchor="mm")
d.text((PAD + 64, 76), label, font=f1, fill="white", anchor="lm")
d.text((PAD + 64 + d.textlength(label, font=f1), 78), sub, font=f2, fill=(160, 170, 200), anchor="lm")
y = TOP
for a, b in pairs:
    x = (W - (a.width + GAP + b.width)) // 2
    board.alpha_composite(a, (x, y)); board.alpha_composite(b, (x + a.width + GAP, y))
    y += max(a.height, b.height)
board.convert("RGB").save(out)
print("wrote", out, board.size)
