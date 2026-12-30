#!/bin/bash
# the vodka short's own small public folder (hard links into public/): bundling copies it for every render, so keep it lean
cd "$(dirname "$0")/.."; P=public-vodka; mkdir -p $P/winter/{wlake,m,ph,draco} $P/vodka
cp -rlf public/vodka/. $P/vodka/; cp -rlf public/fonts $P/ ; cp -lf public/winter/wlake/waternormals.jpg $P/winter/wlake/; cp -rlf public/winter/fonts $P/winter/
for t in $(grep -oh 'needTex(\[[^]]*' src/videos/drive/sets/v*.ts src/videos/drive/sets/winterTown.ts | grep -o '"[^"]*"' | tr -d '"' | sort -u); do cp -lf public/winter/ph/${t}_*.jpg $P/winter/ph/ 2>/dev/null; done
for m in $(grep -oh 'needPH(\[[^]]*' src/videos/drive/sets/v*.ts | grep -o '"[^"]*"' | tr -d '"' | sort -u); do cp -rlf public/winter/m/$m $P/winter/m/; done
for t in $(grep -o 'tex: "[^"]*"' src/videos/drive/sets/geokit.ts | cut -d\" -f2 | sort -u); do cp -lf public/winter/ph/${t}_*.jpg $P/winter/ph/; done
du -sh $P
