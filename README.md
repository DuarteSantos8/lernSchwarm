# LernSchwarm

Projekt im Modul **M245 Innovative ICT-Lösungen umsetzen** (BBW), von Linus Sommermeyer und Duarte Santos.

Lernende schreiben nach der Lektion von Hand auf, was sie sich gemerkt haben, und fotografieren die Notiz. LernSchwarm liest die Handschrift, gleicht die Sätze mit dem Skript der Lehrperson ab und zeigt, was passt (grün) und was man ergänzen sollte (gelb). Die Person korrigiert die Notiz dann selbst, in eigenen Worten. Fehler sind nie rot, und nur die Person selbst sieht sie.

## Ablauf

1. Modul wählen, **Neue Notiz**
2. **Foto** der Notiz aufnehmen oder hochladen
3. **Erkannt:** Die Sätze erscheinen und lassen sich bearbeiten, löschen und ergänzen
4. **Abgleich:** pro Satz «passt» (grün) oder «ergänzen» (gelb), dazu, was in der Notiz fehlt
5. **Ergänzungen** mit kurzer Erklärung, «Nur für dich»
6. **Stelle im Skript:** Seite mit markiertem Zitat
7. **Korrigieren** in eigenen Worten (die App schreibt die Lösung nicht hinein)
8. **Speichern**, die Notiz erscheint unter «Meine Notizen»

Die Lehrperson legt Module an und lädt pro Modul das Skript als PDF hoch. Der Text wird pro Seite gespeichert.

## Konten und Klassen

- **Anmelden** mit E-Mail und Passwort, mit Google oder mit Apple. Google und Apple erscheinen nur, wenn ihre Zugangsdaten in der `.env` stehen (siehe `docs/HOSTING.md`).
- **Einrichtung** nach dem ersten Login (`/willkommen`): Vorname, dann «Lernende» oder «Lehrperson».
  - Lernende wählen ihre Klasse und geben den **Beitrittscode** der Lehrperson ein, oder «Später». Die Klasse lässt sich jederzeit im Profil wählen oder verlassen.
  - Lehrpersonen brauchen einen **Einladungscode** (einmal gültig, 14 Tage) von einer Admin-Person. Mit dem Kürzel aus dem Stundenplan (z. B. `BEMA`) sehen sie gleich ihre Klassen.
- **Klassen** kommen aus dem BBW-Stundenplan (PDF, eine Seite pro Klasse). Admins laden ihn unter «Lehrperson → Admin» hoch oder mit `npm run import:klassen -- stundenplan.pdf`. Jede Klasse bekommt einen Beitrittscode, die Module der Klasse werden aus dem Stundenplan zugeordnet. Ein zweiter Import ändert bestehende Codes nicht.
- Lernende mit Klasse sehen die Module ihrer Klasse (mit Tag, Lehrperson und Zimmer). Ohne Klasse sehen sie alle Module, für die es ein Skript gibt.
- **Profil** (`/konto`): Name, Klasse, Anmeldearten (Google/Apple verbinden oder trennen, Passwort setzen), Konto löschen (inkl. aller Notizen und Fotos).
- Die Seed-Lehrperson `lehrperson@lernschwarm.local` ist Admin.

## Technik

| Teil | Technologie |
|------|-------------|
| Frontend + Backend | Next.js 16 (App Router, Server Actions), TypeScript, Tailwind CSS 4 |
| Datenbank | SQLite mit Prisma 7 |
| KI | Claude Code CLI (`claude -p`) auf dem Server, nur mit Lese-Rechten |
| PDF | `unpdf` (Text pro Seite) |
| Fotos | `sharp` (drehen nach EXIF, max. 2000 px, JPEG) |
| Hosting | Docker Compose, Cloudflare Tunnel oder VPN |

```
Handy-Browser ──HTTPS──> Cloudflare Tunnel / VPN ──> Docker Compose
                                                     ├─ app (Next.js)
                                                     │   ├─ Seiten + Server Actions
                                                     │   ├─ SQLite: data/lernschwarm.db
                                                     │   ├─ Fotos/PDFs: data/fotos, data/skripte
                                                     │   └─ claude -p (pro Aufruf ein leerer Temp-Ordner,
                                                     │       nur «Read» erlaubt, Antwort als JSON → Zod)
                                                     └─ cloudflared (optional)
```

