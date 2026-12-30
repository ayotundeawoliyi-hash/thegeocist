"""Contact sheets for checking sprites: python3 sheet.py out.png <glob or names...> [--per 8] [--bg sky|grey] [--h 420]"""
import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
args = sys.argv[1:]
out = args.pop(0)
per, bg, H = 8, "grey", 420
names = []
i = 0
while i < len(args):
    a = args[i]
    if a == "--per": per = int(args[i+1]); i += 2; continue
    if a == "--bg": bg = args[i+1]; i += 2; continue
    if a == "--h": H = int(args[i+1]); i += 2; continue
    names += sorted(glob.glob(a)) if any(ch in a for ch in "*?") else [a]
    i += 1
ims = [(os.path.basename(n)[:-4], Image.open(n).convert("RGBA")) for n in names]
cw = max(int(im.width*H/im.height) for _, im in ims)
rows = (len(ims) + per - 1)//per
sheet = Image.new("RGB", (min(per, len(ims))*cw, rows*(H + 22)), (128, 128, 132))
d = ImageDraw.Draw(sheet)
if bg == "sky":
    for y in range(sheet.height):
        k = (y % (H + 22))/(H + 22)
        d.line([(0, y), (sheet.width, y)], fill=(int(40 + 160*k), int(110 + 120*k), int(220 + 30*k)))
try: font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 13)
except Exception: font = None
for k, (n, im) in enumerate(ims):
    r = im.resize((int(im.width*H/im.height), H), Image.LANCZOS)
    x = (k % per)*cw + (cw - r.width)//2; y = (k//per)*(H + 22)
    sheet.paste(r, (x, y), r)
    d.text(((k % per)*cw + 4, y + H + 3), n[:int(cw/7)], fill=(255, 255, 255), font=font)
sheet.save(out)
print(out, sheet.size)
