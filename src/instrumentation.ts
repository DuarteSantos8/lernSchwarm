// Beim Serverstart: leere Datenbank automatisch mit dem Seed füllen (praktisch im Docker-Container)
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.SEED_PASSWORD || process.env.AUTO_SEED === "0") return;
  const { prisma } = await import("@/lib/db");
  const { seed } = await import("@/lib/seed");
  try {
    if ((await prisma.user.count()) === 0) {
      await seed(prisma, process.env.SEED_PASSWORD);
      console.log("[seed] Leere Datenbank mit Seed gefüllt.");
    }
  } catch (e) {
    console.error("[seed] fehlgeschlagen", e);
  }
}
