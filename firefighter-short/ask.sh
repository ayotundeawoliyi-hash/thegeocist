#!/bin/bash
# ask.sh name sheet out.jpg W spp t,t,.. cols   |  ask.sh name exec file.py  | ask.sh name quit
n=$1; shift; id=$(date +%s%N); for i in $(seq 1 900); do [ -f cmd/$n.up ] && break; sleep .2; done; printf '%s\n' "$id" "$@" > cmd/$n.tmp; mv cmd/$n.tmp cmd/$n.req; for i in $(seq 1 2900); do [ -f cmd/$n.$id.out ] && break; sleep .2; done; grep -E 'Error|line [0-9]+, in|^info' cmd/$n.$id.out | grep -v CUEW | tail -${TL:-24}
