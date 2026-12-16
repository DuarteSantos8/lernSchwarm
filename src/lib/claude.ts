import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { z } from "zod";

// Aufruf der Claude Code CLI im Nur-Lese-Modus (docs/SPEC.md Abschnitt 5).
// Fotos und Skripte sind nicht vertrauenswürdig: Claude darf nur Dateien im
// temporären Arbeitsordner lesen, nichts schreiben, nichts ausführen.

export class KiFehler extends Error {
  constructor(
    message: string,
    readonly detail?: string,
  ) {
    super(message);
    this.name = "KiFehler";
  }
}

export type ClaudeDatei = { name: string } & ({ quelle: string } | { inhalt: string | Buffer });

type Optionen<T extends z.ZodType> = {
  prompt: string;
  files: ClaudeDatei[];
  schema: T;
  jsonSchema: object;
  timeoutMs?: number;
};

const TIMEOUT_MS = Number(process.env.CLAUDE_TIMEOUT_MS) || 120_000;

// Alle Werkzeuge ausser Read verbieten
const VERBOTEN = [
  "Bash",
  "Edit",
  "Write",
  "MultiEdit",
  "NotebookEdit",
  "WebFetch",
  "WebSearch",
  "Task",
  "Agent",
  "Glob",
  "Grep",
  "TodoWrite",
];

// Einfache Warteschlange: höchstens ein Claude-Aufruf gleichzeitig (Abo-Limit schonen)
let kette: Promise<unknown> = Promise.resolve();
function inWarteschlange<T>(fn: () => Promise<T>): Promise<T> {
  const lauf = kette.then(fn, fn);
  kette = lauf.catch(() => undefined);
  return lauf;
}

export function claudeArgumente(jsonSchema: object): string[] {
  const args = [
    "-p",
    "--output-format",
    "json",
    "--tools",
    "Read",
    "--allowedTools",
    "Read",
    "--disallowedTools",
    ...VERBOTEN,
    "--max-turns",
    "5",
    "--restricted",
    "--safe-mode",
    "--strict-mcp-config",
    "--no-session-persistence",
    "--json-schema",
    JSON.stringify(jsonSchema),
  ];
  if (process.env.CLAUDE_MODEL) args.push("--model", process.env.CLAUDE_MODEL);
  return args;
}

// Nur die nötigen Umgebungsvariablen an den Kindprozess weitergeben
function kindUmgebung(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {
    PATH: process.env.PATH,
    HOME: process.env.CLAUDE_HOME || process.env.HOME,
    LANG: "C.UTF-8",
    DISABLE_AUTOUPDATER: "1",
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
  };
  if (process.env.CLAUDE_CODE_OAUTH_TOKEN) {
    env.CLAUDE_CODE_OAUTH_TOKEN = process.env.CLAUDE_CODE_OAUTH_TOKEN;
  }
  return env;
}

const CliAntwort = z.object({
  is_error: z.boolean().optional(),
  subtype: z.string().optional(),
  result: z.string().optional(),
  structured_output: z.unknown().optional(),
});

// JSON aus dem Text holen, falls kein structured_output kommt
function jsonAusText(text: string): unknown {
  const block = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const kandidat = block ? block[1] : text;
  const start = kandidat.indexOf("{");
  const ende = kandidat.lastIndexOf("}");
  if (start < 0 || ende <= start) throw new KiFehler("Die KI hat kein JSON geliefert.");
  return JSON.parse(kandidat.slice(start, ende + 1));
}

function starteProzess(args: string[], prompt: string, cwd: string, timeoutMs: number) {
  return new Promise<string>((resolve, reject) => {
    // spawn ohne Shell: Argumente werden nie von einer Shell ausgewertet
    const kind = spawn(/*turbopackIgnore: true*/ process.env.CLAUDE_BIN || "claude", args, {
      cwd,
      env: kindUmgebung() as NodeJS.ProcessEnv,
      shell: false,
      stdio: ["pipe", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    let abgebrochen = false;
    const timer = setTimeout(() => {
      abgebrochen = true;
      kind.kill("SIGTERM");
      setTimeout(() => kind.kill("SIGKILL"), 3000).unref();
    }, timeoutMs);

    kind.stdout.on("data", (d) => (out += d));
    kind.stderr.on("data", (d) => (err += d));
    kind.on("error", (e) => {
      clearTimeout(timer);
      reject(new KiFehler("Claude Code ist auf dem Server nicht verfügbar.", e.message));
    });
    kind.on("close", (code) => {
      clearTimeout(timer);
      if (abgebrochen) {
        reject(new KiFehler("Die KI hat zu lange gebraucht. Versuch es nochmals."));
      } else if (code !== 0 && !out.trim()) {
        reject(new KiFehler("Claude Code ist mit einem Fehler beendet worden.", err.slice(-2000)));
      } else {
        resolve(out);
      }
    });
    // Prompt über stdin, damit er nie als Option gelesen wird
    kind.stdin.end(prompt);
  });
}

export async function runClaude<T extends z.ZodType>(opt: Optionen<T>): Promise<z.infer<T>> {
  return inWarteschlange(async () => {
    const ordner = path.join(os.tmpdir(), `lernschwarm-${crypto.randomUUID()}`);
    await fs.mkdir(ordner, { recursive: true, mode: 0o700 });
    try {
      for (const f of opt.files) {
        // Nur einfache Dateinamen, keine Pfade
        const ziel = path.join(/*turbopackIgnore: true*/ ordner, path.basename(f.name));
        if ("quelle" in f) await fs.copyFile(f.quelle, ziel);
        else await fs.writeFile(ziel, f.inhalt);
      }
      const roh = await starteProzess(
        claudeArgumente(opt.jsonSchema),
        opt.prompt,
        ordner,
        opt.timeoutMs ?? TIMEOUT_MS,
      );

      let cli: z.infer<typeof CliAntwort>;
      try {
        cli = CliAntwort.parse(JSON.parse(roh));
      } catch {
        throw new KiFehler("Antwort von Claude Code war nicht lesbar.", roh.slice(0, 2000));
      }
      if (cli.is_error || (cli.subtype && cli.subtype !== "success")) {
        const text = cli.result ?? cli.subtype ?? "";
        if (/log ?in|auth|token|credential/i.test(text)) {
          throw new KiFehler("Claude Code ist auf dem Server nicht angemeldet.", text);
        }
        if (/limit|quota|rate/i.test(text)) {
          throw new KiFehler("Das Nutzungslimit ist gerade erreicht. Versuch es später nochmals.", text);
        }
        throw new KiFehler("Die KI konnte die Aufgabe nicht abschliessen.", text);
      }

      const daten = cli.structured_output ?? jsonAusText(cli.result ?? "");
      const geprueft = opt.schema.safeParse(daten);
      if (!geprueft.success) {
        throw new KiFehler("Die Antwort der KI hatte ein unerwartetes Format.", JSON.stringify(daten).slice(0, 2000));
      }
      return geprueft.data;
    } finally {
      await fs.rm(ordner, { recursive: true, force: true });
    }
  });
}
