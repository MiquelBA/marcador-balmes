#!/usr/bin/env bash
# Publica la branca "proves" al repositori marcador-balmes-proves (GitHub Pages),
# sense el fitxer CNAME (que és només del domini de producció piabalmes.com).
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-/home/claude/marcador-balmes-proves}"
[ "$(git -C "$SRC" rev-parse --abbrev-ref HEAD)" = "proves" ] || { echo "Cal estar a la branca proves"; exit 1; }
REV="$(git -C "$SRC" rev-parse --short HEAD)"
find "$DEST" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
git -C "$SRC" archive HEAD | tar -x -C "$DEST"
rm -f "$DEST/CNAME"
touch "$DEST/.nojekyll"
git -C "$DEST" add -A
git -C "$DEST" -c user.name="Miquel" -c user.email="miquel@easypromosapp.com" commit -q -m "Proves: marcador-balmes@$REV" || echo "Sense canvis"
git -C "$DEST" branch -M main
git -C "$DEST" -c push.negotiate=false push -u origin main 2>&1 | tail -1
