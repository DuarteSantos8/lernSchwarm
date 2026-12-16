# Hosting im Homelab

Schritt für Schritt, damit LernSchwarm im Homelab läuft.

## 1. Was du brauchst

- Einen Server mit Docker und Docker Compose
- Ein Claude-Abo und Claude Code auf deinem eigenen Rechner
- Für den Weg von aussen: ein Cloudflare-Konto mit deiner Domain

## 2. Claude-Token erzeugen

Auf deinem Rechner (nicht auf dem Server):

```bash
claude setup-token
```

Der Befehl öffnet den Browser. Danach zeigt er ein langes Token an. Kopiere es. Es gehört nur in die `.env`-Datei auf dem Server, **nie ins Git-Repo**.

> Das Token gehört zu deinem persönlichen Abo. Die App ist darum nur für dich gedacht (privater Link oder VPN). Für eine echte Schul-App mit vielen Lernenden bräuchte es die Claude API oder eine Schul-Lizenz.

## 3. Code auf den Server holen und `.env` füllen

```bash
git clone <repo> lernschwarm
cd lernschwarm
cp .env.example .env
```

In `.env` eintragen:

| Variable | Wert |
|----------|------|
| `SESSION_SECRET` | Zufall, z. B. `openssl rand -hex 32` |
| `SEED_PASSWORD` | Passwort für `lernende@lernschwarm.local` und `lehrperson@lernschwarm.local` |
| `CLAUDE_CODE_OAUTH_TOKEN` | Token aus Schritt 2 |
| `TUNNEL_TOKEN` | Token aus Schritt 4 |
| `MOCK_AI` | `0` (mit `1` gibt es feste Beispiel-Antworten statt Claude) |
| `APP_URL` | Adresse der App, z. B. `https://m245.duarte-santos.ch` (nötig für Google/Apple) |
| `GOOGLE_*`, `APPLE_*` | optional, siehe «Anmelden mit Google und Apple» unten |

`DATABASE_URL` und `DATA_DIR` setzt `docker-compose.yml` schon richtig (`/data`).

## 4. Cloudflare Tunnel anlegen

1. Im Cloudflare-Dashboard: **Zero Trust → Networks → Tunnels → Create a tunnel**, Typ **Cloudflared**.
2. Namen geben, z. B. `lernschwarm`. Cloudflare zeigt einen Befehl mit einem langen Token. Nur das Token kopieren und in `.env` als `TUNNEL_TOKEN` eintragen.
3. **Public Hostname** hinzufügen: Subdomain z. B. `lernschwarm`, Domain wählen, Service `HTTP`, URL `app:3000`.

So ist die App über HTTPS erreichbar, ohne dass am Router ein Port offen ist.

## 5. Starten

```bash
docker compose --profile tunnel up -d --build
```

Ohne Tunnel (nur im eigenen Netz): `docker compose up -d --build`.

Beim ersten Start legt der Container die Datenbank an und füllt sie mit dem Seed (zwei Benutzer, Modul M245 mit Beispiel-Skript).

Prüfen:

```bash
docker compose ps                     # app sollte "healthy" sein
docker compose exec app node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>r.text()).then(console.log)"
```

`/api/health` zeigt, ob die Datenbank geht und welche Version von Claude Code im Container läuft.

## 6. Backup

Alles Wichtige liegt im Ordner `data/`: die Datenbank `lernschwarm.db`, die Fotos und die PDFs. Ein Backup pro Nacht per Cron, z. B.:

```cron
30 2 * * * cd /pfad/zu/lernschwarm && sqlite3 data/lernschwarm.db ".backup 'backup/lernschwarm-$(date +\%F).db'" && tar czf backup/dateien-$(date +\%F).tgz data/fotos data/skripte
```

`sqlite3 .backup` macht eine saubere Kopie, auch wenn die App gerade läuft.

## 7. Update

```bash
git pull
docker compose --profile tunnel up -d --build
```

Neue Datenbank-Migrationen werden beim Start automatisch angewendet.

## Anmelden mit Google und Apple

Beides ist freiwillig. Fehlen die Werte in der `.env`, gibt es nur E-Mail und Passwort. Nach dem Eintragen: `docker compose up -d`.

**Google** (kostenlos):

1. <https://console.cloud.google.com> → neues Projekt → «APIs & Services» → «OAuth consent screen»: Typ «External», App-Name «LernSchwarm», eigene E-Mail. Im Testmodus können sich nur eingetragene Testnutzer anmelden. Für die Klasse «Publish app» wählen (für `openid email profile` ist keine Prüfung durch Google nötig).
2. «Credentials» → «Create credentials» → «OAuth client ID» → «Web application».
3. Authorized redirect URI: `https://<deine-adresse>/api/auth/google/callback`
4. Client ID und Client Secret als `GOOGLE_CLIENT_ID` und `GOOGLE_CLIENT_SECRET` eintragen.

**Apple** (braucht ein Apple-Developer-Konto):

1. <https://developer.apple.com/account/resources> → «Identifiers» → App ID mit «Sign in with Apple» (falls noch keine da ist).
2. «Identifiers» → «Services IDs» → neu, z. B. `ch.example.lernschwarm.web`. «Sign in with Apple» aktivieren → «Configure»: Primary App ID wählen, Domain `<deine-adresse>` (ohne https), Return URL `https://<deine-adresse>/api/auth/apple/callback`.
3. «Keys» → neuer Key mit «Sign in with Apple», die `.p8`-Datei herunterladen (gibt es nur einmal).
4. Eintragen: `APPLE_CLIENT_ID` = Services ID, `APPLE_TEAM_ID` = Team ID (oben rechts im Developer-Konto), `APPLE_KEY_ID` = Key ID, `APPLE_PRIVATE_KEY` = Inhalt der `.p8`-Datei in einer Zeile, Zeilenumbrüche als `\n`.

Apple schickt die Rückleitung per POST von `appleid.apple.com`. Dafür ist das kurze Anmelde-Cookie `SameSite=None` und braucht HTTPS.

## Klassen importieren

Als Admin anmelden (`lehrperson@lernschwarm.local`) → «Admin» → «Klassen aus dem Stundenplan» → BBW-Stundenplan-PDF hochladen. Danach steht bei jeder Klasse der Beitrittscode, den die Lehrperson an die Klasse weitergibt.

## Plan B: auf dem Laptop

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
```

Dann im Browser `http://localhost:3000` öffnen. `docker-compose.local.yml` öffnet Port 3000 und erlaubt das Login-Cookie ohne HTTPS.

## Fehlersuche

| Problem | Lösung |
|---------|--------|
| «Claude Code ist auf dem Server nicht angemeldet» | `CLAUDE_CODE_OAUTH_TOKEN` in `.env` prüfen, danach `docker compose up -d` |
| «Das Nutzungslimit ist gerade erreicht» | Später nochmals versuchen. Für die Demo genug Reserve lassen. |
| Login klappt nicht über `http://` | Login-Cookie braucht HTTPS. Lokal `docker-compose.local.yml` benutzen (setzt `COOKIE_SECURE=0`). |
| Logs ansehen | `docker compose logs -f app` |
