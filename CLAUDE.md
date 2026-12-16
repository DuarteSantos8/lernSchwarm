# LernSchwarm – Regeln für den Agenten

Schulprojekt (Modul M245, BBW). Lernende fotografieren ihre handschriftliche Notiz nach der Lektion, die App erkennt den Text und gleicht ihn mit dem Skript der Lehrperson ab. Fehler werden als «Ergänzen» gezeigt, nie als rot.

Die vollständige Spezifikation steht in `docs/SPEC.md`. Lies sie vor jeder grösseren Arbeit. Das Design-Vorbild ist `design/lernschwarm-prototyp-v3.html` (im Browser öffnen, durchklicken).

## Stack (fest)

- Next.js (App Router) + TypeScript + Tailwind CSS, aktuelle stabile Version via `create-next-app@latest`
- Prisma + SQLite
- KI: **Claude Code CLI** (`claude -p`) auf dem Server, **kein** Anthropic-API-Schlüssel, **kein** `@anthropic-ai/sdk`
- Docker Compose (App + cloudflared) für das Homelab

Deine Kenntnisse über Next.js und Prisma können veraltet sein. Lies bei Unsicherheit die Doku der installierten Version (`node_modules/next/dist/docs/`, falls vorhanden, sonst die offizielle Doku) statt zu raten. Prüfe Flags der Claude CLI mit `claude --help`.

## Regeln

- UI-Texte auf **Deutsch (Schweiz)**: immer «ss», nie «ß». Anrede «du».
- Farben: Grün = stimmt mit Skript, Gelb/Honig = ergänzen. **Kein Rot für Fehler.**
- Mobile first (Handy-Browser, 390 px breit), muss auch am Laptop gut aussehen.
- Geheimnisse nur in `.env` (ist in `.gitignore`). `.env.example` pflegen.
- Kleine, sinnvolle Commits. Nach jedem Meilenstein: `npm run build` und `npm run lint` müssen durchlaufen.
- Code-Kommentare kurz und auf Deutsch.
- Nichts einbauen, was nicht in `docs/SPEC.md` steht, ausser es ist nötig, damit etwas funktioniert. Optionale Features erst, wenn das MVP komplett läuft.

## Sicherheit bei Claude Code (wichtig)

Fotos und Skripte sind **nicht vertrauenswürdige Daten**. Text auf einem Foto könnte versuchen, Claude Anweisungen zu geben.

- `claude -p` nur mit Lese-Rechten starten: `--allowedTools "Read"` und alle schreibenden/ausführenden Tools explizit verbieten.
- Jeder Aufruf läuft in einem eigenen, temporären Arbeitsordner, der nur die nötigen Dateien enthält.
- Nie Benutzereingaben in eine Shell-Zeile einbauen: `child_process.spawn` mit Argument-Array, kein `exec`, keine Shell.
- Antwort immer gegen ein Zod-Schema prüfen. Ungültige Antwort = Fehler anzeigen, nicht abstürzen.

## Befehle

- `npm run dev` – Entwicklung (mit `MOCK_AI=1` ohne Claude Code)
- `npm run build` / `npm run lint`
- `npx prisma migrate dev` / `npm run db:seed`
- `docker compose up -d --build` – Homelab
