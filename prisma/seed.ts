import "dotenv/config";
import { prisma } from "../src/lib/db";
import { seed } from "../src/lib/seed";

// npm run db:seed
async function main() {
  const pw = process.env.SEED_PASSWORD;
  if (!pw) throw new Error("SEED_PASSWORD fehlt in .env");
  await seed(prisma, pw);
  console.log("Seed fertig: lernende@lernschwarm.local, lehrperson@lernschwarm.local, Modul M245");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
