// Zitate aus der KI im Skript wiederfinden. Wenn das Zitat nicht (ungefähr)
// auf einer Seite steht, wird es ausgeblendet statt eine falsche Stelle zu zeigen.

const ERSATZ: Record<string, string> = {
  "ß": "ss",
  "«": '"', "»": '"', "„": '"', "“": '"', "”": '"', "‘": "'", "’": "'", "‚": "'", "‹": '"', "›": '"',
  "–": "-", "—": "-", "‐": "-", "‑": "-",
  "\u00ad": "",
};

// Normalisiert Text und merkt sich zu jedem Zeichen die Position im Original
function normalisiere(text: string): { s: string; pos: number[] } {
  let s = "";
  const pos: number[] = [];
  let leer = true;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    // Silbentrennung am Zeilenende («Entschei-\ndungspunkt») überspringen
    if (ch === "-" && i > 0 && /\p{L}/u.test(text[i - 1])) {
      const umbruch = text.slice(i).match(/^-[ \t]*\n\s*/);
      if (umbruch) {
        i += umbruch[0].length - 1;
        continue;
      }
    }
    if (/\s/.test(ch) || ch === "#" || ch === "*") {
      if (!leer) {
        s += " ";
        pos.push(i);
        leer = true;
      }
      continue;
    }
    const neu = (ERSATZ[ch] ?? ch).toLowerCase();
    for (const c of neu) {
      s += c;
      pos.push(i);
    }
    if (neu) leer = false;
  }
  return { s, pos };
}

// Längstes Stück eines Zitats, falls die KI Auslassungen («…») macht
function kernDesZitats(zitat: string): string {
  const teile = zitat
    .replace(/^[\s"'«»„“”….]+|[\s"'«»„“”…]+$/g, "")
    .split(/…|\.\.\.|\[…\]/)
    .map((t) => t.trim())
    .sort((a, b) => b.length - a.length);
  return teile[0] ?? "";
}

export function findeZitat(seitenText: string, zitat: string): { start: number; ende: number } | null {
  const kern = normalisiere(kernDesZitats(zitat)).s.trim().replace(/[.,;:!?]+$/, "");
  if (kern.length < 8) return null;
  const n = normalisiere(seitenText);
  const idx = n.s.indexOf(kern);
  if (idx < 0) return null;
  return { start: n.pos[idx], ende: n.pos[idx + kern.length - 1] + 1 };
}

// Prüft Seite + Zitat. Steht das Zitat auf einer anderen Seite, wird die Seite korrigiert.
export function pruefeStelle(
  seiten: { seite: number; text: string }[],
  seite: number | null,
  zitat: string | null,
): { seite: number | null; zitat: string | null } {
  if (!zitat) return { seite: seiten.some((s) => s.seite === seite) ? seite : null, zitat: null };
  const reihenfolge = [...seiten].sort((a, b) => (a.seite === seite ? -1 : b.seite === seite ? 1 : 0));
  for (const s of reihenfolge) {
    if (findeZitat(s.text, zitat)) return { seite: s.seite, zitat };
  }
  return { seite: seiten.some((s) => s.seite === seite) ? seite : null, zitat: null };
}
