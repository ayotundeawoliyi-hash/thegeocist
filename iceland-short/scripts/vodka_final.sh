#!/bin/bash
# vodka_final.sh <workdir>: 1080p picture in fresh-process chunks, two at a time; finished chunks are kept, so it can be re-run to resume
D=$1; cd "$(dirname "$0")/.."; bash scripts/vodka_public.sh; mkdir -p $D
one(){ r=$1; f=$D/part_$r.mp4; for try in 1 2 3; do [ -s $f ] && break; env PUBLIC=public-vodka ENTRY=src/videos/drive/dev/vodka.tsx PROPS='{}' CRF=16 nice node scripts/render.mjs Dev $D/tmp_$r.mp4 1 1 $r >$D/log_$r.txt 2>&1 && mv $D/tmp_$r.mp4 $f; done; [ -s $f ] && echo "CHUNK $r OK $(date +%H:%M)" || echo "CHUNK $r FAILED"; }
export -f one; export D
printf '%s\n' 0-119 120-239 240-359 360-479 480-599 600-719 720-839 840-959 960-1079 1080-1199 1200-1319 1320-1439 1440-1559 1560-1679 1680-1745 | xargs -P 2 -I{} bash -c 'one {}'
echo ALL DONE
