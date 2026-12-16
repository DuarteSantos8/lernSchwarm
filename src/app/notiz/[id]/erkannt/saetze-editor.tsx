"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/icons";
import { Hinweis } from "@/components/ui";
import { mitSkriptAbgleichen, type SaetzeZustand } from "@/app/notiz/actions";

type Zeile = { key: string; text: string };

export function SaetzeEditor({
  notizId,
  saetze,
  modulTitel,
  startImBearbeiten,
}: {
  notizId: string;
  saetze: Zeile[];
  modulTitel: string;
  startImBearbeiten: boolean;
}) {
  const [zeilen, setZeilen] = useState<Zeile[]>(saetze);
  const [bearbeiten, setBearbeiten] = useState(startImBearbeiten);
  const [zaehler, setZaehler] = useState(0);
  const [zustand, aktion, laeuft] = useActionState<SaetzeZustand, FormData>(
    mitSkriptAbgleichen.bind(null, notizId),
    {},
  );

  const aendern = (key: string, text: string) =>
    setZeilen((z) => z.map((x) => (x.key === key ? { ...x, text } : x)));
  const entfernen = (key: string) => setZeilen((z) => z.filter((x) => x.key !== key));
  const hinzufuegen = () => {
    setZeilen((z) => [...z, { key: `neu-${zaehler}`, text: "" }]);
    setZaehler((n) => n + 1);
    setBearbeiten(true);
  };

  return (
    <form action={aktion} style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <div className="pad body">
        <p className="meta">Aus deinem Foto, {modulTitel}</p>
        {zeilen.map((z, i) => (
          <div key={z.key}>
            <input type="hidden" name="reihe" value={z.key} />
            {bearbeiten ? (
              <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                <textarea
                  className="field"
                  name={`satz:${z.key}`}
                  value={z.text}
                  rows={2}
                  aria-label={`Satz ${i + 1}`}
                  autoFocus={z.text === "" && i === zeilen.length - 1}
                  onChange={(e) => aendern(z.key, e.target.value)}
                />
                <button
                  type="button"
                  className="x"
                  aria-label={`Satz ${i + 1} löschen`}
                  onClick={() => entfernen(z.key)}
                >
                  <Icon name="i-trash" />
                </button>
              </div>
            ) : (
              <>
                <input type="hidden" name={`satz:${z.key}`} value={z.text} />
                <div className="line">{z.text}</div>
              </>
            )}
          </div>
        ))}
        {zeilen.length === 0 && !bearbeiten && <p className="meta">Noch keine Sätze.</p>}

        <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
          <button type="button" className="link" onClick={() => setBearbeiten((b) => !b)}>
            <Icon name={bearbeiten ? "i-check" : "i-edit"} className="ico-m" />
            {bearbeiten ? "Fertig bearbeiten" : "Text bearbeiten"}
          </button>
          <button type="button" className="link" onClick={hinzufuegen}>
            <Icon name="i-add" className="ico-m" />
            Satz hinzufügen
          </button>
        </div>

        {zustand.fehler && <Hinweis>{zustand.fehler}</Hinweis>}

        <div className="card soft">
          <span className="label">Was passiert jetzt?</span>
          <p style={{ fontSize: 14 }}>
            LernSchwarm vergleicht deine Notiz mit dem Skript deiner Lehrperson. Nur du siehst das Ergebnis.
          </p>
        </div>
      </div>
      <div className="pad foot">
        <button className="btn" type="submit" disabled={laeuft || zeilen.every((z) => !z.text.trim())}>
          {laeuft ? "Einen Moment …" : "Mit Skript abgleichen"}
        </button>
      </div>
    </form>
  );
}
