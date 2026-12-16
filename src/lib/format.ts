import type { NotizStatus } from "@/generated/prisma/enums";

const datumFmt = new Intl.DateTimeFormat("de-CH", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  timeZone: "Europe/Zurich",
});
const zeitFmt = new Intl.DateTimeFormat("de-CH", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" });

export function datum(d: Date) {
  return datumFmt.format(d);
}
export function datumZeit(d: Date) {
  return `${datumFmt.format(d)}, ${zeitFmt.format(d)}`;
}

// Wohin eine Notiz in der Liste führt und wie ihr Status heisst
export function notizZiel(n: { id: string; status: NotizStatus }) {
  switch (n.status) {
    case "GESPEICHERT":
      return `/notiz/${n.id}`;
    case "ABGEGLICHEN":
      return `/notiz/${n.id}/abgleich`;
    default:
      return `/notiz/${n.id}/erkannt`;
  }
}

export function statusBadge(n: { status: NotizStatus; laeuft: string | null }): { text: string; klasse: string } {
  if (n.laeuft) return { text: "Wird geprüft …", klasse: "b-muted" };
  switch (n.status) {
    case "GESPEICHERT":
      return { text: "Gespeichert", klasse: "b-good" };
    case "ABGEGLICHEN":
      return { text: "Ergänzen offen", klasse: "b-honey" };
    case "ERKANNT":
      return { text: "Erkannt", klasse: "b-trust" };
    case "FEHLER":
      return { text: "Braucht dich", klasse: "b-muted" };
    default:
      return { text: "Neu", klasse: "b-muted" };
  }
}
