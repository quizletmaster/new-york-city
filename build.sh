#!/bin/bash
# joins the numbered source parts, unchanged, into the single city.js, and writes the model files as base64 text
export LC_ALL=C
cd "$(dirname "$0")/src" && cat p*.js > ../city.js && cd .. && cp city.js /tmp/c.mjs && node --check /tmp/c.mjs && wc -c city.js
for f in data/*.bin data/people/*.bin; do base64 "$f" | tr -d '\n' > "$f.txt"; done
