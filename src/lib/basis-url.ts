import { appUrl } from "@/lib/oauth";

// Öffentliche Adresse der App (hinter Traefik: X-Forwarded-Header), APP_URL hat Vorrang
export function basisUrl(req: Request): string {
  const h = req.headers;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  return appUrl(host ? `${proto}://${host}` : new URL(req.url).origin);
}
