"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { loescheDatei } from "@/lib/dateien";
import { prisma } from "@/lib/db";
import { hashPasswort } from "@/lib/passwort";
import { brauchtUser, loescheSession } from "@/lib/session";

export type Zustand = { fehler?: string; ok?: string };

export async function nameAendern(_: Zustand, fd: FormData): Promise<Zustand> {
  const user = await brauchtUser();
  const name = String(fd.get("name") ?? "").trim().slice(0, 60);
  if (!name) return { fehler: "Der Name darf nicht leer sein." };
  await prisma.user.update({ where: { id: user.id }, data: { name } });
  revalidatePath("/konto");
  return { ok: "Gespeichert." };
}

export async function kuerzelAendern(_: Zustand, fd: FormData): Promise<Zustand> {
  const user = await brauchtUser("LEHRPERSON");
  const kuerzel = String(fd.get("kuerzel") ?? "").trim().toUpperCase().slice(0, 6);
  await prisma.user.update({ where: { id: user.id }, data: { kuerzel: kuerzel || null } });
  revalidatePath("/konto");
  revalidatePath("/lehrperson");
  return { ok: "Gespeichert." };
}

// Passwort setzen (auch für Konten, die bisher nur Google/Apple hatten)
export async function passwortSetzen(_: Zustand, fd: FormData): Promise<Zustand> {
  const user = await brauchtUser();
  const pw = String(fd.get("passwort") ?? "");
  if (pw.length < 8) return { fehler: "Das Passwort braucht mindestens 8 Zeichen." };
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPasswort(pw) } });
  return { ok: "Passwort gespeichert." };
}

export async function anbieterTrennen(kontoId: string) {
  const user = await brauchtUser();
  const ich = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, include: { konten: true } });
  // Letzte Anmeldemöglichkeit nicht entfernen
  if (!ich.passwordHash && ich.konten.length <= 1) redirect("/konto?fehler=letzte");
  await prisma.konto.deleteMany({ where: { id: kontoId, userId: user.id } });
  revalidatePath("/konto");
  redirect("/konto");
}

// Konto und alle Notizen inkl. Fotos löschen
export async function kontoLoeschen(fd: FormData) {
  const user = await brauchtUser();
  if (fd.get("sicher") !== "ja") redirect("/konto?fehler=bestaetigen");
  if (user.istAdmin && (await prisma.user.count({ where: { istAdmin: true } })) <= 1) {
    redirect("/konto?fehler=admin");
  }
  const notizen = await prisma.notiz.findMany({ where: { userId: user.id }, select: { fotoPfad: true } });
  await prisma.user.delete({ where: { id: user.id } });
  for (const n of notizen) await loescheDatei(n.fotoPfad);
  await loescheSession();
  redirect("/login");
}
