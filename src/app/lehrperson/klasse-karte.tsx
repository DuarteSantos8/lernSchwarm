import { Icon } from "@/components/icons";
import { zeigeCode } from "@/lib/codes";
import { klassenCodeNeu } from "./actions";

export type KlasseFuerKarte = {
  id: string;
  name: string;
  code: string;
  tage: string;
  klassenlehrperson: string | null;
  mitglieder: { id: string; name: string }[];
  module: { modul: { code: string } }[];
};

export function KlasseKarte({ k }: { k: KlasseFuerKarte }) {
  return (
    <section className="card" style={{ gap: 8 }}>
      <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Icon name="i-users" />
        <b style={{ fontSize: 17 }}>{k.name}</b>
        <span className="meta" style={{ marginLeft: "auto" }}>
          {k.mitglieder.length} {k.mitglieder.length === 1 ? "Mitglied" : "Mitglieder"}
        </span>
      </span>
      <span className="meta" style={{ fontSize: 13 }}>
        {[k.tage, k.klassenlehrperson && `KL ${k.klassenlehrperson}`, k.module.map((m) => m.modul.code).join(", ")]
          .filter(Boolean)
          .join(" · ")}
      </span>
      <span style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span className="meta" style={{ fontSize: 13 }}>
          Beitrittscode
        </span>
        <span className="code">{zeigeCode(k.code)}</span>
        <form action={klassenCodeNeu.bind(null, k.id)} style={{ marginLeft: "auto" }}>
          <button className="textlink" type="submit" style={{ fontSize: 14 }}>
            Neuer Code
          </button>
        </form>
      </span>
      {k.mitglieder.length > 0 && (
        <details>
          <summary className="meta" style={{ cursor: "pointer", fontSize: 13 }}>
            Mitglieder anzeigen
          </summary>
          <p style={{ fontSize: 14, marginTop: 6 }}>{k.mitglieder.map((m) => m.name).join(", ")}</p>
        </details>
      )}
    </section>
  );
}

export const klasseInclude = {
  mitglieder: { select: { id: true, name: true }, orderBy: { name: "asc" as const } },
  module: { select: { modul: { select: { code: true } } }, orderBy: { modul: { code: "asc" as const } } },
};
