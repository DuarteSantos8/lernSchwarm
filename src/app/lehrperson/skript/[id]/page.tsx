import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Senden } from "@/components/senden";
import { SkriptText } from "@/components/skript-text";
import { Kopf, Screen } from "@/components/ui";
import { prisma } from "@/lib/db";
import { brauchtUser } from "@/lib/session";
import { skriptLoeschen } from "../../actions";

export const metadata = { title: "Skript · LernSchwarm" };

export default async function SkriptVorschau({ params, searchParams }: PageProps<"/lehrperson/skript/[id]">) {
  await brauchtUser("LEHRPERSON");
  const { id } = await params;
  const { neu } = await searchParams;
  const skript = await prisma.skript.findUnique({
    where: { id },
    include: { modul: true, seiten: { orderBy: { seite: "asc" } } },
  });
  if (!skript) notFound();

  return (
    <Screen breit>
      <Kopf titel={`Skript ${skript.modul.code}`} zurueck="/lehrperson" />
      <div className="pad body">
        {neu && (
          <div className="line good">
            <Icon name="i-ok" />
            Hochgeladen. {skript.seiten.length} Seiten mit Text gefunden.
          </div>
        )}
        <p className="meta">
          {skript.dateiname} · {skript.seiten.length} Seiten mit Text
          {skript.pdfPfad && (
            <>
              {" · "}
              <a href={`/api/datei/skript/${skript.id}`} target="_blank" rel="noreferrer" className="link" style={{ padding: 0 }}>
                PDF öffnen
              </a>
            </>
          )}
        </p>
        {skript.seiten.map((s) => (
          <section key={s.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span className="label">Seite {s.seite}</span>
            <SkriptText text={s.text} />
          </section>
        ))}
        <form action={skriptLoeschen.bind(null, skript.id)} style={{ marginTop: 12 }}>
          <Senden className="link" wartend="Wird gelöscht …">
            <Icon name="i-trash" className="ico-m" />
            Skript löschen
          </Senden>
        </form>
      </div>
    </Screen>
  );
}
