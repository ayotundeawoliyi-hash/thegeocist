#!/bin/bash
# renderall.sh <seconds> set set ... : renders every missing frame of the sets, one set after the other, stops cleanly when the time is up
cd /work/bl/fire; end=$(( $(date +%s) + $1 )); shift
for s in "$@"; do
  for try in 1 2 3; do
    left=$(( end - $(date +%s) )); [ $left -lt 90 ] && { echo "time is up before $s"; exit 0; }
    LIMIT=$left ../v313/bin/python film.py $s frames fr/$s 864 4 0 1982 > st/fr_$s.$try.log 2>&1; rc=$?
    echo "$(date +%H:%M:%S) $s try $try code $rc frames $(ls fr/$s | grep -c '^[0-9]')"; [ $rc -eq 0 ] && break
  done
done