### Wie die KI eingebunden ist

`src/lib/claude.ts` startet die Claude Code CLI mit `spawn` (ohne Shell) in einem temporären Ordner, in dem nur die nötigen Dateien liegen (`notiz.jpg` bzw. `notiz.json` + `skript.md`). Claude darf nur lesen: alle anderen Werkzeuge sind verboten, `--restricted` hält es im Ordner, `--safe-mode` lädt keine Erweiterungen. Die Antwort kommt über ein JSON-Schema und wird mit Zod geprüft. Es läuft immer nur ein Aufruf gleichzeitig, nach 120 s wird abgebrochen. Die Prompts stehen in `src/lib/ki.ts`.

Fotos und Skripte gelten als nicht vertrauenswürdig: Text auf einem Foto kann Claude nichts ausführen lassen.

## Lokal starten

Voraussetzung: Node.js 22 oder neuer.

```bash
npm install
cp .env.example .env          # Werte eintragen, für lokal: DATABASE_URL=file:./data/lernschwarm.db, DATA_DIR=./data, MOCK_AI=1
npx prisma migrate dev
npm run db:seed
npm run dev
```

Dann `http://localhost:3000` öffnen und anmelden:

- Lernende: `lernende@lernschwarm.local`
- Lehrperson: `lehrperson@lernschwarm.local`
- Passwort: der Wert von `SEED_PASSWORD`

Mit `MOCK_AI=1` gibt die App feste Beispiel-Antworten zurück (passend zum Beispiel-Skript). So kann man ohne Claude Code entwickeln.

### PoC: Foto → Text → Abgleich

```bash
npm run poc -- docs/test/beispiel-notiz.jpg
```

Liest das Foto und gleicht es mit dem Beispiel-Skript ab, ohne Datenbank. Mit `MOCK_AI=0` und angemeldetem Claude Code wird der echte Aufruf getestet.

## Mit Docker starten

```bash
cp .env.example .env     # Werte eintragen
docker compose up -d --build                      # nur die App (Port 3000 intern)
docker compose --profile tunnel up -d --build     # mit Cloudflare Tunnel
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build   # Laptop: http://localhost:3000
```

Alles zum Homelab (Token, Tunnel, Backup) steht in [`docs/HOSTING.md`](docs/HOSTING.md).

## Ordner

| Pfad | Inhalt |
|------|--------|
| `src/app` | Seiten und Server Actions (`/notiz/...`, `/lehrperson`, `/login`, `/api/...`) |
| `src/lib` | Login, Datenbank, Claude-Aufruf, Prompts, Zitat-Prüfung, PDF |
| `src/components` | gemeinsame UI-Bausteine |
| `prisma` | Schema, Migrationen, Seed |
| `scripts/poc.ts` | PoC-Skript |
| `docs` | Spezifikation, Plan, Entscheide, Hosting, Testdateien |
| `design` | Prototyp v3 (Design-Vorlage) |

## Befehle

| Befehl | Was |
|--------|-----|
| `npm run dev` | Entwicklung |
| `npm run build` / `npm run lint` | Build und Lint |
| `npx prisma migrate dev` | Datenbank-Migrationen |
| `npm run db:seed` | Testbenutzer + Modul M245 |
| `npm run import:klassen -- plan.pdf` | Klassen aus dem BBW-Stundenplan (Node 22) |
| `npm run poc -- foto.jpg` | KI-PoC |

## Datenschutz

Fotos und Notizen gehen an Claude (Anthropic). Darum nur eigene Notizen und Testdaten verwenden. Die App läuft über ein privates Claude-Abo und ist nur für den eigenen Gebrauch gedacht. Für eine echte Schul-App bräuchte es die Claude API oder eine Schul-Lizenz.

Den Prototyp, den Plan und Teile des Codes haben wir mit Unterstützung von KI (Claude) erstellt.
