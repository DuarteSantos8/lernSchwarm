import Link from "next/link";
import { Icon } from "@/components/icons";
import { Senden } from "@/components/senden";
import { Hinweis, Kopf, Screen } from "@/components/ui";
import { Warten } from "@/components/warten";
import { brauchtUser } from "@/lib/session";
import { ladeNotiz } from "@/lib/verarbeitung";
import { nochmalsLesen } from "@/app/notiz/actions";
import { SaetzeEditor } from "./saetze-editor";

export const metadata = { title: "Notiz erkannt · LernSchwarm" };

export default async function Erkannt({ params }: PageProps<"/notiz/[id]/erkannt">) {
  const { id } = await params;
  const user = await brauchtUser("LERNENDE");
  const notiz = await ladeNotiz(id, user.id);

  if (notiz.laeuft === "LESEN") {
    return (
      <Screen>
        <Kopf titel="Neue Notiz" schliessen="/" />
        <Warten text="Notiz wird gelesen …" />
      </Screen>
    );
  }
  if (notiz.laeuft === "ABGLEICH") {
    return (
      <Screen>
        <Kopf titel="Notiz vs. Skript" schliessen="/" />
        <Warten text="Wird mit dem Skript verglichen …" />
      </Screen>
    );
  }

  // Lesen ist fehlgeschlagen und es gibt noch keine Sätze
  if (notiz.status === "FEHLER" && notiz.saetze.length === 0) {
    return (
      <Screen>
        <Kopf titel="Das hat nicht geklappt" schliessen="/" />
        <div className="pad body">
          {/* eslint-disable-next-line @next/next/no-img-element -- geschützte Route, kein Bild-Optimierer */}
          <img className="thumb" src={`/api/datei/notiz/${notiz.id}`} alt="Dein Foto" />
          <Hinweis>{notiz.fehlerText ?? "Die Notiz konnte nicht gelesen werden."}</Hinweis>
        </div>
        <div className="pad foot">
          <form action={nochmalsLesen.bind(null, notiz.id)}>
            <Senden wartend="Wird gestartet …">Nochmals versuchen</Senden>
          </form>
          <Link className="btn btn-ghost" href={`/notiz/neu?modul=${notiz.modulId}`}>
            <Icon name="i-cam" />
            Neues Foto machen
          </Link>
        </div>
      </Screen>
    );
  }

  const n = notiz.saetze.length;
  return (
    <Screen>
      <Kopf
        titel="Notiz erkannt"
        schliessen="/"
        rechts={
          n > 0 ? (
            <span className="badge b-good">
              <Icon name="i-check" className="ico-s" />
              {n} {n === 1 ? "Satz" : "Sätze"}
            </span>
          ) : null
        }
      />
      {notiz.fehlerText && (
        <div className="pad">
          <Hinweis>{notiz.fehlerText}</Hinweis>
        </div>
      )}
      <SaetzeEditor
        notizId={notiz.id}
        modulTitel={`${notiz.modul.code} ${notiz.modul.titel}`.trim()}
        saetze={notiz.saetze.map((s) => ({ key: s.id, text: s.textAktuell }))}
        startImBearbeiten={n === 0}
      />
    </Screen>
  );
}
