import Link from "next/link";
import { redirect } from "next/navigation";
import { AnbieterKnoepfe } from "@/components/anbieter-knoepfe";
import { Kopf, Screen } from "@/components/ui";
import { aktiveAnbieter } from "@/lib/oauth";
import { aktuellerUser, startseite } from "@/lib/session";
import { RegistrierForm } from "./registrier-form";

export const metadata = { title: "Registrieren · LernSchwarm" };

export default async function Registrieren() {
  const user = await aktuellerUser();
  if (user) redirect(startseite(user));
  const anbieter = aktiveAnbieter();
  return (
    <Screen>
      <Kopf titel="Konto erstellen" zurueck="/login" />
      <div className="pad body" style={{ gap: 12, flex: "none", paddingBottom: 0 }}>
        <p className="meta" style={{ fontSize: 15 }}>
          Danach wählst du deine Klasse. Den Code dafür bekommst du von deiner Lehrperson.
        </p>
        {anbieter.length > 0 && (
          <>
            <AnbieterKnoepfe anbieter={anbieter} />
            <div className="oder">oder mit E-Mail</div>
          </>
        )}
      </div>
      <RegistrierForm />
      <p className="pad meta" style={{ textAlign: "center", fontSize: 14 }}>
        Schon ein Konto?{" "}
        <Link href="/login" className="textlink">
          Anmelden
        </Link>
      </p>
    </Screen>
  );
}
