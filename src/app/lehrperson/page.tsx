import Link from "next/link";
import { Icon, Logo } from "@/components/icons";
import { Screen } from "@/components/ui";
import { zeigeCode } from "@/lib/codes";
import { prisma } from "@/lib/db";
import { datum } from "@/lib/format";
import { brauchtUser } from "@/lib/session";
import { einladungErstellen, einladungLoeschen } from "./actions";
import { ModulForm, ModulTitelForm, SkriptForm, StundenplanForm } from "./formulare";
import { KlasseKarte, klasseInclude } from "./klasse-karte";

export const metadata = { title: "Lehrperson · LernSchwarm" };

export default async function Lehrperson({ searchParams }: PageProps<"/lehrperson">) {
  const user = await brauchtUser("LEHRPERSON");
  const { module: modulFilter } = await searchParams;
  const kuerzel = user.kuerzel;
  const alleModuleZeigen = modulFilter === "alle";

  const [meineKlassen, anzahlKlassen, alleModule, anzahlModule, einladungen] = await Promise.all([
    kuerzel
      ? prisma.klasse.findMany({
          where: { OR: [{ klassenlehrperson: kuerzel }, { module: { some: { lehrperson: kuerzel } } }] },
          include: klasseInclude,
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    prisma.klasse.count(),
    prisma.modul.findMany({
      where: alleModuleZeigen
        ? {}
        : {
            OR: [
              { skripte: { some: {} } },
              ...(kuerzel ? [{ klassen: { some: { lehrperson: kuerzel } } }] : []),
              { klassen: { none: {} } },
            ],
          },
      orderBy: { code: "asc" },
      include: {
        skripte: { orderBy: { createdAt: "desc" }, include: { _count: { select: { seiten: true } } } },
        _count: { select: { klassen: true } },
      },
    }),
    prisma.modul.count(),
    user.istAdmin
      ? prisma.einladung.findMany({ where: { eingeloestVon: null, ablauf: { gt: new Date() } }, orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
  ]);

  return (
    <Screen breit>
      <header className="pad top">
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10, marginRight: "auto" }}>
          <Logo size={30} />
          <b style={{ fontFamily: "var(--font-display)", fontSize: 19 }}>LernSchwarm</b>
          <span className="badge b-trust" style={{ alignSelf: "center" }}>
            Lehrperson
          </span>
        </span>
        <Link href="/konto" className="x" aria-label="Profil" title="Profil" style={{ marginRight: -10 }}>
          <Icon name="i-user" />
        </Link>
      </header>
      <div className="pad body" style={{ gap: 14 }}>
        <div>
          <h1 className="title">Hoi {user.name}</h1>
          <p className="meta" style={{ fontSize: 14 }}>
            Gib deinen Klassen den Beitrittscode. Lade pro Modul dein Skript als PDF hoch, der Abgleich nutzt immer das
            neueste.
          </p>
        </div>

        <span className="label" style={{ marginTop: 6 }}>
          {kuerzel ? `Meine Klassen · ${kuerzel}` : "Klassen"}
        </span>
        {kuerzel && meineKlassen.length === 0 && (
          <p className="meta">Im Stundenplan gibt es keine Klasse mit dem Kürzel {kuerzel}.</p>
        )}
        {!kuerzel && (
          <p className="meta" style={{ fontSize: 14 }}>
            Trag im <Link href="/konto" className="textlink">Profil</Link> dein Kürzel ein, dann stehen deine Klassen hier.
          </p>
        )}
        {meineKlassen.map((k) => (
          <KlasseKarte key={k.id} k={k} />
        ))}
        {anzahlKlassen > 0 && (
          <Link href="/lehrperson/klassen" className="btn btn-ghost">
            <Icon name="i-users" />
            Alle Klassen ({anzahlKlassen})
          </Link>
        )}

        <span className="label" style={{ marginTop: 10 }}>
          Module und Skripte
        </span>
        {alleModule.map((m) => (
          <section key={m.id} className="card" style={{ gap: 10 }}>
            <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className="badge b-trust">{m.code}</span>
              <span className="meta">
                {m._count.klassen} {m._count.klassen === 1 ? "Klasse" : "Klassen"}
              </span>
            </span>
            <ModulTitelForm modulId={m.id} titel={m.titel} />
            {m.skripte.length === 0 && <p className="meta">Noch kein Skript.</p>}
            {m.skripte.map((s, i) => (
              <Link key={s.id} href={`/lehrperson/skript/${s.id}`} className="line" style={{ textDecoration: "none", color: "inherit" }}>
                <Icon name="i-doc" />
                <span style={{ flex: 1 }}>
                  <b>{s.dateiname}</b>
                  <br />
                  <span className="meta">
                    {s._count.seiten} Seiten · {datum(s.createdAt)}
                  </span>
                </span>
                {i === 0 && <span className="badge b-good">aktiv</span>}
              </Link>
            ))}
            <SkriptForm modulId={m.id} />
          </section>
        ))}
        {!alleModuleZeigen && anzahlModule > alleModule.length && (
          <Link href="/lehrperson?module=alle" className="btn btn-ghost">
            Alle Module anzeigen ({anzahlModule})
          </Link>
        )}

        <ModulForm />

        {user.istAdmin && (
          <>
            <span className="label" style={{ marginTop: 10 }}>
              Admin
            </span>
            <section className="card" style={{ gap: 10 }}>
              <b>Klassen aus dem Stundenplan</b>
              <p className="meta" style={{ fontSize: 14 }}>
                BBW-Stundenplan als PDF (eine Seite pro Klasse). Neue Klassen bekommen einen Code, bestehende behalten ihn.
              </p>
              <StundenplanForm />
            </section>
            <section className="card" style={{ gap: 10 }}>
              <b>Lehrpersonen einladen</b>
              <p className="meta" style={{ fontSize: 14 }}>
                Ein Code gilt einmal und 14 Tage. Die Lehrperson gibt ihn bei der Einrichtung ein.
              </p>
              {einladungen.map((e) => (
                <span key={e.id} className="line" style={{ alignItems: "center" }}>
                  <Icon name="i-key" />
                  <span className="code" style={{ fontSize: 18, flex: 1 }}>
                    {zeigeCode(e.code)}
                  </span>
                  <span className="meta">bis {datum(e.ablauf)}</span>
                  <form action={einladungLoeschen.bind(null, e.id)}>
                    <button className="x" type="submit" aria-label="Code löschen" title="Code löschen">
                      <Icon name="i-trash" />
                    </button>
                  </form>
                </span>
              ))}
              <form action={einladungErstellen}>
                <button className="btn btn-ghost" type="submit">
                  <Icon name="i-add" />
                  Neuer Einladungscode
                </button>
              </form>
            </section>
          </>
        )}
      </div>
    </Screen>
  );
}
