#!/usr/bin/env bash
# Téléchargements de Motherboard City, lus dans le store privé Netlify Blobs "mbc-stats" (écrit par app/api/mbc/download).
# Usage : bash scripts/mbc-stats.sh [préfixe de date, ex. 2026-12]
set -euo pipefail
export NETLIFY_SITE_ID="${NETLIFY_SITE_ID:-e090b6ae-1aa8-4736-aeea-8442be84e033}"
P="${1:-}"
npx -y netlify-cli@latest blobs:list mbc-stats --json 2>/dev/null | node -e '
const p = process.argv[1];
const keys = JSON.parse(require("fs").readFileSync(0, "utf8")).blobs.map((b) => b.key).filter((k) => k.split("/")[1].startsWith(p));
const t = {};
for (const k of keys) { const [kind, day, os] = k.split("/"); const key = kind + " " + os; (t[key] ??= {})[day] = (t[key][day] ?? 0) + 1; }
const days = [...new Set(keys.map((k) => k.split("/")[1]))].sort();
for (const d of days) console.log(d, Object.entries(t).filter(([, v]) => v[d]).map(([k, v]) => `${k}: ${v[d]}`).join("  "));
const tot = (kind) => keys.filter((k) => k.startsWith(kind + "/")).length;
console.log(`TOTAL téléchargements : ${tot("dl")}   mises à jour auto : ${tot("update")}`);
' "$P"
