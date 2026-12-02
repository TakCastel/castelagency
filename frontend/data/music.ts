/**
 * Musiques de Kira Valentine (Suno), triées par un mix likes + écoutes (un like = 10 écoutes).
 * La liste est générée par `node scripts/fetch-suno.mjs` dans music.json :
 * pochettes sur le CDN de Suno, audio hébergé par le site (public/music).
 */
import data from "./music.json";

export type MusicTrack = {
  id: string;
  title: string;
  /** Fichier hébergé /music/<id>.m4a ; null si absent de public/music → lien vers suno.com. */
  audio: string | null;
  /** Pochette sur cdn2.suno.ai. */
  image: string;
  imageLarge: string;
  /** Durée en secondes. */
  duration: number;
  /** Genres affichés par Suno, ex. « psytrance, phonk ». */
  tags: string;
  /** Date de création (AAAA-MM-JJ). */
  date: string;
  /** Horodatage ISO complet de création (tri « Nouveautés »). */
  createdAt: string;
  /** Nombre d'écoutes sur Suno au moment de la récupération. */
  plays: number;
  /** Nombre de likes sur Suno au moment de la récupération. */
  likes: number;
};

export const MUSIC_ARTIST = "Kira Valentine";
export const MUSIC_PROFILE_URL = "https://suno.com/@kiravalentine";
export const sunoSongUrl = (id: string) => `https://suno.com/song/${id}`;
/** Page partageable d'un morceau (pochette en aperçu de partage). */
export const musicTrackPath = (id: string) => `/creations/musiques/${id}`;
export const getTrack = (id: string) => data.find((t) => t.id === id) as MusicTrack | undefined;

export const tracks: MusicTrack[] = data;
