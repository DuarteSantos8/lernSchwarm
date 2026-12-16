import "server-only";
import { prisma } from "@/lib/db";
import type { Identitaet } from "@/lib/oauth";

// Google/Apple-Identität → LernSchwarm-User (finden, verknüpfen oder neu anlegen)
export async function userFuerIdentitaet(
  id: Identitaet,
  verbindenUserId?: string,
): Promise<{ userId: string } | { fehler: "vergeben" | "email" }> {
  const schluessel = { anbieter_anbieterId: { anbieter: id.anbieter, anbieterId: id.anbieterId } };
  const konto = await prisma.konto.findUnique({ where: schluessel });

  // Angemeldeter User verbindet einen weiteren Anbieter
  if (verbindenUserId) {
    if (konto && konto.userId !== verbindenUserId) {
      return { fehler: "vergeben" };
    }
    if (!konto) {
      await prisma.konto.create({
        data: { anbieter: id.anbieter, anbieterId: id.anbieterId, email: id.email, userId: verbindenUserId },
      });
    }
    return { userId: verbindenUserId };
  }

  if (konto) return { userId: konto.userId };

  // Bestätigte E-Mail gehört schon einem Konto → verknüpfen statt doppelt anlegen
  if (id.email && id.emailBestaetigt) {
    const vorhanden = await prisma.user.findUnique({ where: { email: id.email } });
    if (vorhanden) {
      await prisma.konto.create({
        data: { anbieter: id.anbieter, anbieterId: id.anbieterId, email: id.email, userId: vorhanden.id },
      });
      return { userId: vorhanden.id };
    }
  }

  const email = id.email && id.emailBestaetigt ? id.email : `${id.anbieter}-${id.anbieterId}@konto.lernschwarm.invalid`;
  if (await prisma.user.findUnique({ where: { email } })) {
    return { fehler: "email" };
  }
  const name = (id.name || id.email?.split("@")[0] || "").trim().slice(0, 60);
  const user = await prisma.user.create({
    data: {
      email,
      name,
      eingerichtet: false,
      konten: { create: { anbieter: id.anbieter, anbieterId: id.anbieterId, email: id.email } },
    },
  });
  return { userId: user.id };
}

// Fehlercodes aus ?fehler= → Text (nie freien Text aus der URL anzeigen)
export const ANMELDE_FEHLER: Record<string, string> = {
  abgebrochen: "Die Anmeldung wurde abgebrochen.",
  sitzung: "Die Anmeldung ist abgelaufen. Bitte nochmals versuchen.",
  anbieter: "Die Anmeldung hat nicht geklappt. Bitte nochmals versuchen.",
  vergeben: "Dieses Konto ist schon mit einem anderen LernSchwarm-Konto verbunden.",
  email: "Mit dieser E-Mail gibt es schon ein Konto. Melde dich dort an und verbinde Google oder Apple im Profil.",
};
