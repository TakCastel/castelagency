// Téléchargement des installeurs de Motherboard City.
// Les fichiers sont dans le store privé Netlify Blobs "mbc-releases" (envoyés par scripts/upload-mbc-release.sh) :
// ils n'ont pas d'adresse publique, cette route est le seul moyen de les obtenir.
// Chaque fichier servi laisse une trace vide dans le store privé "mbc-stats" (dl/<jour>/<os>/<id>) : le nombre de
// téléchargements se lit en listant ces clés depuis le Mac (rien de public). &via=update = mise à jour automatique.
//   /api/mbc/download?os=windows | mac | linux | linux-deb (+ mac-updater, l'archive lue par la mise à jour automatique)
import { getStore } from "@netlify/blobs";

export const dynamic = "force-dynamic";

const OSES = new Set(["windows", "mac", "mac-updater", "linux", "linux-deb"]);

const text = (status: number, body: string) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const os = q.get("os") || "";
  if (!OSES.has(os)) return text(400, "Unknown platform. https://studio-castel.com/mbc");
  const kind = q.get("via") === "update" || os === "mac-updater" ? "update" : "dl";
  let res, manifest: { files?: Record<string, { filename?: string; size?: number }> } | null;
  try {
    const store = getStore("mbc-releases");
    [res, manifest] = await Promise.all([
      store.get(`latest/${os}`, { type: "stream" }),
      store.get("latest/manifest.json", { type: "json" }).catch(() => null),
    ]);
  } catch {
    // Hors Netlify (npm run dev) : pas de store.
    return text(503, "Downloads are only available on studio-castel.com.");
  }
  if (!res) return text(404, "This build is not available yet. https://studio-castel.com/mbc");
  // Une clé par téléchargement (pas de compteur partagé : aucun conflit entre téléchargements simultanés).
  const day = new Date().toISOString().slice(0, 10);
  await getStore("mbc-stats")
    .set(`${kind}/${day}/${os}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, "")
    .catch(() => {});
  const meta = manifest?.files?.[os] ?? {};
  const filename = String(meta.filename || `MotherboardCity-${os}`).replace(/[^A-Za-z0-9._-]/g, "_");
  const headers: Record<string, string> = {
    "content-type": "application/octet-stream",
    "content-disposition": `attachment; filename="${filename}"`,
    "cache-control": "private, no-store",
    "x-robots-tag": "noindex",
  };
  if (Number(meta.size) > 0) headers["content-length"] = String(meta.size);
  return new Response(res as ReadableStream, { status: 200, headers });
}
