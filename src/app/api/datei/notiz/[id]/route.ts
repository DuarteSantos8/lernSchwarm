import fs from "node:fs/promises";
import { prisma } from "@/lib/db";
import { absoluterPfad } from "@/lib/dateien";
import { aktuellerUser } from "@/lib/session";

// Foto einer Notiz, nur für die Person, der die Notiz gehört
export async function GET(_: Request, ctx: RouteContext<"/api/datei/notiz/[id]">) {
  const { id } = await ctx.params;
  const user = await aktuellerUser();
  if (!user) return new Response("Nicht angemeldet", { status: 401 });
  const notiz = await prisma.notiz.findFirst({ where: { id, userId: user.id } });
  if (!notiz) return new Response("Nicht gefunden", { status: 404 });
  try {
    const daten = await fs.readFile(absoluterPfad(notiz.fotoPfad));
    return new Response(new Uint8Array(daten), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" },
    });
  } catch {
    return new Response("Nicht gefunden", { status: 404 });
  }
}
