import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Senden } from "@/components/senden";
import { Kopf, Screen } from "@/components/ui";
import { brauchtUser } from "@/lib/session";
import { ladeNotiz } from "@/lib/verarbeitung";
import { korrekturSpeichern } from "@/app/notiz/actions";

export const metadata = { title: "Notiz korrigieren · LernSchwarm" };

export default async function Korrigieren({ params }: PageProps<"/notiz/[id]/korrigieren">) {
  const { id } = await params;
  const user = await brauchtUser("LERNENDE");
  const notiz = await ladeNotiz(id, user.id);
  const abgleich = notiz.abgleiche[0];
  if (!abgleich || notiz.laeuft) redirect(`/notiz/${notiz.id}/abgleich`);

  const proSatz = new Map(abgleich.eintraege.filter((e) => e.satzId).map((e) => [e.satzId!, e]));
  const fehlt = abgleich.eintraege.filter((e) => e.typ === "FEHLT");

  return (
    <Screen>
      <Kopf titel="Notiz korrigieren" zurueck={`/notiz/${notiz.id}/ergaenzungen`} />
      <form action={korrekturSpeichern.bind(null, notiz.id)} style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div className="pad body">
          <p className="meta" style={{ fontSize: 14 }}>
            Schreib es in deinen eigenen Worten. So bleibt es besser hängen.
          </p>
          {notiz.saetze.map((s, i) => {
            const e = proSatz.get(s.id);
            if (e?.typ === "RICHTIG") {
              return (
                <div key={s.id} className="line good">
                  <input type="hidden" name={`satz:${s.id}`} value={s.textAktuell} />
                  <Icon name="i-ok" />
                  {s.textAktuell}
                </div>
              );
            }
            return (
              <div key={s.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label className="fieldlabel" htmlFor={`f-${s.id}`}>
                  Satz {i + 1}
                  {e ? <span style={{ color: "var(--honey-deep)" }}>: {e.titel}</span> : null}
                </label>
                <textarea
                  id={`f-${s.id}`}
                  name={`satz:${s.id}`}
                  className={`field${e ? " add" : ""}`}
                  rows={3}
                  defaultValue={s.textAktuell}
                />
              </div>
            );
          })}
          {fehlt.map((e) => (
            <div key={e.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label className="fieldlabel" htmlFor={`f-${e.id}`}>
                Neu: {e.titel}
              </label>
              <textarea
                id={`f-${e.id}`}
                name={`neu:${e.id}`}
                className="field add"
                rows={3}
                placeholder="In eigenen Worten …"
              />
            </div>
          ))}
          <p className="meta">Leere Felder werden nicht gespeichert.</p>
        </div>
        <div className="pad foot">
          <Senden wartend="Wird gespeichert …">Speichern</Senden>
        </div>
      </form>
    </Screen>
  );
}
