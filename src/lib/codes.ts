import crypto from "node:crypto";

// Ohne leicht verwechselbare Zeichen (0/O, 1/I/L)
const ZEICHEN = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function neuerCode(laenge = 6): string {
  let s = "";
  for (let i = 0; i < laenge; i++) s += ZEICHEN[crypto.randomInt(ZEICHEN.length)];
  return s;
}

// Eingabe tolerant machen: Leerzeichen/Bindestriche weg, Grossbuchstaben, O→0-Verwechslung bleibt aus
export function normalisiereCode(eingabe: string): string {
  return eingabe.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// Anzeige in Zweiergruppen lesbarer: ABC-DEF
export function zeigeCode(code: string): string {
  const h = code.length / 2;
  return code.length === 6 || code.length === 8 ? `${code.slice(0, h)}-${code.slice(h)}` : code;
}

// Einfache Bremse gegen Durchprobieren (pro Schlüssel, im Speicher)
const versuche = new Map<string, number[]>();
export function zuVieleVersuche(schluessel: string, max = 10, fensterMs = 10 * 60 * 1000): boolean {
  const jetzt = Date.now();
  const liste = (versuche.get(schluessel) ?? []).filter((t) => jetzt - t < fensterMs);
  versuche.set(schluessel, liste);
  return liste.length >= max;
}
export function merkeVersuch(schluessel: string) {
  versuche.set(schluessel, [...(versuche.get(schluessel) ?? []), Date.now()]);
}
export function vergissVersuche(schluessel: string) {
  versuche.delete(schluessel);
}
