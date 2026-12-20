# GEMINI.md – Garten-Hops! (Gardengame)

## Projektübersicht
**Garten-Hops!** ist ein eigenständiges 2D-Pixel-Art-Jump-&-Run im Retro-Stil, das ergänzend zum Gartenplaner entwickelt wurde. Ziel ist es, reifes Gemüse auf einer mehrstufigen Garten-Arena zu ernten, bevor niedlich animierte Gartentiere es wegmampfen – und die Tiere sanft mit der Gießkanne oder per Kopf-Boop zu verscheuchen.

## Tech-Stack
- **Frontend:** React 19 (TypeScript) + Vite 6 + Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** `lucide-react`
- **Rendering:** HTML5 2D Canvas mit fester Retro-Pixel-Auflösung (`480 × 270`, 16:9, `imageSmoothingEnabled = false`, `image-rendering: pixelated`)
- **Audio:** Prozeduraler 8-Bit/16-Bit-Synthesizer per Web Audio API (keine externen Audio-Assets)
- **Persistenz:** `localStorage` (`garten_hops_save_v1`) + `postMessage`-Bridge für Gartenplaner-Einbettung

## Befehle
```bash
npm install       # Abhängigkeiten installieren
npm run dev       # Lokaler Dev-Server (Standard: http://localhost:5173)
npm run build     # TypeScript-Check (`tsc -b`) + Produktions-Build (`vite build`)
npm run preview   # Produktions-Build lokal testen
```

## Projektstruktur
- `index.html` – Einstiegspunkt inkl. Retro-Fonts (`Press Start 2P`, `Silkscreen`)
- `src/index.css` – Tailwind-Setup & Retro-Pixel-UI-Klassen (`.pixel-panel`, `.pixel-btn`, `.pixelated`)
- `src/App.tsx` – Spiel-Shell, Retro-HUD (Welle, Ernte-Balken, Herzen, Gießkanne, Power-up-Timer, Boss-Leiste), Titelbildschirm, Pause, Erntebericht, Tastatur- & Touch-Steuerung
- `src/components/SpritePreview.tsx` – Rendert Pixel-Sprites aus dem Atlas scharf in UI-Karten
- `src/game/types.ts` – Zentrale TypeScript-Typen (Player, Veggie, Animal, PowerUp, Scarecrow, HUD-Snapshot)
- `src/game/sprites.ts` – Pixel-Art-Sprite-Atlas mit Offscreen-Canvas-Cache & Flip-X-Support (Gärtner, 6 Gemüsesorten, 8 Tiere, Power-ups, Vogelscheuche, Emotes)
- `src/game/level.ts` – 4-stufige Arena-Plattformen (`ground`, `raised_bed`, `trellis`, `pergola`, `balcony`), Gemüse-/Tier-/Power-up-Konfigurationen und Wellen-Logik (`getWaveConfig`)
- `src/game/engine.ts` – Haupt-Game-Loop, Jump-&-Run-Physik (Coyote Time, Jump Buffer, variabler Sprung, Drop-Through), Gießkanne, Tier-KI, Boss-Logik, Power-ups & Partikeleffekte
- `src/game/renderer.ts` – Zeichnet Himmel, Wolken, Gewächshaus, Zaun, Beete, Schmetterlinge, Schleimspuren, Vogelscheuchen-Aura, Sprites, Partikel & Floating-Text
- `src/game/audio.ts` – Prozedurale Retro-SFX & abschaltbare Chiptune-Hintergrundmelodie
- `src/game/storage.ts` – Highscore-/Statistik-Speicherung in `localStorage` & `window.parent.postMessage`

## Spielmechaniken
### Steuerung
- **`A` / `D`** oder **`←` / `→`**: Laufen
- **`W` / `↑` / `Leertaste`**: Springen & Kopf-Boop auf Tiere
- **`S` / `↓`**: Durch Einweg-Plattformen nach unten fallen
- **`E` / `F` / `J` / `X` / `Shift`**: Gießkanne spritzen (verscheucht Tiere & lässt junge Sprossen schneller wachsen)
- **`P` / `Esc`**: Pause (`Enter` startet auf Titel-/Game-Over-Screen)

