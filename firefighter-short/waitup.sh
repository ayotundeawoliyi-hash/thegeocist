#!/bin/bash
# waits until a live scene is up or has failed
for i in $(seq 1 500); do [ -f cmd/$1.up ] && break; grep -q "Traceback" "$2" 2>/dev/null && { sleep 1; grep -vE "CUEW" "$2" | tail -8; exit 1; }; sleep .3; done; grep '^info' "$2" | tail -2
