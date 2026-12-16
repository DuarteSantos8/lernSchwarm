// PoC: Foto → Lesen → Abgleich gegen das Beispiel-Skript (ohne Datenbank)
// Aufruf: npm run poc -- pfad/zum/foto.jpg   (MOCK_AI=1 für feste Antworten)
import "dotenv/config";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { abgleichen, lesen } from "../src/lib/ki";
import { BEISPIEL_SEITEN } from "../src/lib/seed";
import { pruefeStelle } from "../src/lib/zitat";

async function main() {
  const foto = process.argv[2];
  if (!foto) {
    console.error("Aufruf: npm run poc -- pfad/zum/foto.jpg");
    process.exit(1);
  }
  console.log(`MOCK_AI=${process.env.MOCK_AI === "1" ? "1 (feste Antworten)" : "0 (echter Aufruf von claude -p)"}`);

  // Wie in der App: drehen, verkleinern, als JPEG
  const tmp = path.join(os.tmpdir(), `lernschwarm-poc-${Date.now()}.jpg`);
  await sharp(await fs.readFile(foto)).rotate().resize(2000, 2000, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toFile(tmp);

  let t = Date.now();
  const gelesen = await lesen(tmp);
  console.log(`\n1) Lesen (${((Date.now() - t) / 1000).toFixed(1)} s):`);
  console.log(JSON.stringify(gelesen, null, 2));
  await fs.rm(tmp, { force: true });
  if (!gelesen.lesbar || gelesen.saetze.length === 0) return;

  t = Date.now();
  const saetze = gelesen.saetze.map((text, i) => ({ id: `s${i + 1}`, text }));
  const ergebnis = await abgleichen(saetze, BEISPIEL_SEITEN);
  console.log(`\n2) Abgleich (${((Date.now() - t) / 1000).toFixed(1)} s):`);
  for (const e of ergebnis.eintraege) {
    const stelle = pruefeStelle(BEISPIEL_SEITEN, e.skriptSeite, e.skriptZitat);
    const satz = saetze.find((s) => s.id === e.satzId)?.text ?? "–";
    console.log(`\n[${e.typ.toUpperCase()}] ${e.titel}`);
    console.log(`  Satz:       ${satz}`);
    console.log(`  Erklärung:  ${e.erklaerung}`);
    console.log(`  Skript:     S. ${stelle.seite ?? "?"} ${stelle.zitat ? `«${stelle.zitat}»` : "(Zitat nicht gefunden → ausgeblendet)"}`);
  }
}

main().catch((e) => {
  console.error("\nFehler:", e.message, e.detail ?? "");
  process.exit(1);
});