### Gemüse (6 Sorten)
- **Radieschen** (80 Pkt), **Karotte** (100 Pkt), **Salatkopf** (120 Pkt), **Tomate** (150 Pkt), **Kürbis** (200 Pkt, zäh beim Knabbern)
- **Gold-Möhre** (350 Pkt): Füllt Gießkanne komplett auf + kurzer Speed-Boost

### Tiere (8 Arten)
1. **Hase (`Hoppel`)** – Hoppelt flink über Hochbeete, liebt Karotten (ab Tag 1)
2. **Schnecke (`Schleimi`)** – Hinterlässt verlangsamende Schleimspuren, kugelt beim Erschrecken davon (ab Tag 1)
3. **Igel (`Pieksi`)** – Stacheliger Rücken (Kopf-Boop prallt harmlos ab → mit Gießkanne verscheuchen!, ab Tag 1)
4. **Krähe (`Krächz`)** – Fliegt von oben direkt auf obere Beete & Balkone (ab Tag 2)
5. **Reh (`Flitzi`)** – Springt elegant bis auf die obersten Sonnenbalkone (ab Tag 2)
6. **Esel (`Brummi`)** – Stur, braucht 2 Spritzer oder 1 Kopf-Boop (ab Tag 3)
7. **Maulwurf (`Buddel`)** – Kündigt sich per wackelndem Erdhügel direkt neben Beeten an (ab Tag 4)
8. **Wildschwein-Boss (`Boss Willi`)** – Erscheint an Tag 3, 5, 7 … mit eigener Boss-Leiste, Staub-Sprint-Attacken, braucht mehrere Treffer und droppt beim Verscheuchen garantiert ein Power-up (+400 Bonus)

### Power-ups (3 Arten)
- **Vogelscheuche (`scarecrow`)** – Steht 9,5 Sek. auf der Plattform, verscheucht Tiere im Umkreis & hält Krähen fern
- **Gummistiefel-Turbo (`turbo_boots`)** – 8,5 Sek. High-Speed, Super-Sprung & immun gegen Schneckenschleim
- **Mega-Brause (`mega_can`)** – 8,5 Sek. breiter 3-fach Wasserfächer ohne Wasserverbrauch + Turbo-Wachstum für Sprossen

## Gartenplaner-Integration
- **Iframe-Modus:** Über `?embed=1` werden äußerer Rahmen und Footer ausgeblendet (z. B. `https://gardengame-phi.vercel.app/?embed=1`).
- **Score-Event:** Bei Spielende (sowie bei `pagehide`, Neustart und Titelrückkehr) sendet das Spiel `window.parent.postMessage({ type: 'GARDENGAME_SCORE', score, highScore, wave, harvested, scared }, targetOrigin)` an den Origin des einbettenden Elternfensters (`document.referrer`).

## Deployment & Repository
- **Live-URL (Vercel):** https://gardengame-phi.vercel.app
- **GitHub-Repo:** https://github.com/LordKrumb36/gardengame (Branch `main`)
- **Vercel-Projekt:** `gardengame` (Team `brendanerler-1118s-projects`, Framework `Vite`, Auto-Deploy bei Push auf `main`)
- **Update-Workflow:** Änderungen lokal testen & per `npm run build` prüfen, dann committen und auf `origin/main` pushen – Vercel baut und veröffentlicht das Update automatisch.

## Konventionen für Weiterentwicklungen
- Alle neuen Sprites als kompakte Pixel-Matrizen in `src/game/sprites.ts` anlegen (Palette wiederverwenden oder erweitern, keine unscharfen Vektor-Skalierungen im Gameplay-Canvas).
- Nach Code-Änderungen immer `npm run build` (`tsc -b && vite build`) ausführen, um strikte TypeScript-Kompatibilität sicherzustellen.
- Hinweis zum Benutzer-Setup: Persönliche Cloud-Apps nutzen React (TS) + Vite + Tailwind CSS + Supabase + Vercel; eine spätere Supabase-Highscore-Anbindung kann sauber in `src/game/storage.ts` ergänzt werden.
