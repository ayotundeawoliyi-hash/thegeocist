# Assemble the Shed short: the main render + its cross-dissolves + the sound mix -> one MP4.
# Each dissolve handle (ShedHandles, story.ts JOINS) is the outgoing shot rendered for d frames from the join; it is
# laid over the incoming shot with its alpha falling from 1 to 0, so the cut becomes a d-frame cross-dissolve.
# The tail (ShedTail: the last shot held for the music's final hit) follows the main render, and the picture fades
# to black over the last 0.9 s, with the sound (shed_audio.py fades it over the same stretch).
# usage: python3 -I shed_assemble.py <main.mp4> <handles.mp4> <tail.mp4> <mix.wav> <out.mp4> [crf]
import json, re, subprocess, sys, os

main, hand, tail, mix, out = sys.argv[1:6]
crf = sys.argv[6] if len(sys.argv) > 6 else "16"
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "..", "src", "videos", "shed", "timing.ts")).read()
TAIL = int(re.search(r"SHED_TAIL_FRAMES = (\d+);", open(os.path.join(HERE, "..", "src", "videos", "shed", "Shed.tsx")).read()).group(1))
LINES = json.loads(re.search(r"export const LINES[^=]*=\s*(\[.*?\]);", src).group(1))
END = float(re.search(r"export const END = ([\d.]+);", src).group(1))
FPS = 30
F = lambda t: round(t * FPS)
Aj = lambda n, d=0.1: LINES[n - 1]["s"] + d
# shot starts, as story.ts SHOTS (ids 2..19)
starts = {2: Aj(2), 3: Aj(3), 4: Aj(4), 5: Aj(5), 6: Aj(6), 7: Aj(7, 0), 8: Aj(8), 9: Aj(9), 10: Aj(10), 11: Aj(11, 0), 12: Aj(12, 0), 13: Aj(13),
          14: Aj(14), 15: Aj(16), 16: Aj(17), 17: Aj(19), 18: Aj(21), 19: Aj(22, 0)}
joins = [(F(starts[i]), 0 if i in (7, 12, 19) else 6) for i in range(2, 20)]
handles, off = [], 0
for f, d in joins:
    if d: handles.append((f, d, off)); off += d
parts, last = ["[0:v][2:v]concat=n=2:v=1:a=0[base]"], "[base]"
for k, (f, d, o) in enumerate(handles):
    t0 = f / FPS
    parts.append(f"[1:v]trim=start_frame={o}:end_frame={o + d},setpts=PTS-STARTPTS+{t0:.6f}/TB,format=yuva420p,"
                 f"fade=t=out:st={t0:.6f}:d={d / FPS:.6f}:alpha=1[h{k}]")
    parts.append(f"{last}[h{k}]overlay=eof_action=pass:enable='between(n,{f},{f + d - 1})'[v{k}]")
    last = f"[v{k}]"
NF = F(END) + TAIL
parts.append(f"{last}fade=t=out:st={(NF / FPS) - 1.0:.4f}:d=0.9,format=yuv420p[vout]")
cmd = ["ffmpeg", "-y", "-v", "error", "-stats", "-i", main, "-i", hand, "-i", tail, "-i", mix, "-filter_complex", ";".join(parts), "-map", "[vout]", "-map", "3:a",
       "-c:v", "libx264", "-preset", "slow", "-crf", crf, "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", "30", "-frames:v", str(NF),
       "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", "-shortest", out]
print(f"{len(handles)} dissolves at frames {[h[0] for h in handles]}", flush=True)
subprocess.run(cmd, check=True)
