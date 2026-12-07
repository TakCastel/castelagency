# Vidéo de présentation Studio Castel

35 s, 1920x1080, 60 i/s, avec musique. Tout le montage est écrit en temps musicaux (noires) : les coupes, les éclairs, les secousses et les rebonds tombent sur le tempo du morceau, et le premier jeu arrive pile sur le « drop ».

| Temps | Mesures | Ce qu'on voit |
| --- | --- | --- |
| 0 à 4 | 1 | Le C sur carré rouge, « Studio Castel » |
| 4 à 8 | 1 | La montée : une capture de jeu par demi-temps, de plus en plus grande |
| 8 à 40 | 8 | Les 4 jeux, 2 mesures chacun : Decalco sur téléphones puis tablette, Pavat sur tablette et téléphone, Godsing sur écran de PC (de la planète au village), Préhistopia dans le navigateur (un biome par coupe) |
| 40 à 48 | 2 | Mobile, PC, Web : les trois appareils côte à côte, les jeux défilent dedans |
| 48 à 64 | 4 | Apps et sites : le mur de captures, puis 6 projets, un toutes les 2 noires |
| 64 à 72 | 2 | La mosaïque de tout, « Un studio. Une personne. » |
| 72 à 84 | 3 | Logo, « On discute ? », studio-castel.com |

Les pastilles de plateforme (Mobile, Google Play, Navigateur, PC) reprennent `frontend/data/games.ts`. Rien d'autre n'est affirmé : pour ajouter une plateforme (Steam, App Store), l'ajouter dans `GAMES` de `index.html` une fois le jeu publié dessus.

## Changer la musique

```bash
python3 video/beats.py chemin/vers/morceau.m4a
```

Le script mesure le tempo, cherche l'endroit où le morceau « part » et écrit `video/music.js`. La vidéo s'allonge ou se raccourcit selon le tempo (84 noires). Si le drop trouvé n'est pas le bon, l'imposer : `--drop 51.2` (secondes dans le morceau), et le tempo avec `--bpm 142`. Dépendances : `pip install librosa`, ffmpeg.

Morceau actuel : « Excelsior » (Kira Valentine), 142 BPM, provisoire.

## Aperçu

Ouvrir `video/index.html` dans Chrome, cliquer pour lancer avec le son. `index.html?t=12.5` fige l'image à 12,5 s, `index.html?b=40` fige la noire 40.
Les images viennent de `frontend/public/`, les polices de Google Fonts (connexion nécessaire).

## Rendu

Prérequis : Google Chrome, ffmpeg, et `puppeteer-core` (`npm i puppeteer-core` dans un dossier quelconque, puis `NODE_PATH=<ce dossier>/node_modules`). `CHROME=<chemin>` si Chrome n'est pas à l'emplacement habituel.

```bash
node video/record.mjs                    # video/out/studio-castel.mp4, avec la musique (environ 4 min)
node video/record.mjs --mute             # sans le son
node video/record.mjs --stills 3,9,18    # images de contrôle (secondes) dans video/out/
node video/record.mjs --stills b8,b40    # idem, en noires
node video/record.mjs --fps 30
```
