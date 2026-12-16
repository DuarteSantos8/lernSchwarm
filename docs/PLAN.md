# LernSchwarm – Plan bis zur Abgabe (17.01.2027)

**Gruppe:** Linus Sommermeyer, Duarte Santos
**Datum:** 16.12.2026
**Abgabe:** Duarte Santos

## Ziel bis 17. Januar

Abgabe am 17.01.2027: **lauffähige App (Produkt) + Demo + Präsentation.**

Die App setzt den Kern-Ablauf aus dem Prototyp um:
Notiz fotografieren → Text erkennen und bearbeiten → mit dem Skript der Lehrperson abgleichen → Ergänzungen ansehen → selbst korrigieren → speichern (Teilen freiwillig).

## Ziele für heute

| # | Ziel | Wer | Erreicht? |
|---|------|-----|-----------|
| 1 | Erkenntnisse aus Sprint 2 in den Prototyp einbauen (Prototyp v3) | Duarte | ✅ ja |
| 2 | Technologie für Frontend, Backend, Datenbank und KI festlegen | beide | ✅ ja |
| 3 | Hosting planen (Homelab) und aufschreiben | Duarte | ✅ ja |
| 4 | Umfang festlegen: was muss bis zur Abgabe laufen, was ist optional | beide | ✅ ja |
| 5 | Zeitplan bis 17.01. mit Aufgabenverteilung | beide | ✅ ja |
| 6 | Projekt aufsetzen (Git-Repo, leeres Projekt läuft lokal) | Duarte | 🟡 teilweise: Git-Repo ist erstellt, Grundgerüst (Next.js) folgt |

## Technologie

| Teil | Technologie | Warum |
|------|-------------|-------|
| Frontend | **Next.js (React) + TypeScript**, Tailwind CSS | Frontend und Backend in einem Projekt, läuft gut auf dem Handy-Browser (kein App Store nötig) |
| Backend | **Next.js API-Routen** (Node.js) | Kein separater Server nötig, weniger Aufwand für 2 Personen |
| Datenbank | **SQLite** mit Prisma | Eine Datei, kein eigener DB-Server, reicht für die Demo |
| KI | **Claude Code auf dem Homelab** (headless: `claude -p`) | Liest die Handschrift vom Foto **und** vergleicht die Notiz mit dem Skript. Läuft über Duartes Claude-Abo, darum **kein API-Schlüssel und keine Kosten pro Foto** |
| Skript der Lehrperson | PDF hochladen, Text wird ausgelesen und gespeichert | Grundlage für den Abgleich |
| Login | Einfacher Login (E-Mail + Passwort) | Notizen sind privat («Nur für dich») |
| Code | GitHub-Repo, jede Person arbeitet auf eigenem Branch | Kein gegenseitiges Überschreiben |

## Hosting (Homelab Duarte)

```
Browser ──HTTPS──> Cloudflare Tunnel ──> Homelab Duarte
	                                        └─ Docker Compose
                                                ├─ Next.js-App (Frontend + API)
                                                ├─ SQLite-Datei (Volume, Backup)
                                                └─ Claude Code (claude -p)
                                                    liest Foto + Skript,
	                                                gibt Ergebnis als JSON zurück
```

- Die App läuft als **Docker-Container** auf dem Homelab (Docker Compose).
- Von aussen erreichbar über einen **Cloudflare Tunnel** mit HTTPS, ohne Port-Freigabe am Router.
- **KI-Analyse mit Claude Code:** Die API-Route speichert das Foto in einem Arbeitsordner und startet `claude -p` mit dem Auftrag «Lies die Notiz, vergleiche sie mit dem Skript, antworte als JSON» (`--output-format json`). Die App liest das JSON und zeigt Grün / Gelb an.
- Claude Code darf nur Dateien lesen (`--allowedTools "Read"`), nichts ausführen oder schreiben. So kann ein Foto mit komischem Text keinen Schaden anrichten.
- Anmeldung einmalig mit `claude setup-token`. Das Token steht nur in einer `.env`-Datei auf dem Server, nicht im Git-Repo.
- **Der Link ist privat.** Die App benutzt nur Duarte (für die Demo und zum Lernen), deshalb reicht das eigene Claude-Abo.
- Die Datenbank-Datei wird regelmässig gesichert.
- **Plan B für die Demo:** Die App läuft auch lokal auf dem Laptop (`docker compose up`), dazu ein Demo-Video als Reserve.

