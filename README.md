# Spieleblock – Modulare Punkte-PWA (Flip 7 & mehr)

Offline-fähige Progressive Web App (React + Vite + TypeScript) für **Flip 7**, **Flip 7 echt fies**, **Der/Die Große Dalmuti**, **Skat** und **Doppelkopf**.

---

## Features

- **Flip 7 (Basisspiel):** Kartentipper (`0–12`, `×2`, `+2/+4/+6/+8/+10`), automatische Flip-7-Erkennung (`+15`, wird nicht verdoppelt), Verzockt (`0`).
- **Doppelkopf:** Turnier-Nullsummenwertung (`+Spielwert` / `−Spielwert`, Solo `±3×`), beliebige Tischgröße (4–16 Spieler:innen) mit Aussetzen & Pause-Funktion, **Direkteingabe** (Standard), erweiterbarer **Doppelkopf-Rechner** (Gewinnstufen, Ansagen, Fuchs, Doppelkopf, Karlchen – vorbereitet für weitere Sonderpunkte wie *Dulle gefangen*) sowie **Einzeleingabe** und jederzeit nachträglich änderbare Spiellänge.
- **Skat:** Klassische Abrechnung (`+Spielwert` / `−2× verloren`) inkl. **Ramsch** (Verlierer:in mit Augen, Jungfrau `×2`, Durchmarsch `+120`), beliebige Tischgröße (3–16 Spieler:innen mit Aussetzen), automatische Geber:innen-/Vorhand-/Mittelhand-/Hinterhand-Rotation, Pause-Funktion für abwesende Personen sowie **Direkteingabe** (Standard) und integrierter **Skat-Rechner**.
- **Der/Die Große Dalmuti:** Ausgeh-Reihenfolge per Antippen (letzte Person automatisch *Große:r Diener:in*), offizielle Punktewertung (1 Pkt. je Person hinter dir) oder reines Rang-Tracking, wählbares Spielende (offen, feste Runden, Zielpunkte), nachträglicher Einstieg neuer Spieler:innen mit frei wählbaren Startpunkten sowie Rollen-Statistik pro Spieler:in.
- **Flip 7 echt fies:**
  - **Normal-Modus:** `0–13` inkl. doppelter `13` (*Lucky 13*), `÷2` (abgerundet), `-2/-4/-6/-8/-10`, Null-Regel (ohne Flip 7 = `0`, mit Flip 7 zählen übrige Zahlen mit), Untergrenze `0`, Flip 7 = `+15`.
  - **Schwerer Modus:** Minuspunkte zählen immer – auch bei Verzockt (z. B. `-4` und `-8` = `-12`) und bei `0`-Karte ohne Flip 7 (z. B. `0` + `-4` = `-4`). Gesamtscore darf ins Minus rutschen. Bei Flip 7 Wahl zwischen **`+15` für sich selbst** oder **`−15` für eine andere Person**.
- **Schnelle Eingabe am Tisch:** Geführter Durchlauf (springt automatisch zur nächsten Person), **Kartentipper als Standard** mit Umschalter auf **Direkteingabe**, Runden-Check vor dem Speichern, nachträgliches Bearbeiten & Rückgängig.
- **Zielpunktzahl & Gleichstand:** Standard `200` (pro Partie anpassbar), automatische Verlängerungsrunde bei Gleichstand an der Spitze.
- **Offline & Datensicherung:** Lokale Speicherung in IndexedDB + **JSON-Export & -Import** (Zusammenführen oder Ersetzen).
- **Statistiken & Diagramm:** Siege, Siegquote, Ø/Runde, höchste/tiefste Runde, Verzock-Quote, Flip-7-Anzahl, ausgeteilte/kassierte `−15` sowie interaktives Punkteverlaufs-Liniendiagramm.
- **Dark & Light Mode:** Umschaltbar direkt in der Kopfzeile oder unter Optionen.

---

## Einrichtung auf GitHub Pages & Pixel 10a (in 5 Minuten)

### 1. Repository auf GitHub anlegen
1. Erstelle auf [github.com](https://github.com) ein neues Repository (z. B. `spieleblock`).
2. Entpacke diese ZIP-Datei auf deinem Rechner.
3. Lade den Inhalt des Ordners `spieleblock-pwa` in das Repository (Branch `main`) hoch – per Git oder direkt im Browser über *Add file → Upload files*.

### 2. GitHub Pages aktivieren
1. Öffne im GitHub-Repository **Settings → Pages**.
2. Wähle unter **Build and deployment → Source** die Option **GitHub Actions**.
3. Der Workflow `.github/workflows/deploy.yml` startet automatisch bei jedem Push auf `main`, erkennt deinen Repository-Namen automatisch (`VITE_BASE_PATH`) und veröffentlicht die fertige PWA unter:
   `https://<dein-github-name>.github.io/<dein-repo-name>/`

### 3. Auf dem Pixel 10a installieren
1. Öffne die GitHub-Pages-URL auf deinem Pixel 10a:
   - **In Firefox:** Tippe auf das Drei-Punkte-Menü → **Installieren** (oder **Zum Startbildschirm hinzufügen**).
   - **In Chrome:** Tippe auf das Drei-Punkte-Menü → **App installieren** / **Zum Startbildschirm hinzufügen**.
2. Ab jetzt startet **Spieleblock** im Vollbild mit eigenem App-Icon und funktioniert **100 % offline**.
3. Sobald du später neue Spiele ins Repo pushst, baut GitHub die App neu und dein Handy aktualisiert sich automatisch beim nächsten Öffnen mit Internet.

---

## Lokal testen (optional)

```bash
npm install
npm run dev
```

Für einen Produktions-Build:

```bash
npm run build
npm run preview
```

---

## Später neue Spiele ergänzen (Dalmuti, Skat, Doppelkopf)

Die App trennt Kern-System (`src/core/`) und Spiel-Module (`src/games/`):

1. Lege unter `src/games/<spielname>/` einen neuen Ordner an.
2. Implementiere das Interface `GameModule<TConfig, TRoundData>` aus `src/core/types.ts` (Setup-Formular, MatchView, Statistik-Spalten & Auswertung).
3. Registriere das Modul in `src/core/registry.ts` im Array `GAME_MODULES`.

Startseite, Partien-Historie, Spieler:innen-Pool, Liniendiagramm, Theme und JSON-Backup funktionieren für das neue Spiel sofort mit.
