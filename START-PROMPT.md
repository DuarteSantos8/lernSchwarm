# Start-Prompt für Claude Code

Diesen Text in Claude Code einfügen (im Repo-Ordner, nachdem das Paket entpackt ist):

---

Baue die App LernSchwarm in diesem Repo komplett nach `docs/SPEC.md`. Lies zuerst `CLAUDE.md`, `docs/SPEC.md`, `docs/beispiel-skript.md` und öffne `design/lernschwarm-prototyp-v3.html` als Design-Vorlage.

Arbeite die Meilensteine aus SPEC Abschnitt 8 der Reihe nach ab. Nach jedem Meilenstein:
1. `npm run build` und `npm run lint` ausführen und Fehler beheben,
2. einen Commit machen (kurze Nachricht auf Deutsch),
3. mir in 2–3 Sätzen sagen, was jetzt läuft.

Entwickle mit `MOCK_AI=1`, bis der Ablauf steht. Teste danach den echten Aufruf von `claude -p` mit dem PoC-Skript, falls Claude Code hier angemeldet ist. Prüfe die Flags vorher mit `claude --help`.

Wenn eine Entscheidung nicht in der SPEC steht, nimm die einfachste Lösung und schreib sie in `docs/ENTSCHEIDE.md`. Frag mich nur, wenn du wirklich blockiert bist (z. B. fehlendes Token). Halte dich an die Sicherheitsregeln für Claude Code in `CLAUDE.md`.

Am Ende: Abnahme aus SPEC Abschnitt 9 durchgehen und mir eine Liste geben, was erfüllt ist und was nicht.
