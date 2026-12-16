import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/icons";
import { Screen } from "@/components/ui";
import { prisma } from "@/lib/db";
import { aktuellerUser, startseite } from "@/lib/session";
import { abmelden } from "../login/actions";
import { spaeter } from "./actions";
import { KlassenForm, LehrpersonForm, StartForm } from "./formulare";

export const metadata = { title: "Willkommen · LernSchwarm" };

export default async function Willkommen({ searchParams }: PageProps<"/willkommen">) {
  const user = await aktuellerUser();
  if (!user) redirect("/login");
  if (user.eingerichtet) redirect(startseite(user));
  const { schritt } = await searchParams;

  const kopf = (nr: number, titel: string, text: string) => (
    <div className="pad" style={{ paddingTop: 28, display: "flex", flexDirection: "column", gap: 12 }}>
      <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Logo size={32} />
        <span className="schritte" style={{ flex: 1 }} aria-label={`Schritt ${nr} von 2`}>
          <span className="an" />
          <span className={nr >= 2 ? "an" : ""} />
        </span>
      </span>
      <h1 className="title" style={{ fontSize: 26 }}>
        {titel}
      </h1>
      <p className="meta" style={{ fontSize: 15 }}>
        {text}
      </p>
    </div>
  );

  if (schritt === "klasse") {
    const klassen = await prisma.klasse.findMany({ select: { name: true }, orderBy: { name: "asc" } });
    return (
      <Screen>
        {kopf(2, "In welcher Klasse bist du?", "Wähl deine Klasse und gib den Code ein, den du von deiner Lehrperson bekommen hast.")}
        <KlassenForm klassen={klassen.map((k) => k.name)} ziel="willkommen" />
        <form action={spaeter} className="pad" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <button className="btn btn-ghost" type="submit">
            Später
          </button>
          <p className="meta" style={{ textAlign: "center" }}>
            Du kannst die Klasse jederzeit im Profil wählen.
          </p>
        </form>
        <p className="pad" style={{ textAlign: "center" }}>
          <Link href="/willkommen" className="textlink">
            Zurück
          </Link>
        </p>
      </Screen>
    );
  }

  if (schritt === "lehrperson") {
    return (
      <Screen>
        {kopf(2, "Lehrperson freischalten", "Gib den Einladungscode ein, den du bekommen hast. Mit deinem Kürzel siehst du gleich deine Klassen.")}
        <LehrpersonForm />
        <p className="pad" style={{ textAlign: "center" }}>
          <Link href="/willkommen" className="textlink">
            Zurück
          </Link>
        </p>
      </Screen>
    );
  }

  return (
    <Screen>
      {kopf(1, "Willkommen bei LernSchwarm", "Zwei kurze Fragen, dann kann es losgehen.")}
      <StartForm name={user.name} />
      <form action={abmelden} className="pad" style={{ textAlign: "center" }}>
        <button className="textlink" type="submit">
          Abmelden
        </button>
      </form>
    </Screen>
  );
}
