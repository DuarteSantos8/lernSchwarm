import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { DATA_DIR } from "@/lib/env";

// Fotos und PDFs liegen unter DATA_DIR, nie in public/.
// In der DB steht nur der relative Pfad.

export function absoluterPfad(relativ: string) {
  const voll = path.resolve(/*turbopackIgnore: true*/ DATA_DIR, relativ);
  if (!voll.startsWith(DATA_DIR + path.sep)) throw new Error("Ungültiger Dateipfad");
  return voll;
}

export async function speichereFoto(daten: Buffer): Promise<string> {
  const relativ = path.join("fotos", `${crypto.randomUUID()}.jpg`);
  const ziel = absoluterPfad(relativ);
  await fs.mkdir(path.dirname(ziel), { recursive: true });
  // EXIF-Drehung anwenden, max. 2000 px, als JPEG (Metadaten werden entfernt)
  await sharp(daten, { failOn: "error" })
    .rotate()
    .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toFile(ziel);
  return relativ;
}

export async function speicherePdf(daten: Buffer): Promise<string> {
  const relativ = path.join("skripte", `${crypto.randomUUID()}.pdf`);
  const ziel = absoluterPfad(relativ);
  await fs.mkdir(path.dirname(ziel), { recursive: true });
  await fs.writeFile(ziel, daten);
  return relativ;
}

export async function loescheDatei(relativ: string | null | undefined) {
  if (!relativ) return;
  await fs.rm(absoluterPfad(relativ), { force: true });
}
