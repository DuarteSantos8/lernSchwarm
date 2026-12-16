import "server-only";
import { notFound } from "next/navigation";
import { KiFehler } from "@/lib/claude";
import { prisma } from "@/lib/db";
import { absoluterPfad } from "@/lib/dateien";
import { abgleichen, lesen } from "@/lib/ki";
import { pruefeStelle } from "@/lib/zitat";
import type { EintragTyp } from "@/generated/prisma/enums";

// KI-Schritte laufen im Hintergrund des Node-Prozesses. Die Seite zeigt so lange
// eine Ladeanzeige und fragt alle 2 s nach (siehe components/warten.tsx).

const HAENGT_NACH_MS = 6 * 60 * 1000;

function meldung(e: unknown) {
  if (e instanceof KiFehler) {
    if (e.detail) console.error("[ki]", e.message, e.detail);
    return e.message;
  }
  console.error("[ki] unerwarteter Fehler", e);
  return "Etwas hat nicht geklappt. Versuch es nochmals.";
}

export function starteLesen(notizId: string) {
  void lesenAusfuehren(notizId);
}

async function lesenAusfuehren(notizId: string) {
  try {
    const notiz = await prisma.notiz.findUniqueOrThrow({ where: { id: notizId } });
    const ergebnis = await lesen(absoluterPfad(notiz.fotoPfad));
    const saetze = ergebnis.saetze.map((s) => s.trim()).filter(Boolean);
    await prisma.$transaction([
      prisma.satz.deleteMany({ where: { notizId } }),
      prisma.satz.createMany({
        data: saetze.map((text, i) => ({ notizId, position: i, textErkannt: text, textAktuell: text })),
      }),
      prisma.notiz.update({
        where: { id: notizId },
        data: {
          status: "ERKANNT",
          laeuft: null,
          fehlerText:
            !ergebnis.lesbar || saetze.length === 0
              ? "Auf dem Foto konnten wir keinen Text lesen. Du kannst die Sätze selbst eintippen oder ein neues Foto machen."
              : null,
        },
      }),
    ]);
  } catch (e) {
    await prisma.notiz
      .update({ where: { id: notizId }, data: { status: "FEHLER", laeuft: null, fehlerText: meldung(e) } })
      .catch(() => undefined);
  }
}

export function starteAbgleich(notizId: string) {
  void abgleichAusfuehren(notizId);
}

async function abgleichAusfuehren(notizId: string) {
  try {
    const notiz = await prisma.notiz.findUniqueOrThrow({
      where: { id: notizId },
      include: { saetze: { orderBy: { position: "asc" } } },
    });
    // Neuestes Skript des Moduls
    const skript = await prisma.skript.findFirst({
      where: { modulId: notiz.modulId },
      orderBy: { createdAt: "desc" },
      include: { seiten: { orderBy: { seite: "asc" } } },
    });
    if (!skript || skript.seiten.length === 0) {
      throw new KiFehler("Für dieses Modul gibt es noch kein Skript. Deine Lehrperson muss es zuerst hochladen.");
    }

    // Kurze IDs für die KI (s1, s2, …), danach zurück auf die echten IDs
    const kurz = new Map(notiz.saetze.map((s, i) => [`s${i + 1}`, s.id]));
    const ergebnis = await abgleichen(
      notiz.saetze.map((s, i) => ({ id: `s${i + 1}`, text: s.textAktuell })),
      skript.seiten.map((s) => ({ seite: s.seite, text: s.text })),
    );

    const gesehen = new Set<string>();
    const eintraege = ergebnis.eintraege.flatMap((e) => {
      const typ = e.typ.toUpperCase() as EintragTyp;
      let satzId: string | null = null;
      if (typ !== "FEHLT") {
        satzId = (e.satzId && kurz.get(e.satzId)) || null;
        // Unbekannte oder doppelte Satz-IDs verwerfen
        if (!satzId || gesehen.has(satzId)) return [];
        gesehen.add(satzId);
      }
      const stelle = pruefeStelle(skript.seiten, e.skriptSeite, e.skriptZitat);
      return [
        {
          satzId,
          typ,
          titel: e.titel.trim().replace(/ß/g, "ss"),
          erklaerung: e.erklaerung.trim().replace(/ß/g, "ss"),
          skriptSeite: stelle.seite,
          skriptZitat: stelle.zitat,
        },
      ];
    });
    // Höchstens 3 «fehlt»-Einträge
    let fehlt = 0;
    const gefiltert = eintraege.filter((e) => e.typ !== "FEHLT" || ++fehlt <= 3);

    await prisma.$transaction([
      prisma.abgleich.create({
        data: {
          notizId,
          skriptId: skript.id,
          rohJson: JSON.stringify(ergebnis),
          eintraege: { create: gefiltert },
        },
      }),
      prisma.notiz.update({
        where: { id: notizId },
        data: { status: "ABGEGLICHEN", laeuft: null, fehlerText: null },
      }),
    ]);
  } catch (e) {
    await prisma.notiz
      .update({ where: { id: notizId }, data: { status: "FEHLER", laeuft: null, fehlerText: meldung(e) } })
      .catch(() => undefined);
  }
}

// Notiz des eingeloggten Users laden (fremde Notizen → 404).
// Hängt ein Schritt zu lange (z. B. Server-Neustart), wird er als Fehler markiert.
export async function ladeNotiz(id: string, userId: string) {
  let notiz = await prisma.notiz.findFirst({
    where: { id, userId },
    include: {
      modul: true,
      saetze: { orderBy: { position: "asc" } },
      abgleiche: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { eintraege: true },
      },
    },
  });
  if (!notiz) notFound();
  if (notiz.laeuft && Date.now() - notiz.updatedAt.getTime() > HAENGT_NACH_MS) {
    await prisma.notiz.update({
      where: { id },
      data: { laeuft: null, status: "FEHLER", fehlerText: "Die Verarbeitung wurde unterbrochen. Versuch es nochmals." },
    });
    notiz = { ...notiz, laeuft: null, status: "FEHLER", fehlerText: "Die Verarbeitung wurde unterbrochen. Versuch es nochmals." };
  }
  return notiz;
}

export type GeladeneNotiz = Awaited<ReturnType<typeof ladeNotiz>>;
