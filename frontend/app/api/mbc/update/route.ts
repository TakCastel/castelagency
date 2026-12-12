// Point de contrôle du updater Tauri de Motherboard City (plugins.updater.endpoints dans src-tauri/tauri.conf.json).
//   GET /api/mbc/update?target=windows|darwin|linux&arch=x86_64|aarch64&current_version=0.1.0
//   204 : déjà à jour (ou aucune version signée pour cette plateforme)
//   200 : { version, pub_date, url, signature } : le jeu télécharge, vérifie la signature et s'installe.
// Source : latest/manifest.json du store "mbc-releases" (scripts/upload-mbc-release.sh).
import { getStore } from "@netlify/blobs";

export const dynamic = "force-dynamic";

type FileMeta = { filename?: string; size?: number; signature?: string };
type Manifest = { version?: string; pub_date?: string; files?: Record<string, FileMeta> };

const SITE = "https://studio-castel.com";
const headers = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" };
const none = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });

const parts = (v: string) => v.split(/[.-]/).slice(0, 3).map((x) => parseInt(x, 10) || 0);
function newer(a: string, b: string): boolean {
  const pa = parts(a), pb = parts(b);
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0);
  return false;
}

/** fichier du manifeste servi à chaque plateforme du updater (les Mac sont universels) */
function osFor(target: string): string | null {
  if (target.startsWith("windows")) return "windows";
  if (target.startsWith("darwin")) return "mac-updater";
  if (target.startsWith("linux")) return "linux";
  return null;
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const target = q.get("target") || "";
  const current = q.get("current_version") || "";
  const os = osFor(target);
  if (!os || !current) return none();
  let manifest: Manifest | null = null;
  try {
    manifest = (await getStore("mbc-releases").get("latest/manifest.json", { type: "json" })) as Manifest | null;
  } catch {
    return none();
  }
  const version = manifest?.version;
  const file = manifest?.files?.[os];
  if (!version || !file?.signature || !newer(version, current)) return none();
  return new Response(
    JSON.stringify({
      version,
      pub_date: manifest?.pub_date,
      url: `${SITE}/api/mbc/download?os=${os}&via=update`,
      signature: file.signature,
      notes: `Motherboard City ${version}`,
    }),
    { status: 200, headers },
  );
}
