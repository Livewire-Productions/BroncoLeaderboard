#!/bin/sh
# PROTOTYPE helper: renders designs to renders/design-N.png with headless Edge (1080x1920).
# Usage: sh render.sh [N ...]   (default: all 8)
cd "$(dirname "$0")"
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
HERE="$(pwd -W)"
mkdir -p renders
for i in ${@:-1 2 3 4 5 6 7 8}; do
  "$EDGE" --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$TEMP/bronco-edge-render" \
    --window-size=1080,1920 --virtual-time-budget=3000 --screenshot="$HERE/renders/design-$i.png" \
    "file:///$HERE/index.html?variant=$i&bare" >/dev/null 2>&1
  echo "renders/design-$i.png"
done
