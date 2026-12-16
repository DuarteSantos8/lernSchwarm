import type { PrismaClient } from "@/generated/prisma/client";
import { hashPasswort } from "@/lib/passwort";

// Beispiel-Skript M245 (gleich wie docs/beispiel-skript.md)
export const BEISPIEL_SEITEN = [
  {
    seite: 11,
    text: `### 3.1 Was ist Innovation?
Eine Innovation ist etwas Neues, das einen Nutzen hat und auch umgesetzt wird. Eine Idee allein ist noch keine Innovation. Innovationen gibt es in der ICT in verschiedenen Bereichen: Technologie, User Interface, User Experience, Sicherheit, Prozesse und Geschäftsmodelle.`,
  },
  {
    seite: 12,
    text: `### 3.2 Vom PoC zum MVP
Ein Proof of Concept (PoC) prüft, ob eine Idee technisch umsetzbar ist. Er richtet sich nicht an Kunden und muss nicht schön aussehen. Erst das Minimum Viable Product (MVP) ist die kleinste Version, die echte Kunden nutzen. Ein Prototyp zeigt, wie das fertige Produkt aussehen und funktionieren könnte.

### 3.3 Gates
Zwischen den Phasen eines Projekts steht ein Gate: ein Entscheidungspunkt, an dem man entscheidet, ob das Projekt weitergeht oder gestoppt wird.`,
  },
  {
    seite: 13,
    text: `### 3.4 Design Sprint
Ein Design Sprint dauert fünf Tage: Montag Map und Ziel, Dienstag Skizzen, Mittwoch Entscheiden und Storyboard, Donnerstag Prototyp, Freitag Test mit fünf Personen. Er wurde von Jake Knapp bei Google entwickelt. Der Decider trifft die wichtigen Entscheidungen.`,
  },
];

// Legt Benutzer und Modul M245 an. Idempotent: vorhandene Einträge bleiben.
export async function seed(prisma: PrismaClient, passwort: string) {
  const hash = await hashPasswort(passwort);
  const benutzer = [
    { email: "lernende@lernschwarm.local", name: "Duarte", role: "LERNENDE" as const, istAdmin: false },
    { email: "lehrperson@lernschwarm.local", name: "Lehrperson M245", role: "LEHRPERSON" as const, istAdmin: true },
  ];
  for (const b of benutzer) {
    await prisma.user.upsert({
      where: { email: b.email },
      update: {},
      create: { ...b, passwordHash: hash, eingerichtet: true },
    });
  }

  const modul = await prisma.modul.upsert({
    where: { code: "M245" },
    update: {},
    create: { code: "M245", titel: "Innovative ICT-Lösungen umsetzen" },
  });
  const hatSkript = await prisma.skript.count({ where: { modulId: modul.id } });
  if (!hatSkript) {
    await prisma.skript.create({
      data: {
        modulId: modul.id,
        dateiname: "Beispiel-Skript M245 (Seed)",
        seiten: { create: BEISPIEL_SEITEN },
      },
    });
  }
}
