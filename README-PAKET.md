# LernSchwarm – Agent-Paket

So benutzt du das Paket:

1. Inhalt des ZIP in den **Hauptordner deines Repos** entpacken (`CLAUDE.md` muss direkt im Repo liegen).
2. Im Repo-Ordner `claude` starten.
3. Den Text aus `START-PROMPT.md` einfügen.

## Inhalt

| Datei | Wofür |
|-------|-------|
| `CLAUDE.md` | Regeln, die Claude Code automatisch liest (Stack, Sprache, Sicherheit) |
| `docs/SPEC.md` | Was gebaut wird: Ablauf, Screens, Datenmodell, KI mit `claude -p`, Docker, Abnahme |
| `docs/beispiel-skript.md` | Beispiel-Skript M245 + Beispiel-Notiz für Tests |
| `docs/PLAN.md` | Unser Plan bis 17.01. (Abgabe vom 16.12.) |
| `design/lernschwarm-prototyp-v3.html` | Klickbarer Prototyp als Design-Vorlage |
| `START-PROMPT.md` | Der Prompt zum Starten |

## Vorher bereitlegen

- Auf dem Homelab: `claude setup-token` ausführen und das Token in `.env` als `CLAUDE_CODE_OAUTH_TOKEN` eintragen (nicht committen).
- Cloudflare: Tunnel anlegen, Token als `TUNNEL_TOKEN` in `.env`.
- Ein Foto einer echten handschriftlichen Notiz zum Testen.
