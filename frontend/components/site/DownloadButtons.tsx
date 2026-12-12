"use client";

import { trackGameDownload } from "@/lib/analytics";

const variants = {
  red: "bg-castel-red text-castel-ink hover:bg-castel-red-deep hover:text-white",
  white: "bg-white text-castel-ink hover:bg-castel-paper-warm",
} as const;

/** Boutons de téléchargement d'un jeu, avec un événement GA4 « file_download » au clic (si cookies acceptés). */
export function DownloadButtons({ game, downloads }: { game: string; downloads: { label: string; href: string }[] }) {
  return (
    <div className="mt-8 flex flex-wrap gap-3" aria-label="Télécharger le jeu">
      {downloads.map((d, i) => (
        <a
          key={d.label}
          href={d.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackGameDownload({ game, os: d.label, link_url: d.href })}
          className={`inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 font-display text-base font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current ${i === 0 ? variants.red : variants.white}`}
        >
          {d.label}
        </a>
      ))}
    </div>
  );
}
