#!/bin/bash
# final 1080p render in fresh-process chunks (WebGL dies after ~650 frames), retry a chunk up to 3 times
SP=/tmp/claude-0/-home-user-thegeocist/14c48f94-a140-56ed-b6ca-442231532eb8/scratchpad
D=$SP/winter/final
cd /home/user/thegeocist/iceland-short
: > $D/list.txt
for r in 0-219 220-439 440-659 660-879 880-1099 1100-1319 1320-1479 1480-1632; do
  f=$D/part_$r.mp4
  for try in 1 2 3; do
    [ -s $f ] && break
    env ENTRY=src/videos/drive/dev/wfilm.tsx PROPS='{}' CRF=16 flock $SP/render.lock node scripts/render.mjs Dev $f 1 1 $r || rm -f $f
    find /tmp -maxdepth 1 -name 'remotion-webpack-bundle-*' -exec rm -r {} +
  done
  [ -s $f ] || { echo "CHUNK $r FAILED"; exit 1; }
  echo "file '$f'" >> $D/list.txt
  echo CHUNK $r OK $(date +%H:%M)
done
ffmpeg -loglevel error -y -f concat -safe 0 -i $D/list.txt -c copy $D/video_1080.mp4
echo RENDER DONE $(date +%H:%M)
