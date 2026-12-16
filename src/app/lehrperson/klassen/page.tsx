import { Kopf, Screen } from "@/components/ui";
import { prisma } from "@/lib/db";
import { brauchtUser } from "@/lib/session";
import { KlasseKarte, klasseInclude } from "../klasse-karte";

export const metadata = { title: "Klassen · LernSchwarm" };

export default async function Klassen({ searchParams }: PageProps<"/lehrperson/klassen">) {
  await brauchtUser("LEHRPERSON");
  const { q } = await searchParams;
  const suche = typeof q === "string" ? q.trim() : "";
  const klassen = await prisma.klasse.findMany({
    where: suche ? { OR: [{ name: { contains: suche } }, { klassenlehrperson: { contains: suche.toUpperCase() } }] } : {},
    include: klasseInclude,
    orderBy: { name: "asc" },
  });
  return (
    <Screen breit>
      <Kopf titel="Alle Klassen" zurueck="/lehrperson" />
      <div className="pad body" style={{ gap: 12 }}>
        <form role="search" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: 8 }}>
          <input
            className="field"
            name="q"
            type="search"
            defaultValue={suche}
            placeholder="Klasse oder Kürzel, z. B. 5IA23"
            aria-label="Klasse suchen"
            autoCapitalize="off"
          />
          <button className="btn btn-ghost" type="submit" style={{ width: "auto", padding: "0 16px" }}>
            Suchen
          </button>
        </form>
        <p className="meta">{klassen.length} Klassen</p>
        {klassen.map((k) => (
          <KlasseKarte key={k.id} k={k} />
        ))}
      </div>
    </Screen>
  );
}
