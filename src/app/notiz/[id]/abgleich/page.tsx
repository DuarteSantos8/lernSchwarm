import Link from "next/link";
import { Icon } from "@/components/icons";
import { Senden } from "@/components/senden";
import { Hinweis, Kopf, Screen } from "@/components/ui";
import { Warten } from "@/components/warten";
import { brauchtUser } from "@/lib/session";
import { ladeNotiz } from "@/lib/verarbeitung";
import { korrekturSpeichern, nochmalsAbgleichen } from "@/app/notiz/actions";

export const metadata = { title: "Notiz vs. Skript · LernSchwarm" };

export default async function AbgleichSeite({ params }: PageProps<"/notiz/[id]/abgleich">) {
  const { id } = await params;
  const user = await brauchtUser("LERNENDE");
  const notiz = await ladeNotiz(id, user.id);

  if (notiz.laeuft) {
    return (
      <Screen>
        <Kopf titel="Notiz vs. Skript" schliessen="/" />
        <Warten text={notiz.laeuft === "LESEN" ? "Notiz wird gelesen …" : "Wird mit dem Skript verglichen …"} />
      </Screen>
    );
  }

  const abgleich = notiz.abgleiche[0];
  if (!abgleich || notiz.status === "FEHLER") {
    return (
      <Screen>
        <Kopf titel="Notiz vs. Skript" zurueck={`/notiz/${notiz.id}/erkannt`} />
        <div className="pad body">
          <Hinweis>{notiz.fehlerText ?? "Diese Notiz wurde noch nicht mit dem Skript abgeglichen."}</Hinweis>
        </div>
        <div className="pad foot">
          {notiz.saetze.length > 0 && (
            <form action={nochmalsAbgleichen.bind(null, notiz.id)}>
              <Senden wartend="Wird gestartet …">Nochmals abgleichen</Senden>
            </form>
          )}
          <Link className="btn btn-ghost" href={`/notiz/${notiz.id}/erkannt`}>
            <Icon name="i-edit" />
            Sätze bearbeiten
          </Link>
        </div>
      </Screen>
    );
  }

  const proSatz = new Map(abgleich.eintraege.filter((e) => e.satzId).map((e) => [e.satzId!, e]));
  const fehlt = abgleich.eintraege.filter((e) => e.typ === "FEHLT");
  const anzahlErgaenzen = abgleich.eintraege.filter((e) => e.typ !== "RICHTIG").length;
  const seiten = [...new Set(abgleich.eintraege.map((e) => e.skriptSeite).filter((s) => s != null))].sort(
    (a, b) => a! - b!,
  );

  return (
    <Screen>
      <Kopf
        titel="Notiz vs. Skript"
        zurueck={`/notiz/${notiz.id}/erkannt`}
        rechts={seiten.length > 0 ? <span className="meta">Skript S. {seiten.join(", ")}</span> : null}
      />
      <div className="pad body">
        {notiz.saetze.map((s, i) => {
          const e = proSatz.get(s.id);
          return (
            <section key={s.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span className="label">Satz {i + 1}</span>
              {e?.typ === "ERGAENZEN" ? (
                <div className="vs">
                  <div className="card add">
                    <b>Deine Notiz: ergänzen</b>«{s.textAktuell}»
                  </div>
                  <div className="card good">
                    <b>Skript{e.skriptSeite ? `, S. ${e.skriptSeite}` : ""}</b>
                    {e.skriptZitat ? `«${e.skriptZitat}»` : e.titel}
                  </div>
                </div>
              ) : e?.typ === "RICHTIG" ? (
                <div className="line good">
                  <Icon name="i-ok" />
                  {s.textAktuell}
                </div>
              ) : (
                <div className="line">
                  <span>
                    {s.textAktuell}
                    <br />
                    <span className="meta">Neu dazugekommen, noch nicht abgeglichen.</span>
                  </span>
                </div>
              )}
            </section>
          );
        })}

        {fehlt.length > 0 && (
          <>
            <span className="label">Fehlt</span>
            {fehlt.map((e) => (
              <div key={e.id} className="line miss">
                <Icon name="i-plus" />
                <span>Im Skript wichtig, in deiner Notiz nicht: «{e.titel}»</span>
              </div>
            ))}
          </>
        )}

        {anzahlErgaenzen === 0 && (
          <div className="card soft">
            <span className="label">Stark</span>
            <p style={{ fontSize: 14 }}>Deine Notiz passt zum Skript. Du kannst sie so speichern.</p>
          </div>
        )}
      </div>
      <div className="pad foot">
        {anzahlErgaenzen > 0 ? (
          <Link className="btn" href={`/notiz/${notiz.id}/ergaenzungen`}>
            {anzahlErgaenzen} {anzahlErgaenzen === 1 ? "Ergänzung" : "Ergänzungen"} ansehen
          </Link>
        ) : (
          <form action={korrekturSpeichern.bind(null, notiz.id)}>
            <Senden>Speichern</Senden>
          </form>
        )}
      </div>
    </Screen>
  );
}
