import json, os, subprocess, re
from PIL import Image, ImageDraw, ImageFont
SP = "/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/"
FR, OUT = SP + "film/frames/", SP + "film/cap/"; os.makedirs(OUT, exist_ok=True)
W = json.load(open(SP + "steam/voice/words.json")); W = W.get("words", W) if isinstance(W, dict) else W
words = [(x.get("start", x.get("s")), x.get("end", x.get("e")), x.get("word", x.get("w"))) for x in W]
KEY = {"hole", "lead", "steamboats", "contract", "richest", "gold", "bonus", "youngest", "plug", "hole", "perfect", "never", "melts", "teakettle",
       "weird", "fastest", "grins", "warm", "cherry", "red", "water", "final", "screams", "dies", "drifts", "quiet", "signs", "only"}
groups, i = [], 0
while i < len(words):
    g = [words[i]]
    if i + 1 < len(words) and len(words[i][2]) + len(words[i + 1][2]) <= 11 and not re.search(r"[.?!,]$", words[i][2]): g.append(words[i + 1])
    groups.append(g); i += len(g)
cues = []
for k, g in enumerate(groups):
    a = g[0][0]; b = groups[k + 1][0][0] if k + 1 < len(groups) else g[-1][1] + 0.5
    b = min(b, g[-1][1] + 0.6); cues.append((a, b, g))
F = ImageFont.truetype(SP + "dl_font/fredoka.ttf", 118)
N = len([f for f in os.listdir(FR) if f.endswith(".jpg")])
for n in range(N):
    t = n / 30; im = Image.open(FR + f"f{n:05d}.jpg").convert("RGB")
    c = next((c for c in cues if c[0] <= t < c[1]), None)
    if c:
        d = ImageDraw.Draw(im); parts = [w[2].upper().strip(",.?!") if False else w[2].upper() for w in c[2]]
        txt = " ".join(parts); key = any(re.sub(r"[^a-z]", "", w[2].lower()) in KEY for w in c[2])
        age = t - c[0]; s = 1.0 + 0.12 * max(0, 1 - age / 0.12)  # small pop on entry
        f = F if s == 1 else ImageFont.truetype(SP + "dl_font/fredoka.ttf", int(118 * s))
        bb = d.textbbox((0, 0), txt, font=f, stroke_width=14); x = (1080 - (bb[2] - bb[0])) // 2; y = int(1920 * 0.60) - (bb[3] - bb[1]) // 2
        d.text((x + 6, y + 9), txt, font=f, fill=(20, 10, 20), stroke_width=14, stroke_fill=(20, 10, 20))
        d.text((x, y), txt, font=f, fill=(255, 214, 64) if key else (255, 255, 255), stroke_width=14, stroke_fill=(24, 14, 26))
    im.save(OUT + f"f{n:05d}.jpg", quality=94)
print("captioned", N)
V = SP + "film/steamboat_1080.mp4"; V4 = SP + "film/steamboat_4k.mp4"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", OUT + "f%05d.jpg", "-i", SP + "steam/voice/voice_raw.wav",
  "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,apad", "-shortest", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", V], check=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", V, "-vf", "scale=2160:3840:flags=lanczos", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
  "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", V4], check=True)
print("done", V, V4)
