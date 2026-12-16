"use client";

import { useActionState } from "react";
import { Hinweis } from "@/components/ui";
import { anmelden, type LoginZustand } from "./actions";

export function LoginForm() {
  const [zustand, aktion, laeuft] = useActionState<LoginZustand, FormData>(anmelden, {});
  return (
    <form action={aktion} className="pad body" style={{ gap: 14 }}>
      <label className="fieldlabel" htmlFor="email">
        E-Mail
      </label>
      <input
        id="email"
        name="email"
        type="email"
        className="field"
        autoComplete="username"
        defaultValue={zustand.email}
        required
      />
      <label className="fieldlabel" htmlFor="passwort">
        Passwort
      </label>
      <input id="passwort" name="passwort" type="password" className="field" autoComplete="current-password" required />
      {zustand.fehler && <Hinweis>{zustand.fehler}</Hinweis>}
      <button className="btn" type="submit" disabled={laeuft} style={{ marginTop: 6 }}>
        {laeuft ? "Einen Moment …" : "Anmelden"}
      </button>
    </form>
  );
}
