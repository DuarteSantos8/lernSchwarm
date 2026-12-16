import { extractText, getDocumentProxy } from "unpdf";

// Text pro Seite aus einem PDF, leere Seiten werden übersprungen
export async function pdfSeiten(daten: Uint8Array): Promise<{ seite: number; text: string }[]> {
  const pdf = await getDocumentProxy(daten);
  const { text } = await extractText(pdf, { mergePages: false });
  return text
    .map((t, i) => ({ seite: i + 1, text: aufraeumen(t) }))
    .filter((s) => s.text.length > 0);
}

function aufraeumen(t: string) {
  return t
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
