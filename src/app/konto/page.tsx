import { AnbieterKnoepfe } from "@/components/anbieter-knoepfe";
import { AppleLogo, GoogleLogo, Icon } from "@/components/icons";
import { Hinweis, Kopf, Screen } from "@/components/ui";
import { ANMELDE_FEHLER } from "@/lib/anmeldung";
import { prisma } from "@/lib/db";
import { aktiveAnbieter, ANBIETER_NAME, istAnbieter } from "@/lib/oauth";
import { brauchtUser, startseite } from "@/lib/session";
import { abmelden } from "../login/actions";
import { klasseVerlassen } from "../willkommen/actions";
import { KlassenForm } from "../willkommen/formulare";
import { anbieterTrennen, kontoLoeschen } from "./actions";
import { KuerzelForm, NameForm, PasswortForm } from "./formulare";

export const metadata = { title: "Profil · LernSchwarm" };

const KONTO_FEHLER: Record<string, string> = {
  ...ANMELDE_FEHLER,
  letzte: "Das ist deine einzige Anmeldung. Leg zuerst ein Passwort fest.",
  bestaetigen: "Bitte bestätige, dass du wirklich alles löschen willst.",
  admin: "Du bist die einzige Admin-Person. Das Konto kann nicht gelöscht werden.",
};

export default async function Konto({ searchParams }: PageProps<"/konto">) {
  const user = await brauchtUser();
  const { fehler, verbunden } = await searchParams;
  const ich = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    include: { konten: true, klasse: true },
  });
  const lernend = ich.role === "LERNENDE";
  const klassen = lernend && !ich.klasse ? await prisma.klasse.findMany({ select: { name: true }, orderBy: { name: "asc" } }) : [];
  const verbundenMit = new Set(ich.konten.map((k) => k.anbieter));
  const nochOffen = aktiveAnbieter().filter((a) => !verbundenMit.has(a));
  const fehlerText = typeof fehler === "string" ? KONTO_FEHLER[fehler] : undefined;

  return (
    <Screen>
      <Kopf titel="Profil" zurueck={startseite(ich)} />
      <div className="pad body" style={{ gap: 14 }}>
        {fehlerText && <Hinweis>{fehlerText}</Hinweis>}
        {verbunden && <p className="ok">Verbunden. Du kannst dich jetzt auch so anmelden.</p>}

        <section className="card" style={{ gap: 10 }}>
          <NameForm name={ich.name} />
          {ich.role === "LEHRPERSON" && <KuerzelForm kuerzel={ich.kuerzel ?? ""} />}
          <p className="meta" style={{ fontSize: 14 }}>
            {ich.email.endsWith(".invalid") ? "Keine E-Mail hinterlegt" : ich.email}
            {ich.role === "LEHRPERSON" && ` · Lehrperson${ich.kuerzel ? ` (${ich.kuerzel})` : ""}`}
            {ich.istAdmin && " · Admin"}
          </p>
        </section>

        {lernend && (
          <>
            <span className="label">Klasse</span>
            {ich.klasse ? (
              <section className="card" style={{ gap: 10 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Icon name="i-users" />
                  <b style={{ fontSize: 17 }}>{ich.klasse.name}</b>
                  <span className="meta">{ich.klasse.schule}</span>
                </span>
                <form action={klasseVerlassen}>
                  <button className="btn btn-ghost" type="submit">
                    Klasse verlassen
                  </button>
                </form>
              </section>
            ) : (
              <section className="card soft" style={{ gap: 0, padding: "12px 0" }}>
                <p className="pad" style={{ fontSize: 14 }}>
                  Du bist noch in keiner Klasse. Den Code bekommst du von deiner Lehrperson.
                </p>
                <KlassenForm klassen={klassen.map((k) => k.name)} ziel="konto" />
              </section>
            )}
          </>
        )}

        <span className="label">Anmeldung</span>
        <section className="card" style={{ gap: 10 }}>
          {ich.konten.length === 0 && !ich.passwordHash && <p className="meta">Keine Anmeldung hinterlegt.</p>}
          {ich.passwordHash && (
            <span className="line">
              <Icon name="i-lock" />
              <span style={{ flex: 1 }}>E-Mail und Passwort</span>
            </span>
          )}
          {ich.konten.map((k) => (
            <span key={k.id} className="line" style={{ alignItems: "center" }}>
              <span style={{ width: 20, display: "inline-flex" }}>{k.anbieter === "apple" ? <AppleLogo /> : <GoogleLogo />}</span>
              <span style={{ flex: 1 }}>
                {istAnbieter(k.anbieter) ? ANBIETER_NAME[k.anbieter] : k.anbieter}
                {k.email && <span className="meta"> · {k.email}</span>}
              </span>
              <form action={anbieterTrennen.bind(null, k.id)}>
                <button className="textlink" type="submit" style={{ padding: 0, fontSize: 14 }}>
                  Trennen
                </button>
              </form>
            </span>
          ))}
          {nochOffen.length > 0 && <AnbieterKnoepfe anbieter={nochOffen} verbinden />}
          <PasswortForm hatPasswort={!!ich.passwordHash} />
        </section>

        <form action={abmelden}>
          <button className="btn btn-ghost" type="submit">
            <Icon name="i-out" />
            Abmelden
          </button>
        </form>

        <details className="card soft">
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>Konto löschen</summary>
          <form action={kontoLoeschen} style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 10 }}>
            <p style={{ fontSize: 14 }}>Dein Konto, alle Notizen und Fotos werden endgültig gelöscht.</p>
            <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14 }}>
              <input type="checkbox" name="sicher" value="ja" required /> Ja, alles löschen
            </label>
            <button className="btn btn-ghost" type="submit">
              <Icon name="i-trash" />
              Konto endgültig löschen
            </button>
          </form>
        </details>
      </div>
    </Screen>
  );
}
