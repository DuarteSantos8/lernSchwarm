"use client";

import { useActionState } from "react";
import { Hinweis } from "@/components/ui";
import { kuerzelAendern, nameAendern, passwortSetzen, type Zustand } from "./actions";

export function NameForm({ name }: { name: string }) {
  const [z, aktion, laeuft] = useActionState<Zustand, FormData>(nameAendern, {});
  return (
    <form action={aktion} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label className="fieldlabel" htmlFor="name">
        Name
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: 8 }}>
        <input id="name" name="name" className="field" defaultValue={name} required maxLength={60} />
        <button className="btn btn-ghost" type="submit" disabled={laeuft} style={{ width: "auto", padding: "0 16px" }}>
          Speichern
        </button>
      </div>
      {z.fehler && <Hinweis>{z.fehler}</Hinweis>}
      {z.ok && <p className="ok">{z.ok}</p>}
    </form>
  );
}

export function PasswortForm({ hatPasswort }: { hatPasswort: boolean }) {
  const [z, aktion, laeuft] = useActionState<Zustand, FormData>(passwortSetzen, {});
  return (
    <form action={aktion} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label className="fieldlabel" htmlFor="passwort">
        {hatPasswort ? "Neues Passwort" : "Passwort festlegen (für Anmeldung mit E-Mail)"}
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: 8 }}>
        <input id="passwort" name="passwort" type="password" className="field" autoComplete="new-password" minLength={8} required />
        <button className="btn btn-ghost" type="submit" disabled={laeuft} style={{ width: "auto", padding: "0 16px" }}>
          Speichern
        </button>
      </div>
      {z.fehler && <Hinweis>{z.fehler}</Hinweis>}
      {z.ok && <p className="ok">{z.ok}</p>}
    </form>
  );
}

export function KuerzelForm({ kuerzel }: { kuerzel: string }) {
  const [z, aktion, laeuft] = useActionState<Zustand, FormData>(kuerzelAendern, {});
  return (
    <form action={aktion} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label className="fieldlabel" htmlFor="kuerzel">
        Kürzel im Stundenplan
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: 8 }}>
        <input id="kuerzel" name="kuerzel" className="field" defaultValue={kuerzel} placeholder="z. B. BEMA" maxLength={6} />
        <button className="btn btn-ghost" type="submit" disabled={laeuft} style={{ width: "auto", padding: "0 16px" }}>
          Speichern
        </button>
      </div>
      {z.ok && <p className="ok">{z.ok}</p>}
    </form>
  );
}
