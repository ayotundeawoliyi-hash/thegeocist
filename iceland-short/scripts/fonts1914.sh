#!/bin/bash
# The handwriting font of Ruth's letter (Schoolbell, OFL, from @fontsource on npm) into public-vodka/fonts, which git leaves out.
set -e; cd "$(dirname "$0")/.."; T=$(mktemp -d); (cd "$T" && npm pack @fontsource/schoolbell >/dev/null 2>&1 && tar xzf fontsource-schoolbell-*.tgz)
mkdir -p public-vodka/fonts; cp "$T/package/files/schoolbell-latin-400-normal.woff2" public-vodka/fonts/; rm -r "$T"
