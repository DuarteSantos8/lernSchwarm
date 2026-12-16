// Klassen aus dem BBW-Stundenplan importieren: npm run import:klassen -- pfad/zum/stundenplan.pdf
import "dotenv/config";
import fs from "node:fs";
import { prisma } from "../src/lib/db";
import { importiereKlassen, parseStundenplan, stundenplanSeiten } from "../src/lib/stundenplan";

const datei = process.argv[2];
if (!datei) {
  console.error("Aufruf: npm run import:klassen -- stundenplan.pdf");
  process.exit(1);
}
async function main() {
  const klassen = parseStundenplan(await stundenplanSeiten(new Uint8Array(fs.readFileSync(datei))));
  console.log(await importiereKlassen(prisma, klassen));
}
main();
