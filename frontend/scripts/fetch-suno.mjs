#!/usr/bin/env node
/**
 * Récupère tous les morceaux publics du profil Suno de Kira Valentine
 * et les écrit dans data/music.json (lu par data/music.ts).
 *
 * Suno n'a pas d'API publique : on lit l'endpoint du profil public utilisé par suno.com.
 * Les pochettes restent sur le CDN de Suno ; l'audio est hébergé ici (public/music).
 *
 * Usage : node scripts/fetch-suno.mjs   (à relancer pour mettre la liste à jour)
 */
import { writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HANDLE = "kiravalentine";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "music.json");

async function fetchPage(page) {
  const url = `https://studio-api.prod.suno.com/api/profiles/${HANDLE}?playlists_sort_by=upvote_count&clips_sort_by=created_at&page=${page}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`Suno ${res.status} sur la page ${page}`);
  return res.json();
}

const clips = [];
for (let page = 1; page <= 50; page++) {
  const data = await fetchPage(page);
  if (!data.clips?.length) break;
  clips.push(...data.clips);
}

/**
 * Source audio : fichiers hébergés par le site, public/music/<id>.m4a (servis en /music/<id>.m4a).
 * Depuis fin novembre 2026 Suno ne sert plus l'audio publiquement : le mp4/mp3 de cdn1 exige une
 * signature (403) et le m4a de `media_urls` est chiffré. Pour ajouter un morceau : télécharger le mp3
 * depuis Suno puis `ffmpeg -i <id>.mp3 -vn -map_metadata -1 -c:a aac -b:a 96k -movflags +faststart
 * public/music/<id>.m4a`. Sans fichier, audio = null et la carte renvoie vers suno.com.
 */
const MUSIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "music");
const published = clips.filter((c) => c.status === "complete" && c.is_public && !c.is_trashed && !c.is_hidden);
const ok = published.map((c) => existsSync(path.join(MUSIC_DIR, `${c.id}.m4a`)));

const score = (t) => t.plays + 10 * t.likes;

const tracks = published
  .map((c, i) => ({
    id: c.id,
    title: c.title?.trim() || "Sans titre",
    audio: ok[i] ? `/music/${c.id}.m4a` : null,
    image: c.image_url,
    imageLarge: c.image_large_url ?? c.image_url,
    duration: Math.round(c.metadata?.duration ?? 0),
    tags: c.display_tags ?? "",
    date: c.created_at?.slice(0, 10) ?? "",
    createdAt: c.created_at ?? "",
    plays: c.play_count ?? 0,
    likes: c.upvote_count ?? 0,
  }))
  // Mix likes + écoutes : un like vaut 10 écoutes (≈ le ratio médian du profil),
  // les deux pèsent donc autant. À égalité, le plus récent d'abord.
  .sort((a, b) => score(b) - score(a) || b.date.localeCompare(a.date));

await writeFile(OUT, JSON.stringify(tracks, null, 2) + "\n");
const missing = tracks.filter((t) => !t.audio).map((t) => t.title);
console.log(`${tracks.length} morceaux écrits dans ${path.relative(process.cwd(), OUT)}`);
if (missing.length) console.log(`Sans fichier dans public/music (lien vers Suno) : ${missing.join(", ")}`);
