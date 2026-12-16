import type { ReactNode } from "react";
import { findeZitat } from "@/lib/zitat";

type Block = { art: "h" | "p"; start: number; ende: number };

// Text einer Skript-Seite in Überschriften (### …) und Absätze aufteilen, mit Positionen
function bloecke(text: string): Block[] {
  const out: Block[] = [];
  let offen: Block | null = null;
  let pos = 0;
  for (const zeile of text.split("\n")) {
    const start = pos;
    const ende = pos + zeile.length;
    pos = ende + 1;
    if (!zeile.trim()) {
      offen = null;
      continue;
    }
    const h = zeile.match(/^\s*#{1,6}\s+/);
    if (h) {
      out.push({ art: "h", start: start + h[0].length, ende });
      offen = null;
    } else if (offen) {
      offen.ende = ende;
    } else {
      offen = { art: "p", start, ende };
      out.push(offen);
    }
  }
  return out;
}

function mitMarkierung(text: string, b: Block, m: { start: number; ende: number } | null): ReactNode {
  if (!m || m.ende <= b.start || m.start >= b.ende) return text.slice(b.start, b.ende);
  const s = Math.max(m.start, b.start);
  const e = Math.min(m.ende, b.ende);
  return (
    <>
      {text.slice(b.start, s)}
      <mark>{text.slice(s, e)}</mark>
      {text.slice(e, b.ende)}
    </>
  );
}

// Zeigt eine Skript-Seite; das Zitat (falls gefunden) wird gelb markiert
export function SkriptText({ text, zitat }: { text: string; zitat?: string | null }) {
  const m = zitat ? findeZitat(text, zitat) : null;
  return (
    <div className="doc">
      {bloecke(text).map((b, i) =>
        b.art === "h" ? <h4 key={i}>{mitMarkierung(text, b, m)}</h4> : <p key={i}>{mitMarkierung(text, b, m)}</p>,
      )}
    </div>
  );
}
