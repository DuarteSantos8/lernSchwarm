import { extractTextItems, getDocumentProxy } from "unpdf";

type Item = { str: string; x: number; y: number; fontSize: number };

// Text pro Seite aus einem PDF, leere Seiten werden übersprungen.
// Zeilen und Absätze werden aus den Positionen rekonstruiert; grössere Schrift wird zur Überschrift (### …).
export async function pdfSeiten(daten: Uint8Array): Promise<{ seite: number; text: string }[]> {
  const pdf = await getDocumentProxy(daten);
  const { items } = await extractTextItems(pdf);
  return items
    .map((seite, i) => ({ seite: i + 1, text: seiteAlsText(seite) }))
    .filter((s) => s.text.length > 0);
}

function seiteAlsText(items: Item[]): string {
  const teile = items.filter((it) => it.str.trim().length > 0);
  if (teile.length === 0) return "";

  // Zeilen bilden (PDF-Koordinaten: y wächst nach oben)
  const zeilen: { y: number; groesse: number; text: string }[] = [];
  for (const it of teile) {
    const z = zeilen.find((l) => Math.abs(l.y - it.y) < Math.max(2, it.fontSize * 0.4));
    if (z) {
      z.text += (z.text.endsWith(" ") || it.str.startsWith(" ") ? "" : " ") + it.str;
      z.groesse = Math.max(z.groesse, it.fontSize);
    } else {
      zeilen.push({ y: it.y, groesse: it.fontSize, text: it.str });
    }
  }
  zeilen.sort((a, b) => b.y - a.y);

  // Normale Schriftgrösse = häufigste Grösse
  const zaehler = new Map<number, number>();
  for (const z of zeilen) {
    const g = Math.round(z.groesse);
    zaehler.set(g, (zaehler.get(g) ?? 0) + z.text.length);
  }
  const normal = [...zaehler.entries()].sort((a, b) => b[1] - a[1])[0][0];

  const out: string[] = [];
  let vorher: (typeof zeilen)[number] | null = null;
  for (const z of zeilen) {
    const text = z.text.replace(/\s+/g, " ").trim();
    const istTitel = z.groesse > normal * 1.15 && text.length < 120;
    if (vorher) {
      const abstand = vorher.y - z.y;
      if (istTitel || abstand > normal * 1.9) out.push("");
    }
    out.push(istTitel ? `### ${text}` : text);
    if (istTitel) out.push("");
    vorher = z;
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
