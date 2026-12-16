"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { pruefePasswort } from "@/lib/passwort";
import { loescheSession, setzeSession, startseite } from "@/lib/session";

export type LoginZustand = { fehler?: string; email?: string };

// Einfacher Schutz gegen Durchprobieren: max. 10 Versuche pro E-Mail in 10 Minuten
const versuche = new Map<string, number[]>();

export async function anmelden(_: LoginZustand, fd: FormData): Promise<LoginZustand> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const passwort = String(fd.get("passwort") ?? "");
  if (!email || !passwort) return { fehler: "Bitte E-Mail und Passwort eingeben.", email };

  const jetzt = Date.now();
  const liste = (versuche.get(email) ?? []).filter((t) => jetzt - t < 10 * 60 * 1000);
  if (liste.length >= 10) return { fehler: "Zu viele Versuche. Warte ein paar Minuten.", email };

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user ? await pruefePasswort(passwort, user.passwordHash) : false;
  if (!user || !ok) {
    versuche.set(email, [...liste, jetzt]);
    return { fehler: "E-Mail oder Passwort stimmt nicht.", email };
  }
  versuche.delete(email);
  await setzeSession(user.id);
  redirect(startseite(user.role));
}

export async function abmelden() {
  await loescheSession();
  redirect("/login");
}
