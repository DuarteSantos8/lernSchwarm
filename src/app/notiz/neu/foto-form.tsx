"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Hinweis } from "@/components/ui";
import { fotoHochladen, type FotoZustand } from "@/app/notiz/actions";

export function FotoForm({ modulId }: { modulId: string }) {
  const [zustand, aktion, laeuft] = useActionState<FotoZustand, FormData>(fotoHochladen, {});
  const [vorschau, setVorschau] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (vorschau) URL.revokeObjectURL(vorschau);
  }, [vorschau]);

  return (
    <form action={aktion} style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <input type="hidden" name="modul" value={modulId} />
      <div className="pad body">
        <label className="drop" htmlFor="foto">
          {vorschau ? (
            // eslint-disable-next-line @next/next/no-img-element -- lokale Vorschau (blob:)
            <img src={vorschau} alt="Vorschau deiner Notiz" />
          ) : (
            <>
              <Icon name="i-cam" className="ico-big" />
              <b style={{ fontSize: 17, position: "relative", zIndex: 2 }}>Foto aufnehmen oder auswählen</b>
              <span style={{ fontSize: 13, opacity: 0.8, position: "relative", zIndex: 2 }}>
                Ganzes Blatt ins Bild halten, gutes Licht hilft.
              </span>
            </>
          )}
        </label>
        <input
          ref={input}
          id="foto"
          name="foto"
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setVorschau(f ? URL.createObjectURL(f) : null);
          }}
        />
        {vorschau && (
          <button type="button" className="link" onClick={() => input.current?.click()}>
            <Icon name="i-cam" className="ico-m" />
            Anderes Foto wählen
          </button>
        )}
        {zustand.fehler && <Hinweis>{zustand.fehler}</Hinweis>}
      </div>
      <div className="pad foot">
        {vorschau ? (
          <button className="btn" type="submit" disabled={laeuft}>
            {laeuft ? "Foto wird hochgeladen …" : "Foto verwenden"}
          </button>
        ) : (
          <button className="btn" type="button" onClick={() => input.current?.click()}>
            <Icon name="i-cam" />
            Foto aufnehmen
          </button>
        )}
      </div>
    </form>
  );
}
