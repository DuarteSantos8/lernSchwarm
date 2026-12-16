import fs from "node:fs/promises";
import { prisma } from "@/lib/db";
import { absoluterPfad } from "@/lib/dateien";
import { aktuellerUser } from "@/lib/session";

// Original-PDF eines Skripts, nur für Lehrpersonen
export async function GET(_: Request, ctx: RouteContext<"/api/datei/skript/[id]">) {
  const { id } = await ctx.params;
  const user = await aktuellerUser();
  if (!user || user.role !== "LEHRPERSON") return new Response("Kein Zugriff", { status: 403 });
  const skript = await prisma.skript.findUnique({ where: { id } });
  if (!skript?.pdfPfad) return new Response("Nicht gefunden", { status: 404 });
  try {
    const daten = await fs.readFile(absoluterPfad(skript.pdfPfad));
    return new Response(new Uint8Array(daten), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${encodeURIComponent(skript.dateiname)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Nicht gefunden", { status: 404 });
  }
}
