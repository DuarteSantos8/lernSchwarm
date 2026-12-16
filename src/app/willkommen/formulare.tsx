"use client";

import { useActionState } from "react";
import { Hinweis } from "@/components/ui";
import { einrichtenStart, klasseBeitreten, lehrpersonWerden, type Zustand } from "./actions";

export function StartForm({ name }: { name: string }) {
  const [z, aktion, laeuft] = useActionState<Zustand, FormData>(einrichtenStart, {});
  const rolle = z.werte?.rolle ?? "LERNENDE";
  return (
    <form action={aktion} className="pad body" style={{ gap: 14 }}>
      <label className="fieldlabel" htmlFor="name">
        Wie heisst du?
      </label>
      <input
        id="name"
        name="name"
        className="field"
        autoComplete="given-name"
        placeholder="Vorname"
        defaultValue={z.werte?.name ?? name}
        required
        maxLength={60}
      />
      <span className="fieldlabel" style={{ marginTop: 6 }}>
        Du bist …
      </span>
      <label className="wahl">
        <input type="radio" name="rolle" value="LERNENDE" defaultChecked={rolle === "LERNENDE"} />
        <span>
          <b>Lernende oder Lernender</b>
          <span className="meta">Du schreibst Notizen und gleichst sie mit dem Skript ab.</span>
        </span>
      </label>
      <label className="wahl">
        <input type="radio" name="rolle" value="LEHRPERSON" defaultChecked={rolle === "LEHRPERSON"} />
        <span>
          <b>Lehrperson</b>
          <span className="meta">Du lädst Skripte hoch und gibst Klassen-Codes weiter. Dafür brauchst du eine Einladung.</span>
        </span>
      </label>
      {z.fehler && <Hinweis>{z.fehler}</Hinweis>}
      <button className="btn" type="submit" disabled={laeuft} style={{ marginTop: 6 }}>
        {laeuft ? "Einen Moment …" : "Weiter"}
      </button>
    </form>
  );
}

export function KlassenForm({ klassen, ziel, knopf = "Klasse beitreten" }: { klassen: string[]; ziel: "willkommen" | "konto"; knopf?: string }) {
  const [z, aktion, laeuft] = useActionState<Zustand, FormData>(klasseBeitreten, {});
  return (
    <form action={aktion} className="pad body" style={{ gap: 14, flex: "none" }}>
      <input type="hidden" name="ziel" value={ziel} />
      <label className="fieldlabel" htmlFor="klasse">
        Klasse
      </label>
      <input
        id="klasse"
        name="klasse"
        className="field"
        list="klassenliste"
        placeholder="z. B. 5IA23f"
        autoComplete="off"
        autoCapitalize="off"
        defaultValue={z.werte?.klasse}
        required
      />
      <datalist id="klassenliste">
        {klassen.map((k) => (
          <option key={k} value={k} />
        ))}
      </datalist>
      <label className="fieldlabel" htmlFor="code">
        Code von der Lehrperson
      </label>
      <input
        id="code"
        name="code"
        className="field code-eingabe"
        placeholder="ABC-123"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        defaultValue={z.werte?.code}
        required
        maxLength={12}
      />
      {z.fehler && <Hinweis>{z.fehler}</Hinweis>}
      {z.ok && <p className="ok">{z.ok}</p>}
      <button className="btn" type="submit" disabled={laeuft}>
        {laeuft ? "Einen Moment …" : knopf}
      </button>
    </form>
  );
}

export function LehrpersonForm() {
  const [z, aktion, laeuft] = useActionState<Zustand, FormData>(lehrpersonWerden, {});
  return (
    <form action={aktion} className="pad body" style={{ gap: 14, flex: "none" }}>
      <label className="fieldlabel" htmlFor="code">
        Einladungscode
      </label>
      <input
        id="code"
        name="code"
        className="field code-eingabe"
        placeholder="ABCD-EFGH"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        defaultValue={z.werte?.code}
        required
        maxLength={12}
      />
      <label className="fieldlabel" htmlFor="kuerzel">
        Dein Kürzel (freiwillig)
      </label>
      <input
        id="kuerzel"
        name="kuerzel"
        className="field"
        placeholder="z. B. BEMA"
        autoComplete="off"
        autoCapitalize="characters"
        defaultValue={z.werte?.kuerzel}
        maxLength={6}
      />
      <p className="meta" style={{ marginTop: -6 }}>So wie im Stundenplan. Dann zeigen wir dir zuerst deine Klassen.</p>
      {z.fehler && <Hinweis>{z.fehler}</Hinweis>}
      <button className="btn" type="submit" disabled={laeuft}>
        {laeuft ? "Einen Moment …" : "Freischalten"}
      </button>
    </form>
  );
}
