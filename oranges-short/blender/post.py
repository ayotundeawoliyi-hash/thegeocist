"""Finishes the Blender frames into the video: the 6-frame dissolves (outgoing picture fading over the incoming one),
the word-by-word captions in Rick's caption look (Nunito Black 80 px, tight spacing, white with a thin black outline and a soft
dark shadow below-right, centred at 70.3 % height, appearing about 20 ms after the word starts, swapped instantly), then
encodes H.264 with the mix.
usage: python3 post.py <frames_dir> <mix.wav> <out.mp4> [--frames a:b] [--png outdir]"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import story
FONT = os.path.join(HERE, "fonts", "montserrat-latin-800-normal.woff2")
CAP_FONT = os.path.join(HERE, "fonts", "nunito-latin-900-normal.woff2")  # SIL OFL 1.1, fonts/NUNITO_LICENSE.txt
W, H = 1080, 1920
CAP_F = ImageFont.truetype(CAP_FONT, 80)   # nothing else is laid over the picture: no watermark or logo (Rick P113)
CAP_Y = 1350; LEAD = -0.02   # Rick: caption onset +10..+50 ms after the spoken word (P134)
CAP_SW, CAP_TRACK = 5, 2      # outline px, letters pulled 2 px closer (his captions are tightly set)

def caption_layer(text):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if not text: return lay
    xs = [CAP_F.getlength(text[:k]) - k * CAP_TRACK for k in range(len(text))]
    tw = CAP_F.getlength(text) - (len(text) - 1) * CAP_TRACK
    x0, y = W / 2 - tw / 2, CAP_Y + 30   # baseline; puts the letters in his band (y 1321-1390, centre 70.3 %)
    def draw(d, dx, dy, fill, stroke):
        for ch, x in zip(text, xs):
            if ch != " ": d.text((x0 + x + dx, y + dy), ch, font=CAP_F, fill=fill, stroke_width=CAP_SW if stroke else 0,
                                 stroke_fill=fill, anchor="ls")
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); draw(ImageDraw.Draw(sh), 3, 5, (0, 0, 0, 170), True)
    lay.alpha_composite(sh.filter(ImageFilter.GaussianBlur(3)))
    d = ImageDraw.Draw(lay)
    draw(d, 0, 0, (0, 0, 0, 255), True)          # all outlines first, so a letter's outline never covers its neighbour
    draw(d, 0, 0, (255, 255, 255, 255), False)
    return lay

def cap_at(t):
    for c in story.CAPS:
        if c["s"] - LEAD <= t < c["e"] - LEAD: return c["t"]
    return ""

def frame(fr_dir, f):
    im = Image.open(f"{fr_dir}/{f:05d}.png").convert("RGB")
    for j in story.JOINS:
        if j["d"] and j["f"] <= f < j["f"] + j["d"]:
            a = (f - j["f"] + 1) / (j["d"] + 1)
            old = Image.open(f"{fr_dir}/{f:05d}d.png").convert("RGB")
            im = Image.blend(old, im, a)
    if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
    t = f / story.FPS
    im = im.convert("RGBA")
    im.alpha_composite(caption_layer(cap_at(t)))
    return im.convert("RGB")

def main():
    fr_dir, mix, out = sys.argv[1:4]
    a, b = 0, story.TOTAL; png = None
    if "--frames" in sys.argv: a, b = map(int, sys.argv[sys.argv.index("--frames") + 1].split(":"))
    if "--png" in sys.argv: png = sys.argv[sys.argv.index("--png") + 1]; os.makedirs(png, exist_ok=True)
    if png:
        for f in range(a, b): frame(fr_dir, f).save(f"{png}/{f:05d}.png")
        return
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(story.FPS), "-i", "-",
           "-ss", f"{a / story.FPS:.3f}", "-t", f"{(b - a) / story.FPS:.3f}", "-i", mix,
           "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(a, b):
        p.stdin.write(frame(fr_dir, f).tobytes())
    p.stdin.close(); p.wait()
    print("wrote", out, b - a, "frames")

if __name__ == "__main__":
    main()
