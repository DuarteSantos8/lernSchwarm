import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { sessionSecret } from "@/lib/env";
import type { Rolle } from "@/generated/prisma/enums";

// Session = signiertes, httpOnly Cookie "<userId>.<ablauf>.<signatur>"
const COOKIE = "ls_session";
const DAUER_S = 60 * 60 * 24 * 14;

function signiere(daten: string) {
  return crypto.createHmac("sha256", sessionSecret()).update(daten).digest("base64url");
}

export async function setzeSession(userId: string) {
  const ablauf = Math.floor(Date.now() / 1000) + DAUER_S;
  const daten = `${userId}.${ablauf}`;
  const jar = await cookies();
  jar.set(COOKIE, `${daten}.${signiere(daten)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "0",
    path: "/",
    maxAge: DAUER_S,
  });
}

export async function loescheSession() {
  (await cookies()).delete(COOKIE);
}

function leseCookie(wert: string | undefined): string | null {
  if (!wert) return null;
  const teile = wert.split(".");
  if (teile.length !== 3) return null;
  const [userId, ablauf, sig] = teile;
  const erwartet = signiere(`${userId}.${ablauf}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(erwartet);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(ablauf) < Date.now() / 1000) return null;
  return userId;
}

export async function aktuellerUser() {
  const userId = leseCookie((await cookies()).get(COOKIE)?.value);
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, role: true },
  });
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof aktuellerUser>>>;

// Für Seiten und Server Actions: ohne Login → /login, falsche Rolle → Startseite der Rolle
export async function brauchtUser(rolle?: Rolle): Promise<SessionUser> {
  const user = await aktuellerUser();
  if (!user) redirect("/login");
  if (rolle && user.role !== rolle) redirect(startseite(user.role));
  return user;
}

export function startseite(rolle: Rolle) {
  return rolle === "LEHRPERSON" ? "/lehrperson" : "/";
}
