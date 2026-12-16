"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { loescheDatei, speicherePdf } from "@/lib/dateien";
import { pdfSeiten } from "@/lib/pdf";
import { neuerCode } from "@/lib/codes";
import { brauchtAdmin, brauchtUser } from "@/lib/session";
import { freierCode, importiereKlassen, parseStundenplan, stundenplanSeiten } from "@/lib/stundenplan";

export type FormZustand = { fehler?: string; ok?: string };

const MAX_PDF = 20 * 1024 * 1024;

export async function modulAnlegen(_: FormZustand, fd: FormData): Promise<FormZustand> {
  await brauchtUser("LEHRPERSON");
  const code = String(fd.get("code") ?? "").trim().toUpperCase().slice(0, 20);
  const titel = String(fd.get("titel") ?? "").trim().slice(0, 200);
  if (!code || !titel) return { fehler: "Bitte Code und Titel eingeben." };
  if (await prisma.modul.findUnique({ where: { code } })) return { fehler: `Modul ${code} gibt es schon.` };
  await prisma.modul.create({ data: { code, titel } });
  revalidatePath("/lehrperson");
  return { ok: `Modul ${code} ist angelegt.` };
}

// PDF hochladen → Text pro Seite auslesen → SkriptSeite-Einträge
export async function skriptHochladen(modulId: string, _: FormZustand, fd: FormData): Promise<FormZustand> {
  await brauchtUser("LEHRPERSON");
  const modul = await prisma.modul.findUnique({ where: { id: modulId } });
  if (!modul) return { fehler: "Dieses Modul gibt es nicht." };
  const datei = fd.get("pdf");
  if (!(datei instanceof File) || datei.size === 0) return { fehler: "Bitte ein PDF auswählen." };
  if (datei.size > MAX_PDF) return { fehler: "Das PDF ist zu gross (max. 20 MB)." };

  const daten = new Uint8Array(await datei.arrayBuffer());
  if (Buffer.from(daten.subarray(0, 5)).toString() !== "%PDF-") return { fehler: "Das ist kein PDF." };

  let seiten: { seite: number; text: string }[];
  try {
    seiten = await pdfSeiten(daten.slice());
  } catch (e) {
    console.error("[pdf]", e);
    return { fehler: "Das PDF konnte nicht gelesen werden." };
  }
  if (seiten.length === 0) {
    return { fehler: "Im PDF ist kein Text. Gescannte PDFs ohne Texterkennung gehen leider nicht." };
  }

  const pdfPfad = await speicherePdf(Buffer.from(daten));
  const skript = await prisma.skript.create({
    data: {
      modulId,
      dateiname: datei.name.slice(0, 200) || "skript.pdf",
      pdfPfad,
      seiten: { create: seiten },
    },
  });
  redirect(`/lehrperson/skript/${skript.id}?neu=1`);
}

export async function skriptLoeschen(skriptId: string) {
  await brauchtUser("LEHRPERSON");
  const skript = await prisma.skript.delete({ where: { id: skriptId } });
  await loescheDatei(skript.pdfPfad);
  redirect("/lehrperson");
}

// ---------- Klassen, Codes, Stundenplan, Einladungen ----------

export async function klassenCodeNeu(klasseId: string) {
  await brauchtUser("LEHRPERSON");
  await prisma.klasse.update({ where: { id: klasseId }, data: { code: await freierCode(prisma) } });
  revalidatePath("/lehrperson", "layout");
}

export async function modulTitel(modulId: string, _: FormZustand, fd: FormData): Promise<FormZustand> {
  await brauchtUser("LEHRPERSON");
  const titel = String(fd.get("titel") ?? "").trim().slice(0, 200);
  await prisma.modul.update({ where: { id: modulId }, data: { titel } });
  revalidatePath("/lehrperson");
  return { ok: "Gespeichert." };
}

export async function stundenplanImport(_: FormZustand, fd: FormData): Promise<FormZustand> {
  await brauchtAdmin();
  const datei = fd.get("pdf");
  if (!(datei instanceof File) || datei.size === 0) return { fehler: "Bitte ein PDF auswählen." };
  if (datei.size > MAX_PDF) return { fehler: "Das PDF ist zu gross (max. 20 MB)." };
  const daten = new Uint8Array(await datei.arrayBuffer());
  if (Buffer.from(daten.subarray(0, 5)).toString() !== "%PDF-") return { fehler: "Das ist kein PDF." };
  try {
    const klassen = parseStundenplan(await stundenplanSeiten(daten));
    if (klassen.length === 0) return { fehler: "Im PDF wurden keine Klassen gefunden. Ist es der BBW-Stundenplan?" };
    const r = await importiereKlassen(prisma, klassen);
    revalidatePath("/lehrperson", "layout");
    return { ok: `${r.klassen} Klassen gelesen, davon ${r.neu} neu. ${r.module} Modul-Zuordnungen.` };
  } catch (e) {
    console.error("[stundenplan]", e);
    return { fehler: "Das PDF konnte nicht gelesen werden." };
  }
}

export async function einladungErstellen() {
  const admin = await brauchtAdmin();
  let code = neuerCode(8);
  while (await prisma.einladung.findUnique({ where: { code } })) code = neuerCode(8);
  await prisma.einladung.create({
    data: { code, erstelltVonId: admin.id, ablauf: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) },
  });
  revalidatePath("/lehrperson");
}

export async function einladungLoeschen(id: string) {
  await brauchtAdmin();
  await prisma.einladung.deleteMany({ where: { id, eingeloestVon: null } });
  revalidatePath("/lehrperson");
}
