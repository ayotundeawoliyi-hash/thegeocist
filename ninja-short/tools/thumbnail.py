import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
SP = sys.argv[1]; FONT = sys.argv[2]
im = Image.open(SP + "/thumb/j/probe/p24_0.jpg").convert("RGB")
im = ImageEnhance.Color(im).enhance(1.28); im = ImageEnhance.Contrast(im).enhance(1.08); im = ImageEnhance.Brightness(im).enhance(1.05)
W, H = im.size
# a soft dark fade at the bottom so the words pop
fade = Image.new("L", (W, H), 0); fd = ImageDraw.Draw(fade)
for y in range(int(H * 0.68), H): fd.line([(0, y), (W, y)], fill=int(170 * max(0.0, (y - H * 0.68) / (H * 0.32)) ** 1.4))
im = Image.composite(Image.new("RGB", (W, H), (10, 8, 20)), im, fade)
def line(txt, y, fill, maxw, size):
    f = ImageFont.truetype(FONT, size)
    while ImageDraw.Draw(im).textlength(txt, font=f) > maxw: size -= 4; f = ImageFont.truetype(FONT, size)
    d = ImageDraw.Draw(im); tw = d.textlength(txt, font=f); x = (W - tw) / 2
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((x + 10, y + 14), txt, font=f, fill=(0, 0, 0, 200), stroke_width=int(size * 0.09), stroke_fill=(0, 0, 0, 200))
    im.paste(sh.filter(ImageFilter.GaussianBlur(8)), (0, 0), sh.filter(ImageFilter.GaussianBlur(8)))
    d = ImageDraw.Draw(im); d.text((x, y), txt, font=f, fill=fill, stroke_width=int(size * 0.085), stroke_fill=(16, 12, 20))
    return size
s1 = line("ASLEEP AT", 1470, (255, 255, 255), W - 90, 170)
line("3 A.M.?!", 1470 + int(s1 * 1.0), (255, 205, 40), W - 70, 250)
im.save(SP + "/thumb/Ninja_Thumbnail_v2.jpg", quality=95); im.resize((540, 960)).save(SP + "/thumb/prev2.jpg", quality=90)
