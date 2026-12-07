#!/usr/bin/env python3
"""Analyse un morceau et écrit video/music.js : tempo, premier temps, et l'endroit où ça « part ».

    python3 video/beats.py chemin/vers/morceau.m4a
    python3 video/beats.py morceau.m4a --drop 52.3     # impose l'instant où ça part (secondes)
    python3 video/beats.py morceau.m4a --bpm 144       # impose le tempo

La vidéo est écrite en temps musicaux : elle commence LEAD temps avant le « drop »
(voir index.html), donc le premier jeu tombe pile dessus. Dépendances : ffmpeg, librosa.
"""
import argparse, json, os, subprocess, sys, tempfile, warnings

warnings.filterwarnings("ignore")
import numpy as np
import librosa

ap = argparse.ArgumentParser()
ap.add_argument("track")
ap.add_argument("--drop", type=float)
ap.add_argument("--bpm", type=float)
args = ap.parse_args()

here = os.path.dirname(os.path.abspath(__file__))
wav = tempfile.NamedTemporaryFile(suffix=".wav", delete=False).name
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", args.track, "-ac", "1", "-ar", "22050", wav], check=True)
y, sr = librosa.load(wav, sr=None)
os.unlink(wav)
hop = 256
env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
tempo, frames = librosa.beat.beat_track(onset_envelope=env, sr=sr, hop_length=hop, start_bpm=args.bpm or 120, tightness=200 if args.bpm else 100)
bt = librosa.frames_to_time(frames, sr=sr, hop_length=hop)

# tempo affiné : droite des moindres carrés sur la partie la plus régulière
k = np.arange(len(bt))
a, b = np.polyfit(k, bt, 1)
for _ in range(3):  # écarte les temps qui dérivent (intro libre, break)
    res = np.abs(bt - (a * k + b))
    keep = res < max(0.04, np.percentile(res, 70))
    a, b = np.polyfit(k[keep], bt[keep], 1)
bpm = args.bpm or 60.0 / a
period = 60.0 / bpm

# le drop : le temps où l'énergie des 4 mesures suivantes dépasse le plus celle des 2 précédentes
rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0]
t_rms = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)
cum = np.concatenate([[0], np.cumsum(rms ** 2)])
def energy(t0, t1):
    i0, i1 = np.searchsorted(t_rms, [max(0, t0), min(t_rms[-1], t1)])
    return (cum[i1] - cum[i0]) / max(1, i1 - i0)

if args.drop is None:
    best, drop = -1, None
    peak = max(energy(t, t + 16 * period) for t in bt)
    for t in bt:
        if t < 8 * period + 1 or t > len(y) / sr - 80 * period:
            continue
        after, before = energy(t, t + 16 * period), energy(t - 8 * period, t)
        score = (after / (before + 1e-9)) * (after / peak) ** 2
        if score > best:
            best, drop = score, t
else:
    drop = args.drop
# recale le drop sur la grille des kicks : la phase qui aligne le mieux 16 mesures de basses
S = np.abs(librosa.stft(y, n_fft=1024, hop_length=hop))
low = S[librosa.fft_frequencies(sr=sr, n_fft=1024) < 150].sum(0)
flux = np.maximum(0, np.diff(low, prepend=0))
ft = librosa.frames_to_time(np.arange(len(flux)), sr=sr, hop_length=hop)
if args.drop is None:
    cands = np.arange(drop - period / 2, drop + period / 2, 0.004)
    drop = float(cands[np.argmax([np.interp(d + np.arange(64) * period, ft, flux).sum() for d in cands])])

out = {"file": os.path.relpath(os.path.abspath(args.track), here), "bpm": round(float(bpm), 3), "drop": round(float(drop), 3)}
# music.js plutôt que du JSON : index.html doit pouvoir le lire en file://, sans serveur
open(os.path.join(here, "music.js"), "w").write("// Généré par beats.py. bpm : tempo ; drop : seconde du morceau où tombe le premier jeu.\nwindow.MUSIC = " + json.dumps(out, indent=2) + ";\n")
print(json.dumps(out, indent=2))
print(f"durée du morceau : {len(y)/sr:.0f} s ; tempo brut librosa : {float(np.atleast_1d(tempo)[0]):.1f}", file=sys.stderr)