## Umfang

**Muss bis 17.01. laufen (MVP):**
- Login
- Lehrperson lädt ein Skript (PDF) für ein Modul hoch
- Lernende fotografieren ihre Notiz, der Text wird erkannt und kann bearbeitet werden
- Abgleich mit dem Skript: richtig (grün) / ergänzen (gelb), mit Stelle im Skript
- Notiz korrigieren und speichern
- Läuft auf dem Homelab und ist per Link erreichbar

**Optional, wenn Zeit bleibt:**
- Mit Lerngruppe teilen + Kommentare
- Push-Erinnerung nach der Lektion
- Abfrage am nächsten Tag («Weisst du noch, was ein Gate ist?»)

## Zeitplan und Aufgaben

| Woche | Ziel | Duarte | Linus |
|-------|------|--------|-------|
| 16.–22.12. | Setup + PoC: Funktioniert Foto → Text → Abgleich überhaupt? | Git-Repo ✅, Grundgerüst Next.js, Homelab: Docker, Cloudflare Tunnel, Claude Code installieren und anmelden | Datenbank-Modell, Screens aus Prototyp v3 planen |
| 23.12.–5.1. (Ferien) | Kern-Ablauf in der App | Foto-Upload, Handschrift erkennen, Abgleich mit Skript | Login, Skript hochladen, Notizen speichern, Screens nach Prototyp v3 |
| 6.–12.1. | Fertig bauen + testen | Ergänzungen und Korrigieren fertig, erstes Deployment auf Homelab | Design nach Prototyp v3, Test mit 2 Lernenden, die von Hand mitschreiben |
| 13.–17.1. | Abgabe | Doku (Technik + Hosting), Demo-Video als Reserve | Präsentation, Probedurchlauf der Demo |

**Check-ins:** In jeder Lektion zuerst 10 Min. zeigen, was läuft und was blockiert, dann neue Aufgaben verteilen.

## Risiken

| Risiko | Was wir machen |
|--------|----------------|
| Handschrift wird schlecht erkannt | Im PoC (erste Woche) früh testen. Notfalls mit gut lesbaren Notizen demonstrieren, Text ist ja bearbeitbar |
| Homelab oder Internet fällt bei der Demo aus | Plan B: lokal auf dem Laptop + Demo-Video |
| Nutzungslimit vom Claude-Abo ist erreicht | Für die Demo genug Reserve lassen, Ergebnisse von Test-Fotos zwischenspeichern |
| Claude Code braucht mehrere Sekunden pro Analyse | In der App eine Ladeanzeige («Notiz wird geprüft …») |
| Datenschutz (Fotos und Notizen gehen an Claude) | Nur eigene Notizen und Testdaten verwenden |
| Für ein echtes Produkt mit vielen Lernenden reicht ein privates Abo nicht | In der Präsentation erwähnen: Später bräuchte es die Claude API oder eine Schul-Lizenz (passt zum Lizenzmodell im BMC) |
| Zu wenig Zeit wegen Ferien | Optionales erst nach dem MVP anfangen |

## Was heute sonst passiert ist

**Prototyp v3** (`lernschwarm-prototyp-v3.html`) setzt die Erkenntnisse aus Sprint 2 um und ist die Vorlage für das Design der App:
- Kein Rot mehr. Fehler werden als «Ergänzen» (gelb) gezeigt, weil Rot wie eine Note wirkte.
- «Text bearbeiten» nach dem Foto funktioniert.
- Nach dem Korrigieren ist «Speichern» die Hauptaktion, Teilen ist nur noch freiwillig.

## Notizen

- Den Prototyp v3 und diesen Plan haben wir mit Unterstützung von KI (Claude) erstellt.
- Teilen (H3) ist noch nicht bestätigt. Darum ist es optional und nicht im MVP.

## Für nächstes Mal

- Direkt starten mit: Grundgerüst (Next.js) im Repo aufsetzen, falls noch nicht gemacht (Ziel 6), und Homelab vorbereiten.
- PoC: Auf dem Homelab `claude -p` mit einem echten Foto einer Notiz testen und schauen, wie gut die Handschrift erkannt wird und ob das JSON sauber zurückkommt.
- Prüfen, ob der Zeitplan noch passt.
