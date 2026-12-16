import { spawn } from "node:child_process";
import { prisma } from "@/lib/db";
import { MOCK_AI } from "@/lib/env";

export const dynamic = "force-dynamic";

function claudeVersion(): Promise<string | null> {
  return new Promise((resolve) => {
    const kind = spawn(/*turbopackIgnore: true*/ process.env.CLAUDE_BIN || "claude", ["--version"], { shell: false });
    let out = "";
    const t = setTimeout(() => {
      kind.kill();
      resolve(null);
    }, 10_000);
    kind.stdout.on("data", (d) => (out += d));
    kind.on("error", () => {
      clearTimeout(t);
      resolve(null);
    });
    kind.on("close", (code) => {
      clearTimeout(t);
      resolve(code === 0 ? out.trim() : null);
    });
  });
}

// Prüft Datenbank und Claude Code CLI
export async function GET() {
  let db = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = true;
  } catch {}
  const claude = await claudeVersion();
  const ok = db && (claude !== null || MOCK_AI);
  return Response.json(
    { ok, db, claude: claude ?? "nicht gefunden", mockAi: MOCK_AI },
    { status: ok ? 200 : 503 },
  );
}
