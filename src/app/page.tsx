import Link from "next/link";
import { Icon, Logo } from "@/components/icons";
import { Screen } from "@/components/ui";
import { prisma } from "@/lib/db";
import { MOCK_AI } from "@/lib/env";
import { datum, notizZiel, statusBadge } from "@/lib/format";
import { brauchtUser } from "@/lib/session";

type ModulKarte = { id: string; code: string; titel: string; skripte: number; info?: string };

export default async function Start() {
  const user = await brauchtUser("LERNENDE");
  const klasse = user.klasseId
    ? await prisma.klasse.findUnique({
        where: { id: user.klasseId },
        include: { module: { include: { modul: { include: { _count: { select: { skripte: true } } } } } } },
      })
    : null;
  // Mit Klasse: deren Module aus dem Stundenplan. Ohne Klasse: alle Module, für die es ein Skript gibt.
  const [ohneKlasse, notizen] = await Promise.all([
    klasse
      ? Promise.resolve([])
      : prisma.modul.findMany({
          where: { skripte: { some: {} } },
          orderBy: { code: "asc" },
          include: { _count: { select: { skripte: true } } },
        }),
    prisma.notiz.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { modul: true, saetze: { orderBy: { position: "asc" }, take: 1 } },
    }),
  ]);
  const alleModule: ModulKarte[] = klasse
    ? klasse.module
        .map((km) => ({
          id: km.modul.id,
          code: km.modul.code,
          titel: km.modul.titel,
          skripte: km.modul._count.skripte,
          info: [klasse.tage, km.lehrperson, km.zimmer && `Zimmer ${km.zimmer}`].filter(Boolean).join(" · "),
        }))
        .sort((a, b) => b.skripte - a.skripte || a.code.localeCompare(b.code))
    : ohneKlasse.map((m) => ({ id: m.id, code: m.code, titel: m.titel, skripte: m._count.skripte }));

  return (
    <Screen>
      <header className="pad top">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10, marginRight: "auto" }}>
          <Logo size={30} />
          <b style={{ fontFamily: "var(--font-display)", fontSize: 19 }}>LernSchwarm</b>
        </span>
        <Link href="/konto" className="x" aria-label="Profil" title="Profil" style={{ marginRight: -10 }}>
          <Icon name="i-user" />
        </Link>
      </header>

      <div className="pad body" style={{ gap: 14 }}>
        <div>
          <h1 className="title">Hoi {user.name}</h1>
          <p className="meta" style={{ fontSize: 14 }}>
            Schreib nach der Lektion auf, was du dir gemerkt hast, und fotografier es.
          </p>
        </div>

        {MOCK_AI && (
          <div className="private">
            <Icon name="i-info" />
            Demo-Modus: Die KI ist aus, es kommen feste Beispiel-Antworten.
          </div>
        )}

        {!klasse && (
          <Link href="/konto" className="card soft" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Icon name="i-users" />
            <span style={{ flex: 1, fontSize: 14 }}>
              <b>Tritt deiner Klasse bei</b>
              <br />
              <span className="meta" style={{ fontSize: 13 }}>
                Mit dem Code deiner Lehrperson siehst du die Module deiner Klasse.
              </span>
            </span>
            <span className="textlink">Code eingeben</span>
          </Link>
        )}

        <span className="label" style={{ marginTop: 6 }}>
          {klasse ? `Module · ${klasse.name}` : "Module"}
        </span>
        {alleModule.length === 0 && <p className="meta">Noch keine Module. Deine Lehrperson legt sie an.</p>}
        {alleModule.map((m) => (
          <div key={m.id} className="card">
            <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className="badge b-trust">{m.code}</span>
              {m.info && <span className="meta">{m.info}</span>}
            </span>
            {m.titel && <b style={{ fontSize: 16 }}>{m.titel}</b>}
            {m.skripte === 0 ? (
              <p className="meta">Skript fehlt noch. Abgleichen geht erst, wenn deine Lehrperson es hochlädt.</p>
            ) : null}
            <Link href={`/notiz/neu?modul=${m.id}`} className="btn" style={{ marginTop: 6 }}>
              <Icon name="i-cam" />
              Neue Notiz
            </Link>
          </div>
        ))}

        <span className="label" style={{ marginTop: 10 }}>
          Meine Notizen
        </span>
        {notizen.length === 0 && (
          <div className="card soft">
            <p style={{ fontSize: 14 }}>Noch keine Notizen. Deine erste kommt nach der nächsten Lektion.</p>
          </div>
        )}
        {notizen.map((n) => {
          const b = statusBadge(n);
          return (
            <Link key={n.id} href={notizZiel(n)} className="card">
              <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <b>{n.modul.code}</b>
                <span className="meta">{datum(n.createdAt)}</span>
                <span className={`badge ${b.klasse}`} style={{ marginLeft: "auto" }}>
                  {b.text}
                </span>
              </span>
              <span className="meta" style={{ fontSize: 14, color: "var(--ink)" }}>
                {n.saetze[0]?.textAktuell ?? "Foto wird gelesen …"}
              </span>
            </Link>
          );
        })}
      </div>
    </Screen>
  );
}
