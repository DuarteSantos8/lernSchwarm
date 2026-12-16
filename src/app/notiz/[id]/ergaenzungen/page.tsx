import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { SkriptText } from "@/components/skript-text";
import { Kopf, Screen } from "@/components/ui";
import { prisma } from "@/lib/db";
import { brauchtUser } from "@/lib/session";
import { ladeNotiz } from "@/lib/verarbeitung";

export const metadata = { title: "Ergänzungen · LernSchwarm" };

export default async function Ergaenzungen({ params, searchParams }: PageProps<"/notiz/[id]/ergaenzungen">) {
  const { id } = await params;
  const { stelle } = await searchParams;
  const user = await brauchtUser("LERNENDE");
  const notiz = await ladeNotiz(id, user.id);
  const abgleich = notiz.abgleiche[0];
  if (!abgleich || notiz.laeuft) redirect(`/notiz/${notiz.id}/abgleich`);

  const position = new Map(notiz.saetze.map((s, i) => [s.id, i]));
  const eintraege = abgleich.eintraege
    .filter((e) => e.typ !== "RICHTIG")
    .filter((e) => e.typ === "FEHLT" || position.has(e.satzId ?? ""))
    // Erst die Sätze in Reihenfolge, dann was fehlt
    .sort((a, b) => (position.get(a.satzId ?? "") ?? 999) - (position.get(b.satzId ?? "") ?? 999));

  // Bottom Sheet «Stelle im Skript»
  const offen = typeof stelle === "string" ? eintraege.find((e) => e.id === stelle) : undefined;
  const seite =
    offen?.skriptSeite != null && abgleich.skriptId
      ? await prisma.skriptSeite.findFirst({
          where: { skriptId: abgleich.skriptId, seite: offen.skriptSeite },
          include: { skript: { include: { modul: true } } },
        })
      : null;

  const basis = `/notiz/${notiz.id}/ergaenzungen`;
  const n = eintraege.length;

  return (
    <Screen>
      <Kopf titel={`${n} ${n === 1 ? "Ergänzung" : "Ergänzungen"}`} zurueck={`/notiz/${notiz.id}/abgleich`} />
      <div className="pad body">
        <div className="private">
          <Icon name="i-lock" />
          Nur für dich. Niemand aus der Klasse sieht das.
        </div>
        {eintraege.map((e) => {
          const satz = e.satzId ? notiz.saetze.find((s) => s.id === e.satzId) : null;
          return (
            <div key={e.id} className="hintcard">
              <b>Ergänzen: {e.titel}</b>
              {satz && <p style={{ color: "var(--ink)" }}>Deine Notiz: «{satz.textAktuell}»</p>}
              <p>{e.erklaerung}</p>
              {e.skriptSeite != null ? (
                <Link href={`${basis}?stelle=${e.id}`} scroll={false} className="link">
                  <Icon name="i-doc" className="ico-m" />
                  Stelle im Skript zeigen (S. {e.skriptSeite})
                </Link>
              ) : (
                <p className="meta">Die genaue Stelle im Skript haben wir nicht gefunden.</p>
              )}
            </div>
          );
        })}
      </div>
      <div className="pad foot">
        <Link className="btn" href={`/notiz/${notiz.id}/korrigieren`}>
          <Icon name="i-edit" />
          Notiz korrigieren
        </Link>
      </div>

      {offen && seite && (
        <div className="sheet-bg">
          <Link href={basis} scroll={false} aria-label="Schliessen" style={{ position: "absolute", inset: 0 }} />
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Stelle im Skript" style={{ position: "relative" }}>
            <div className="griff" />
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="meta" style={{ marginRight: "auto" }}>
                Skript {seite.skript.modul.code}, S. {seite.seite}
              </span>
              <span className="badge b-trust">Lehrperson</span>
              <Link href={basis} scroll={false} className="x" aria-label="Schliessen" style={{ marginRight: -10 }}>
                <Icon name="i-x" />
              </Link>
            </div>
            <b style={{ color: "var(--honey-deep)" }}>{offen.titel}</b>
            <SkriptText text={seite.text} zitat={offen.skriptZitat} />
            <Link className="btn btn-ghost" href={basis} scroll={false}>
              Zurück zu den Ergänzungen
            </Link>
          </div>
        </div>
      )}
    </Screen>
  );
}
