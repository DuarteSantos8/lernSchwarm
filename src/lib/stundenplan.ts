import type { PrismaClient } from "@/generated/prisma/client";
import { neuerCode } from "@/lib/codes";

// Liest den BBW-Stundenplan (ein PDF, eine Seite pro Klasse) und legt Klassen + Module an.
// Kopfzeile pro Seite: "Stundenplan der Klasse Block 4" + Klasse + Kürzel KL + "Klassenlehrperson:"
// Lektionen: Kürzel Lehrperson (4 Buchstaben) + Fach + Leerzeichen + Zimmer, z. B. "BEMA245 2.2"

export type KlasseAusPlan = {
  name: string;
  klassenlehrperson: string | null;
  tage: string[];
  faecher: { lehrperson: string; fach: string; zimmer: string }[];
};

const KOPF = /Stundenplan der Klasse Block (\d)(\S+) (\S+?)Klassenlehrperson/;
const LEKTION = /^([A-ZÄÖÜÉÈ]{4})(.+) (\S+)$/;
const RAUSCHEN = /^(\d\d:\d\d-|\d\d\.\d\d\.\d{4}$|Schultag|Weihnachtsferien|Ferien|Tag |Lehrperson|Stundenplan|Hinweis|Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag)/;

export function parseStundenplan(seiten: string[]): KlasseAusPlan[] {
  const klassen = new Map<string, KlasseAusPlan>();
  for (const text of seiten) {
    const kopf = text.match(KOPF);
    if (!kopf) continue;
    const name = kopf[2];
    const k = klassen.get(name) ?? { name, klassenlehrperson: kopf[3] || null, tage: [], faecher: [] };
    for (const m of text.matchAll(/^Tag (\S+)/gm)) if (!k.tage.includes(m[1])) k.tage.push(m[1]);
    for (const zeile of text.split("\n").map((z) => z.trim())) {
      if (!zeile || RAUSCHEN.test(zeile)) continue;
      const l = zeile.match(LEKTION);
      if (!l) continue;
      const fach = l[2].trim();
      if (!k.faecher.some((f) => f.fach === fach && f.lehrperson === l[1])) {
        k.faecher.push({ lehrperson: l[1], fach, zimmer: l[3] });
      }
    }
    klassen.set(name, k);
  }
  return [...klassen.values()];
}

// Titel aus dem Modulbaukasten ICT (modulbaukasten.ch), nur für Module, deren Titel sicher ist.
// Alle anderen bleiben leer; Lehrpersonen können Titel in der App ändern.
const MODUL_TITEL: Record<string, string> = {
  "117": "Informatik- und Netzinfrastruktur für ein kleines Unternehmen realisieren",
  "122": "Abläufe mit einer Scriptsprache automatisieren",
  "129": "LAN-Komponenten in Betrieb nehmen",
  "141": "Datenbanksystem in Betrieb nehmen",
  "157": "IT-Systemeinführung planen und durchführen",
  "159": "Directoryservices konfigurieren und in Betrieb nehmen",
  "162": "Daten analysieren und modellieren",
  "182": "Systemsicherheit implementieren",
  "183": "Applikationssicherheit implementieren",
  "231": "Datenschutz und Datensicherheit anwenden",
  "241": "Innovative ICT-Lösungen initialisieren",
  "245": "Innovative ICT-Lösungen umsetzen",
  "254": "Geschäftsprozesse im eigenen Berufsumfeld beschreiben",
  "293": "Webauftritt erstellen und veröffentlichen",
  "306": "Kleinprojekte im eigenen Berufsumfeld abwickeln",
  "319": "Applikationen entwerfen und implementieren",
  "320": "Objektorientiert programmieren",
  "321": "Verteilte Systeme programmieren",
  "322": "Benutzerschnittstellen entwerfen und implementieren",
  "323": "Funktional programmieren",
  "324": "DevOps-Prozesse mit Tools unterstützen",
  "346": "Cloud-Lösungen konzipieren und realisieren",
  "431": "Aufträge im eigenen Berufsumfeld selbstständig durchführen",
  "450": "Applikationen testen",
};

// "245" oder "322_2" → Modulnummer; ABU, Sport, Eng … sind keine Module
export function modulNummer(fach: string): string | null {
  const m = fach.match(/^(\d{3})(_\d+)?$/);
  return m ? m[1] : null;
}

export async function stundenplanSeiten(pdf: Uint8Array): Promise<string[]> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const doc = await getDocumentProxy(pdf);
  const { text } = await extractText(doc, { mergePages: false });
  return text;
}

// Idempotent: bestehende Klassen behalten ihren Beitrittscode, Module ihren Titel
export async function importiereKlassen(prisma: PrismaClient, klassen: KlasseAusPlan[]) {
  let neu = 0;
  let zuordnungen = 0;
  for (const k of klassen) {
    const vorhanden = await prisma.klasse.findUnique({ where: { name: k.name } });
    const klasse = vorhanden
      ? await prisma.klasse.update({
          where: { id: vorhanden.id },
          data: { klassenlehrperson: k.klassenlehrperson, tage: k.tage.join(", ") },
        })
      : await prisma.klasse.create({
          data: { name: k.name, klassenlehrperson: k.klassenlehrperson, tage: k.tage.join(", "), code: await freierCode(prisma) },
        });
    if (!vorhanden) neu++;

    const modulIds: string[] = [];
    for (const f of k.faecher) {
      const nr = modulNummer(f.fach);
      if (!nr) continue;
      const modul = await prisma.modul.upsert({
        where: { code: `M${nr}` },
        update: {},
        create: { code: `M${nr}`, titel: MODUL_TITEL[nr] ?? "" },
      });
      if (modulIds.includes(modul.id)) continue;
      modulIds.push(modul.id);
      await prisma.klasseModul.upsert({
        where: { klasseId_modulId: { klasseId: klasse.id, modulId: modul.id } },
        update: { lehrperson: f.lehrperson, zimmer: f.zimmer },
        create: { klasseId: klasse.id, modulId: modul.id, lehrperson: f.lehrperson, zimmer: f.zimmer },
      });
      zuordnungen++;
    }
    await prisma.klasseModul.deleteMany({ where: { klasseId: klasse.id, modulId: { notIn: modulIds } } });
  }
  return { klassen: klassen.length, neu, module: zuordnungen };
}

export async function freierCode(prisma: PrismaClient): Promise<string> {
  for (;;) {
    const code = neuerCode();
    if (!(await prisma.klasse.findUnique({ where: { code } }))) return code;
  }
}
