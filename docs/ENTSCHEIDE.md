# Entscheide

Was nicht in `docs/SPEC.md` stand und wie wir es gelöst haben (jeweils die einfachste Lösung).

| # | Thema | Entscheid | Warum |
|---|-------|-----------|-------|
| 1 | Next.js 16 | `create-next-app@latest` hat `cacheComponents` eingeschaltet. Wir haben es ausgeschaltet. | Fast jede Seite braucht das Login-Cookie und ist sowieso dynamisch. Ohne Cache Components ist der Code einfacher. |
| 2 | Prisma 7 | Prisma 7 braucht einen Treiber-Adapter. Wir nutzen `@prisma/adapter-better-sqlite3`. Die Verbindung steht in `prisma.config.ts`, nicht mehr im Schema. | So verlangt es Prisma 7. |
| 3 | Datenmodell | Zwei Felder mehr als in der SPEC: `Notiz.laeuft` (welcher KI-Schritt gerade läuft: `LESEN`/`ABGLEICH`) und `Abgleich.skriptId` (welches Skript benutzt wurde). | Damit die Seite weiss, ob sie eine Ladeanzeige zeigen soll, und damit «Stelle im Skript» auch nach einem neuen Upload noch die richtige Seite zeigt. |
| 4 | KI im Hintergrund | Der KI-Schritt läuft im Node-Prozess weiter, die Seite fragt alle 2 s nach (`router.refresh()`). Hängt ein Schritt länger als 6 Minuten (z. B. nach einem Neustart), wird er als Fehler markiert. | Keine Warteschlange und kein zweiter Dienst nötig, kein Timeout im Browser. |
| 5 | Flags von `claude -p` | Mit `claude --help` (Version 2.1.349) geprüft: `--tools Read`, `--allowedTools Read`, `--disallowedTools …`, `--restricted`, `--safe-mode`, `--strict-mcp-config`, `--no-session-persistence`, `--json-schema`, `--output-format json`. Der Prompt geht über stdin. | `--restricted` beschränkt die Lese-Tools auf den Arbeitsordner, `--safe-mode` lädt keine CLAUDE.md, Hooks, Plugins oder MCP-Server. `--json-schema` liefert das Ergebnis im Feld `structured_output`. |
| 6 | `--max-turns` | 5 statt 4. | Lesen + Antwort brauchen 3 Runden. Eine Runde Reserve, damit es nicht knapp wird. |
| 7 | `--bare` | Nicht benutzt. | `--bare` akzeptiert nur einen API-Schlüssel, kein OAuth-Token von `claude setup-token`. |
| 8 | Satz-IDs für die KI | Claude bekommt kurze IDs (`s1`, `s2`, …). Die App übersetzt sie zurück. Unbekannte oder doppelte IDs werden verworfen. | Kurz und eindeutig, Claude kann keine fremden Datensätze treffen. |
| 9 | Zitat prüfen | Zitat wird normalisiert (Gross/klein, Leerzeichen, «ß»→«ss», Anführungszeichen, Silbentrennung) und auf der genannten Seite gesucht. Steht es auf einer anderen Seite, wird die Seite korrigiert. Sonst wird das Zitat ausgeblendet. | So steht SPEC 5.2. Die Seiten-Korrektur hilft, wenn das PDF anders nummeriert ist als das gedruckte Skript. |
| 10 | Welches Skript | Der Abgleich nutzt immer das neueste Skript des Moduls. | Einfachste Regel für die Lehrperson: neues PDF hochladen ersetzt das alte. |
| 11 | PDF-Text | Text pro Seite mit `unpdf` (Positionen der Wörter). Grössere Schrift wird zur Überschrift. | Gibt lesbare Absätze in der Vorschau und bei «Stelle im Skript». |
| 12 | «Stelle im Skript» | Bottom Sheet über die URL `?stelle=<id>`, ohne eigenes JavaScript. | Funktioniert mit «Zurück» im Browser und braucht keinen Client-Code. |
| 13 | Rot | Fehlermeldungen (z. B. Login falsch, KI nicht erreichbar) sind grau mit schwarzem Rand, nicht rot. | Regel aus Sprint 2: Rot wirkt wie eine Note. |
| 14 | Seed im Container | Ist die Datenbank beim Start leer, füllt die App sie mit dem Seed (`src/instrumentation.ts`). `npm run db:seed` gibt es trotzdem. | Im Docker-Image gibt es kein `tsx`. Mit `AUTO_SEED=0` ausschalten. |
| 15 | Rechte im Container | Der Container startet als root, setzt die Rechte von `/data` und wechselt sofort zum User `app`. Migrationen und App laufen als `app`. | Sonst kann der Container nicht in einen Ordner schreiben, den Docker als root anlegt. |
| 16 | Cloudflared | Im `docker-compose.yml` als Profil `tunnel`. Start mit `docker compose --profile tunnel up -d`. | `docker compose up` soll auch ohne Tunnel-Token starten (Plan B auf dem Laptop). |
| 17 | Demo-Modus | Ist `MOCK_AI=1`, zeigt die Startseite «Demo-Modus». | Damit niemand die festen Beispiel-Antworten für echte hält. |
| 18 | Node-Version | Node 22 oder neuer. | PDF.js (in `unpdf`) braucht Funktionen, die es erst ab Node 22 gibt. |
| 19 | Hosting bei Duarte | Statt Cloudflare Tunnel: nur über VPN/LAN erreichbar (Traefik mit `vpn-only`), `m245.duarte-santos.ch`. | Die App benutzt ein privates Claude-Abo und soll nicht öffentlich sein. |
