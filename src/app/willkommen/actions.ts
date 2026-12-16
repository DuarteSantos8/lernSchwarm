"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { merkeVersuch, normalisiereCode, vergissVersuche, zuVieleVersuche } from "@/lib/codes";
import { prisma } from "@/lib/db";
import { aktuellerUser, brauchtUser } from "@/lib/session";

export type Zustand = { fehler?: string; ok?: string; werte?: Record<string, string> };

async function angemeldet() {
  const user = await aktuellerUser();
  if (!user) redirect("/login");
  return user;
}

// Schritt 1: Name und Rolle
export async function einrichtenStart(_: Zustand, fd: FormData): Promise<Zustand> {
  const user = await angemeldet();
  const name = String(fd.get("name") ?? "").trim().slice(0, 60);
  const rolle = String(fd.get("rolle") ?? "");
  if (!name) return { fehler: "Bitte gib deinen Vornamen ein.", werte: { name, rolle } };
  if (rolle !== "LERNENDE" && rolle !== "LEHRPERSON") return { fehler: "Bitte wähle aus, wer du bist.", werte: { name, rolle } };
  await prisma.user.update({ where: { id: user.id }, data: { name } });
  redirect(rolle === "LEHRPERSON" ? "/willkommen?schritt=lehrperson" : "/willkommen?schritt=klasse");
}

// Klasse + Code der Lehrperson → Mitglied. Auch aus dem Profil benutzt (ziel = "konto").
export async function klasseBeitreten(_: Zustand, fd: FormData): Promise<Zustand> {
  const user = await angemeldet();
  const klassenName = String(fd.get("klasse") ?? "").trim();
  const code = normalisiereCode(String(fd.get("code") ?? ""));
  const ziel = fd.get("ziel") === "konto" ? "konto" : "willkommen";
  const werte = { klasse: klassenName, code: String(fd.get("code") ?? "") };
  const bremse = `klasse:${user.id}`;

  if (!klassenName) return { fehler: "Bitte wähle deine Klasse.", werte };
  if (!code) return { fehler: "Bitte gib den Code von deiner Lehrperson ein.", werte };
  if (zuVieleVersuche(bremse)) return { fehler: "Zu viele Versuche. Warte ein paar Minuten.", werte };

  const alle = await prisma.klasse.findMany({ select: { id: true, name: true, code: true } });
  const klasse = alle.find((k) => k.name.toLowerCase() === klassenName.toLowerCase());
  if (!klasse) return { fehler: `Die Klasse «${klassenName}» kennen wir nicht. Wähle sie aus der Liste.`, werte };
  if (klasse.code !== code) {
    merkeVersuch(bremse);
    return { fehler: "Der Code passt nicht zu dieser Klasse. Frag deine Lehrperson nochmals.", werte };
  }
  vergissVersuche(bremse);
  await prisma.user.update({
    where: { id: user.id },
    data: { klasseId: klasse.id, ...(ziel === "willkommen" ? { eingerichtet: true, role: "LERNENDE" } : {}) },
  });
  if (ziel === "konto") {
    revalidatePath("/konto");
    return { ok: `Du bist jetzt in der Klasse ${klasse.name}.` };
  }
  redirect("/?willkommen=1");
}

// Klasse später wählen
export async function spaeter() {
  const user = await angemeldet();
  await prisma.user.update({ where: { id: user.id }, data: { eingerichtet: true, role: "LERNENDE" } });
  redirect("/?willkommen=1");
}

// Einladungscode für Lehrpersonen einlösen
export async function lehrpersonWerden(_: Zustand, fd: FormData): Promise<Zustand> {
  const user = await angemeldet();
  const code = normalisiereCode(String(fd.get("code") ?? ""));
  const kuerzel = String(fd.get("kuerzel") ?? "")
    .trim()
    .toUpperCase()
    .slice(0, 6);
  const werte = { code: String(fd.get("code") ?? ""), kuerzel };
  const bremse = `lp:${user.id}`;
  if (!code) return { fehler: "Bitte gib deinen Einladungscode ein.", werte };
  if (zuVieleVersuche(bremse)) return { fehler: "Zu viele Versuche. Warte ein paar Minuten.", werte };

  const einladung = await prisma.einladung.findUnique({ where: { code } });
  if (!einladung || einladung.eingeloestVon || einladung.ablauf < new Date()) {
    merkeVersuch(bremse);
    return { fehler: "Dieser Code gilt nicht (mehr). Frag nach einem neuen.", werte };
  }
  vergissVersuche(bremse);
  await prisma.$transaction([
    prisma.einladung.update({ where: { id: einladung.id }, data: { eingeloestVon: user.id, eingeloestAm: new Date() } }),
    prisma.user.update({
      where: { id: user.id },
      data: { role: "LEHRPERSON", kuerzel: kuerzel || null, eingerichtet: true, klasseId: null },
    }),
  ]);
  redirect("/lehrperson?willkommen=1");
}

// Profil: Klasse verlassen
export async function klasseVerlassen() {
  const user = await brauchtUser();
  await prisma.user.update({ where: { id: user.id }, data: { klasseId: null } });
  revalidatePath("/konto");
  redirect("/konto");
}
