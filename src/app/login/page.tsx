import { redirect } from "next/navigation";
import { Logo } from "@/components/icons";
import { Screen } from "@/components/ui";
import { aktuellerUser, startseite } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata = { title: "Anmelden · LernSchwarm" };

export default async function LoginSeite() {
  const user = await aktuellerUser();
  if (user) redirect(startseite(user.role));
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
      <LoginForm />
    </Screen>
  );
}
