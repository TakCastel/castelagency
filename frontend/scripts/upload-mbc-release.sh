#!/usr/bin/env bash
# Envoie les installeurs de Motherboard City dans le store privé Netlify Blobs "mbc-releases" du site studio-castel.com.
# Usage : bash scripts/upload-mbc-release.sh <version> [dossier]
#   dossier par défaut : ~/Projects/motherboard-city/dist-release/<version>
# Identification : la session du CLI Netlify (npx netlify-cli login, une fois), ou NETLIFY_AUTH_TOKEN.
# La route /api/mbc/download sert toujours latest/<os> : dès l'envoi, c'est la nouvelle version qui part.
set -euo pipefail
VERSION="${1:?usage: upload-mbc-release.sh <version> [dossier]}"
DIR="${2:-$HOME/Projects/motherboard-city/dist-release/$VERSION}"
export NETLIFY_SITE_ID="${NETLIFY_SITE_ID:-e090b6ae-1aa8-4736-aeea-8442be84e033}"   # site Netlify "studiocastel"
STORE="mbc-releases"
nl() { npx -y netlify-cli@latest "$@"; }
pick() { ls -1 "$DIR"/*_"${VERSION}"_*"$1" 2>/dev/null | head -1; }

MANIFEST="{\"version\":\"$VERSION\",\"pub_date\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",\"files\":{"
SEP=""
# mac-updater : archive .app.tar.gz lue par la mise à jour automatique du jeu (pas proposée sur la page).
# Chaque fichier qui a un .sig (signature du updater Tauri) voit sa signature recopiée dans le manifeste.
for row in "windows|-setup.exe|Windows-Setup.exe" "mac|.dmg|macOS.dmg" "mac-updater|.app.tar.gz|macOS.app.tar.gz" "linux|.AppImage|Linux.AppImage" "linux-deb|.deb|Linux.deb"; do
  IFS='|' read -r os ext suffix <<<"$row"
  f="$(pick "$ext")"
  [ -n "$f" ] && [ -f "$f" ] || { echo "Installeur $VERSION introuvable pour $os dans $DIR" >&2; exit 1; }
  size="$(stat -f %z "$f" 2>/dev/null || stat -c %s "$f")"
  echo "envoi $os : $(basename "$f") ($((size / 1000000)) Mo)"
  nl blobs:set "$STORE" "$VERSION/$os" --input "$f" --force >/dev/null
  nl blobs:set "$STORE" "latest/$os" --input "$f" --force >/dev/null
  sig=""
  [ -f "$f.sig" ] && sig=",\"signature\":\"$(tr -d '\n' < "$f.sig")\""
  MANIFEST+="$SEP\"$os\":{\"filename\":\"MotherboardCity-$VERSION-$suffix\",\"size\":$size$sig}"
  SEP=","
done
MANIFEST+="}}"
nl blobs:set "$STORE" "latest/manifest.json" "$MANIFEST" --force >/dev/null
echo "latest = $VERSION"
