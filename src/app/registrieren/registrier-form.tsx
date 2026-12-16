"use client";

import { useActionState } from "react";
import { Hinweis } from "@/components/ui";
import { registrieren, type RegistrierZustand } from "../login/actions";

export function RegistrierForm() {
  const [zustand, aktion, laeuft] = useActionState<RegistrierZustand, FormData>(registrieren, {});
  return (
    <form action={aktion} className="pad body" style={{ gap: 14 }}>
      <label className="fieldlabel" htmlFor="name">
        Vorname
      </label>
      <input id="name" name="name" className="field" autoComplete="given-name" defaultValue={zustand.name} required maxLength={60} />
      <label className="fieldlabel" htmlFor="email">
        E-Mail
      </label>
      <input id="email" name="email" type="email" className="field" autoComplete="email" defaultValue={zustand.email} required />
      <label className="fieldlabel" htmlFor="passwort">
        Passwort
      </label>
      <input
        id="passwort"
        name="passwort"
        type="password"
        className="field"
        autoComplete="new-password"
        minLength={8}
        required
      />
      <p className="meta" style={{ marginTop: -6 }}>Mindestens 8 Zeichen.</p>
      {zustand.fehler && <Hinweis>{zustand.fehler}</Hinweis>}
      <button className="btn" type="submit" disabled={laeuft} style={{ marginTop: 6 }}>
        {laeuft ? "Einen Moment …" : "Konto erstellen"}
      </button>
    </form>
  );
}
