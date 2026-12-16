import Link from "next/link";
import { Icon, Logo } from "@/components/icons";
import { Screen } from "@/components/ui";
import { prisma } from "@/lib/db";
import { datum } from "@/lib/format";
import { brauchtUser } from "@/lib/session";
import { abmelden } from "../login/actions";
import { ModulForm, SkriptForm } from "./formulare";

export const metadata = { title: "Lehrperson · LernSchwarm" };

export default async function Lehrperson() {
  const user = await brauchtUser("LEHRPERSON");
  const alleModule = await prisma.modul.findMany({
    orderBy: { code: "asc" },
    include: {
      skripte: { orderBy: { createdAt: "desc" }, include: { _count: { select: { seiten: true } } } },
    },
  });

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
        <form action={abmelden}>
          <button className="x" aria-label="Abmelden" title="Abmelden" style={{ marginRight: -10 }}>
            <Icon name="i-out" />
          </button>
        </form>
      </header>
      <div className="pad body" style={{ gap: 14 }}>
        <div>
          <h1 className="title">Module und Skripte</h1>
          <p className="meta" style={{ fontSize: 14 }}>
            Angemeldet als {user.name}. Lade pro Modul dein Skript als PDF hoch. Der Abgleich nutzt immer das neueste
            Skript.
          </p>
        </div>

        {alleModule.map((m) => (
          <section key={m.id} className="card" style={{ gap: 10 }}>
            <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className="badge b-trust">{m.code}</span>
              <b style={{ fontSize: 16 }}>{m.titel}</b>
            </span>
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

        <ModulForm />
      </div>
    </Screen>
  );
}
