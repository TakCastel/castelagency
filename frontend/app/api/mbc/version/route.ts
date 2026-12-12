// Dernière version publiée de Motherboard City, lue par le jeu au lancement pour afficher l'alerte de mise à jour.
//   GET /api/mbc/version -> { "version": "0.1.0" }
// Source : latest/manifest.json du store "mbc-releases", écrit par scripts/upload-mbc-release.sh.
import { getStore } from "@netlify/blobs";

export const dynamic = "force-dynamic";

const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "public, max-age=300",
  "access-control-allow-origin": "*",
  "x-robots-tag": "noindex",
};

export async function GET() {
  try {
    const manifest = (await getStore("mbc-releases").get("latest/manifest.json", { type: "json" })) as { version?: string } | null;
    if (!manifest?.version) return new Response(JSON.stringify({ error: "no release" }), { status: 404, headers });
    return new Response(JSON.stringify({ version: manifest.version }), { status: 200, headers });
  } catch {
    return new Response(JSON.stringify({ error: "unavailable" }), { status: 503, headers });
  }
}
