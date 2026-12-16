import Link from "next/link";
import { redirect } from "next/navigation";
import { AnbieterKnoepfe } from "@/components/anbieter-knoepfe";
import { Logo } from "@/components/icons";
import { Hinweis, Screen } from "@/components/ui";
import { ANMELDE_FEHLER } from "@/lib/anmeldung";
import { aktiveAnbieter } from "@/lib/oauth";
import { aktuellerUser, startseite } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata = { title: "Anmelden · LernSchwarm" };

export default async function LoginSeite({ searchParams }: PageProps<"/login">) {
  const user = await aktuellerUser();
  if (user) redirect(startseite(user));
  const { fehler } = await searchParams;
  const text = typeof fehler === "string" ? ANMELDE_FEHLER[fehler] : undefined;
  const anbieter = aktiveAnbieter();
  return (
    <Screen>
      <div className="pad" style={{ paddingTop: 56, display: "flex", flexDirection: "column", gap: 10 }}>
        <Logo size={48} />
        <h1 className="title" style={{ fontSize: 30 }}>
          LernSchwarm
        </h1>
        <p className="meta" style={{ fontSize: 15 }}>
          Notiz fotografieren, mit dem Skript abgleichen, selbst ergänzen.
        </p>
      </div>
      <div className="pad body" style={{ gap: 12, flex: "none", paddingBottom: 0 }}>
        {text && <Hinweis>{text}</Hinweis>}
        {anbieter.length > 0 && (
          <>
            <AnbieterKnoepfe anbieter={anbieter} />
            <div className="oder">oder mit E-Mail</div>
          </>
        )}
      </div>
      <LoginForm />
      <p className="pad meta" style={{ textAlign: "center", fontSize: 14 }}>
        Noch kein Konto?{" "}
        <Link href="/registrieren" className="textlink">
          Registrieren
        </Link>
      </p>
    </Screen>
  );
}
