# MusicallyPerfection — Music Studio

A browser-based music studio with a **14-instrument Beat Maker**, **Lyrics Generator**, **Teach Me** interactive learning lab, and **Help Me** troubleshooting & challenge center.

Built with vanilla HTML, CSS, JavaScript, and the **Web Audio API** — no build step, no backend, and works completely offline.

## Features

- **Beat Maker**: 14 synthesized instruments (drums, percussion, 808/synth bass, electric piano, grand keys, pluck guitar, warm pad, synth lead, marimba/bell), 16/32-step sequencer (`Bar 1` & `Bar 2`), Mute/Solo/Volume/Pitch controls, BPM + Tap Tempo, Swing, Key/Scale, Reverb/Delay sends, 8 genre presets, Randomize, Live Piano (`A–L`, `W,E,T,Y,U`, Auto-Chord mode), Live Drum Pads (`1–8`), `localStorage` save/load, and offline **WAV export**.
- **Lyrics Generator**: Generate structured songs by topic, genre, mood, structure, and rhyme scheme (`ABAB`, `AABB`, `ABCB`). Edit lines inline with syllable counts, swap individual lines while preserving rhyme families, use the built-in Rhyme Finder, copy/download `.txt`, save songs, and play your beat alongside your lyrics.
- **Teach Me**: Interactive Scale & Chord Explorer piano, 5 iconic drum groove breakdowns (with **Send to Beat Maker**), songwriting blueprint cards, instrument frequency/role guide with live audio previews, ear-training quiz, and progress tracking.
- **Help Me**: Real-time search, **Test Audio Engine** check, quick-start checklist, **Beat & Song Challenge Generator** (one-click apply to Beat Maker & Lyrics), **Song Doctor** troubleshooting guide, keyboard shortcuts table, and FAQs.
- **Sign In / Sign Up**: Create a local music account with your name, email, and password (salted SHA-256 hashing via Web Crypto API), sign in/out, update your artist name & role, and track your saved beats, songs, and Teach Me progress.
- **Practice Chords Side Tab**: Slide-out drawer on the right edge to practice chords & grooves on **Guitar** (interactive 6-string fretboard + strum/arpeggiate), **Bass** (4-string neck + walking bass), **Piano** (mini keyboard + inversions), and **Drums** (6-piece kit + backing drum beat), complete with a **Chord Progression Trainer**.

## Run Locally

Open `index.html` directly in your browser, or run a simple local server:

```bash
python3 -m http.server 8765
```

Then visit `http://localhost:8765`.
