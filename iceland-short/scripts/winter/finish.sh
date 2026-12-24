#!/bin/bash
# wait for the render, then mux the mix (-14 LUFS) and make the 4K upscale
D=/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad/winter/final
while pgrep -f run_final.sh >/dev/null; do sleep 60; done
grep -q "RENDER DONE" $D/log.txt || { echo "RENDER NOT DONE"; tail -5 $D/log.txt; exit 1; }
ffmpeg -loglevel error -y -i $D/video_1080.mp4 -i $D/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -af "loudnorm=I=-14:TP=-1.5:LRA=11" -shortest -movflags +faststart $D/winter_1080p.mp4
ffmpeg -loglevel error -y -i $D/winter_1080p.mp4 -vf "scale=2160:3840:flags=lanczos" -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a copy -movflags +faststart $D/winter_4k.mp4
ls -la $D/winter_*.mp4; echo FINISHED
