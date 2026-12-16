"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { hashPasswort, pruefePasswort } from "@/lib/passwort";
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
  const ok = user?.passwordHash ? await pruefePasswort(passwort, user.passwordHash) : false;
  if (!user || !ok) {
    versuche.set(email, [...liste, jetzt]);
    return { fehler: "E-Mail oder Passwort stimmt nicht.", email };
  }
  versuche.delete(email);
  await setzeSession(user.id);
  redirect(startseite(user));
}

export type RegistrierZustand = { fehler?: string; email?: string; name?: string };

// Neues Konto mit E-Mail und Passwort → danach Einrichtung (/willkommen)
export async function registrieren(_: RegistrierZustand, fd: FormData): Promise<RegistrierZustand> {
  const name = String(fd.get("name") ?? "").trim().slice(0, 60);
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const passwort = String(fd.get("passwort") ?? "");
  const zurueck = (fehler: string) => ({ fehler, email, name });
  if (!name) return zurueck("Bitte gib deinen Vornamen ein.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return zurueck("Diese E-Mail sieht nicht richtig aus.");
  if (passwort.length < 8) return zurueck("Das Passwort braucht mindestens 8 Zeichen.");
  if (await prisma.user.findUnique({ where: { email } })) {
    return zurueck("Mit dieser E-Mail gibt es schon ein Konto. Melde dich an.");
  }
  const user = await prisma.user.create({
    data: { name, email, passwordHash: await hashPasswort(passwort), eingerichtet: false },
  });
  await setzeSession(user.id);
  redirect("/willkommen");
}

export async function abmelden() {
  await loescheSession();
  redirect("/login");
}
