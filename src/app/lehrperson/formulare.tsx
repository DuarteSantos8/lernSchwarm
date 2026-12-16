"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/icons";
import { Hinweis } from "@/components/ui";
import { modulAnlegen, skriptHochladen, type FormZustand } from "./actions";

export function ModulForm() {
  const [zustand, aktion, laeuft] = useActionState<FormZustand, FormData>(modulAnlegen, {});
  return (
    <form action={aktion} className="card" style={{ gap: 10 }}>
      <b>Neues Modul</b>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 96px) minmax(0, 1fr)", gap: 8 }}>
        <input className="field" name="code" placeholder="M245" aria-label="Modul-Code" required maxLength={20} />
        <input
          className="field"
          name="titel"
          placeholder="Innovative ICT-Lösungen umsetzen"
          aria-label="Titel"
          required
          maxLength={200}
        />
      </div>
      {zustand.fehler && <Hinweis>{zustand.fehler}</Hinweis>}
      {zustand.ok && <p style={{ color: "var(--good)", fontWeight: 700, fontSize: 14 }}>{zustand.ok}</p>}
      <button className="btn btn-ghost" type="submit" disabled={laeuft}>
        {laeuft ? "Einen Moment …" : "Modul anlegen"}
      </button>
    </form>
  );
}

export function SkriptForm({ modulId }: { modulId: string }) {
  const [zustand, aktion, laeuft] = useActionState<FormZustand, FormData>(skriptHochladen.bind(null, modulId), {});
  const [name, setName] = useState<string | null>(null);
  return (
    <form action={aktion} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label className="btn btn-ghost" style={{ cursor: "pointer" }}>
        <Icon name="i-upload" />
        {name ?? "Skript-PDF auswählen"}
        <input
          type="file"
          name="pdf"
          accept="application/pdf"
          className="sr-only"
          onChange={(e) => setName(e.target.files?.[0]?.name ?? null)}
        />
      </label>
      {name && (
        <button className="btn" type="submit" disabled={laeuft}>
          {laeuft ? "PDF wird gelesen …" : "Hochladen"}
        </button>
      )}
      {zustand.fehler && <Hinweis>{zustand.fehler}</Hinweis>}
    </form>
  );
}
