#!/bin/bash
# joins the numbered source parts, unchanged, into the single city.js
export LC_ALL=C
cd "$(dirname "$0")/src" && cat p*.js > ../city.js && cd .. && cp city.js /tmp/c.mjs && node --check /tmp/c.mjs && wc -c city.js
