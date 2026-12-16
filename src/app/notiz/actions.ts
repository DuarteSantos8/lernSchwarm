"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { loescheDatei, speichereFoto } from "@/lib/dateien";
import { brauchtUser } from "@/lib/session";
import { ladeNotiz, starteAbgleich, starteLesen } from "@/lib/verarbeitung";

const MAX_FOTO = 20 * 1024 * 1024;

export type FotoZustand = { fehler?: string };

// Schritt 2: Foto hochladen → Notiz anlegen → Lesen im Hintergrund starten
export async function fotoHochladen(_: FotoZustand, fd: FormData): Promise<FotoZustand> {
  const user = await brauchtUser("LERNENDE");
  const modulId = String(fd.get("modul") ?? "");
  const foto = fd.get("foto");
  const modul = await prisma.modul.findUnique({ where: { id: modulId } });
  if (!modul) return { fehler: "Dieses Modul gibt es nicht." };
  if (!(foto instanceof File) || foto.size === 0) return { fehler: "Bitte zuerst ein Foto aufnehmen oder auswählen." };
  if (foto.size > MAX_FOTO) return { fehler: "Das Foto ist zu gross (max. 20 MB)." };

  let fotoPfad: string;
  try {
    fotoPfad = await speichereFoto(Buffer.from(await foto.arrayBuffer()));
  } catch {
    return { fehler: "Das ist kein Bild, das wir lesen können. Versuch es mit einem JPG oder PNG." };
  }
  const notiz = await prisma.notiz.create({
    data: { userId: user.id, modulId, fotoPfad, status: "NEU", laeuft: "LESEN" },
  });
  starteLesen(notiz.id);
  redirect(`/notiz/${notiz.id}/erkannt`);
}

// Lesen nochmals versuchen (nach Fehler)
export async function nochmalsLesen(notizId: string) {
  const user = await brauchtUser("LERNENDE");
  const notiz = await ladeNotiz(notizId, user.id);
  if (!notiz.laeuft) {
    await prisma.notiz.update({ where: { id: notiz.id }, data: { laeuft: "LESEN", fehlerText: null, status: "NEU" } });
    starteLesen(notiz.id);
  }
  redirect(`/notiz/${notiz.id}/erkannt`);
}

// Sätze aus dem Formular übernehmen: bestehende ändern/löschen, neue anhängen
async function saetzeSpeichern(notizId: string, fd: FormData) {
  const notiz = await prisma.notiz.findUniqueOrThrow({ where: { id: notizId }, include: { saetze: true } });
  const bestehend = new Map(notiz.saetze.map((s) => [s.id, s]));
  const reihenfolge = fd.getAll("reihe").map(String);
  let pos = 0;
  const ops = [];
  const behalten = new Set<string>();
  for (const key of reihenfolge) {
    const text = String(fd.get(`satz:${key}`) ?? "").trim().slice(0, 1000);
    if (!text) continue;
    const alt = bestehend.get(key);
    if (alt) {
      behalten.add(alt.id);
      ops.push(prisma.satz.update({ where: { id: alt.id }, data: { textAktuell: text, position: pos++ } }));
    } else {
      ops.push(
        prisma.satz.create({ data: { notizId, position: pos++, textErkannt: text, textAktuell: text } }),
      );
    }
  }
  const weg = notiz.saetze.filter((s) => !behalten.has(s.id)).map((s) => s.id);
  await prisma.$transaction([prisma.satz.deleteMany({ where: { id: { in: weg } } }), ...ops]);
  return pos;
}

export type SaetzeZustand = { fehler?: string };

// Schritt 3 → 4: Sätze speichern und Abgleich starten
export async function mitSkriptAbgleichen(notizId: string, _: SaetzeZustand, fd: FormData): Promise<SaetzeZustand> {
  const user = await brauchtUser("LERNENDE");
  const notiz = await ladeNotiz(notizId, user.id);
  if (notiz.laeuft) redirect(`/notiz/${notiz.id}/abgleich`);
  const anzahl = await saetzeSpeichern(notiz.id, fd);
  if (anzahl === 0) return { fehler: "Es gibt noch keinen Satz zum Abgleichen. Schreib mindestens einen auf." };
  await prisma.notiz.update({ where: { id: notiz.id }, data: { laeuft: "ABGLEICH", fehlerText: null } });
  starteAbgleich(notiz.id);
  redirect(`/notiz/${notiz.id}/abgleich`);
}

export async function nochmalsAbgleichen(notizId: string) {
  const user = await brauchtUser("LERNENDE");
  const notiz = await ladeNotiz(notizId, user.id);
  if (!notiz.laeuft && notiz.saetze.length > 0) {
    await prisma.notiz.update({ where: { id: notiz.id }, data: { laeuft: "ABGLEICH", fehlerText: null } });
    starteAbgleich(notiz.id);
  }
  redirect(`/notiz/${notiz.id}/abgleich`);
}

// Schritt 7 → 8: Korrektur speichern
export async function korrekturSpeichern(notizId: string, fd: FormData) {
  const user = await brauchtUser("LERNENDE");
  const notiz = await ladeNotiz(notizId, user.id);
  const ops = [];
  let pos = 0;
  for (const s of notiz.saetze) {
    const text = String(fd.get(`satz:${s.id}`) ?? s.textAktuell).trim().slice(0, 1000);
    if (text) ops.push(prisma.satz.update({ where: { id: s.id }, data: { textAktuell: text, position: pos++ } }));
    else ops.push(prisma.satz.delete({ where: { id: s.id } }));
  }
  // Ergänzte Punkte («fehlt») und weitere neue Sätze werden angehängt
  for (const [key, wert] of fd.entries()) {
    if (!key.startsWith("neu:")) continue;
    const text = String(wert).trim().slice(0, 1000);
    if (text) ops.push(prisma.satz.create({ data: { notizId: notiz.id, position: pos++, textErkannt: "", textAktuell: text } }));
  }
  ops.push(prisma.notiz.update({ where: { id: notiz.id }, data: { status: "GESPEICHERT", fehlerText: null } }));
  await prisma.$transaction(ops);
  redirect(`/notiz/${notiz.id}?gespeichert=1`);
}

export async function notizLoeschen(notizId: string) {
  const user = await brauchtUser("LERNENDE");
  const notiz = await ladeNotiz(notizId, user.id);
  await prisma.notiz.delete({ where: { id: notiz.id } });
  await loescheDatei(notiz.fotoPfad);
  redirect("/");
}
