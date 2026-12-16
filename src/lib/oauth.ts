import "server-only";
import crypto from "node:crypto";
import { createRemoteJWKSet, importPKCS8, jwtVerify, SignJWT } from "jose";
import { sessionSecret } from "@/lib/env";

// Anmelden mit Google und Apple (OpenID Connect, Authorization Code Flow).
// Ein Anbieter ist nur aktiv, wenn seine Zugangsdaten in der .env stehen.

export type Anbieter = "google" | "apple";

export type Identitaet = {
  anbieter: Anbieter;
  anbieterId: string;
  email: string | null;
  emailBestaetigt: boolean;
  name: string | null;
};

const env = (n: string) => process.env[n]?.trim() || "";

export function appUrl(fallback: string): string {
  return (env("APP_URL") || fallback).replace(/\/$/, "");
}

export function aktiveAnbieter(): Anbieter[] {
  const a: Anbieter[] = [];
  if (env("APPLE_CLIENT_ID") && env("APPLE_TEAM_ID") && env("APPLE_KEY_ID") && env("APPLE_PRIVATE_KEY")) a.push("apple");
  if (env("GOOGLE_CLIENT_ID") && env("GOOGLE_CLIENT_SECRET")) a.push("google");
  return a;
}

export function istAnbieter(x: string): x is Anbieter {
  return x === "google" || x === "apple";
}

export const callbackPfad = (a: Anbieter) => `/api/auth/${a}/callback`;

// ---------- Zwischenzustand (state, nonce, PKCE) im signierten Cookie ----------

export const OAUTH_COOKIE = "ls_oauth";

export type OAuthZustand = {
  anbieter: Anbieter;
  state: string;
  nonce: string;
  verifier: string;
  // gesetzt, wenn ein angemeldeter User einen weiteren Anbieter verbindet
  verbindenUserId?: string;
  ablauf: number;
};

const zufall = () => crypto.randomBytes(24).toString("base64url");

function signiere(daten: string) {
  return crypto.createHmac("sha256", sessionSecret()).update(`oauth:${daten}`).digest("base64url");
}

export function neuerZustand(anbieter: Anbieter, verbindenUserId?: string): OAuthZustand {
  return { anbieter, state: zufall(), nonce: zufall(), verifier: zufall() + zufall(), verbindenUserId, ablauf: Date.now() + 10 * 60 * 1000 };
}

export function packeZustand(z: OAuthZustand): string {
  const daten = Buffer.from(JSON.stringify(z)).toString("base64url");
  return `${daten}.${signiere(daten)}`;
}

export function leseZustand(wert: string | undefined): OAuthZustand | null {
  if (!wert) return null;
  const [daten, sig] = wert.split(".");
  if (!daten || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(signiere(daten));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const z = JSON.parse(Buffer.from(daten, "base64url").toString()) as OAuthZustand;
    return z.ablauf > Date.now() ? z : null;
  } catch {
    return null;
  }
}

// ---------- Weiterleitung zum Anbieter ----------

export function anmeldeUrl(z: OAuthZustand, basis: string): string {
  const redirectUri = basis + callbackPfad(z.anbieter);
  if (z.anbieter === "google") {
    const p = new URLSearchParams({
      client_id: env("GOOGLE_CLIENT_ID"),
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state: z.state,
      nonce: z.nonce,
      code_challenge: crypto.createHash("sha256").update(z.verifier).digest("base64url"),
      code_challenge_method: "S256",
      prompt: "select_account",
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
  }
  // Apple schickt das Ergebnis per POST (form_post), sobald name/email verlangt werden
  const p = new URLSearchParams({
    client_id: env("APPLE_CLIENT_ID"),
    redirect_uri: redirectUri,
    response_type: "code",
    response_mode: "form_post",
    scope: "name email",
    state: z.state,
    nonce: z.nonce,
  });
  return `https://appleid.apple.com/auth/authorize?${p}`;
}

// ---------- Code gegen Token tauschen und id_token prüfen ----------

const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const APPLE_JWKS = createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys"));

async function appleClientSecret(): Promise<string> {
  const key = await importPKCS8(env("APPLE_PRIVATE_KEY").replace(/\\n/g, "\n"), "ES256");
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: env("APPLE_KEY_ID") })
    .setIssuer(env("APPLE_TEAM_ID"))
    .setSubject(env("APPLE_CLIENT_ID"))
    .setAudience("https://appleid.apple.com")
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(key);
}

export async function tauscheCode(
  z: OAuthZustand,
  code: string,
  basis: string,
  appleUser?: string | null,
): Promise<Identitaet> {
  const redirectUri = basis + callbackPfad(z.anbieter);
  const google = z.anbieter === "google";
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: google ? env("GOOGLE_CLIENT_ID") : env("APPLE_CLIENT_ID"),
    client_secret: google ? env("GOOGLE_CLIENT_SECRET") : await appleClientSecret(),
    ...(google ? { code_verifier: z.verifier } : {}),
  });
  const res = await fetch(google ? "https://oauth2.googleapis.com/token" : "https://appleid.apple.com/auth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => ({}))) as { id_token?: string; error?: string };
  if (!res.ok || !json.id_token) throw new Error(`Token-Tausch fehlgeschlagen: ${json.error ?? res.status}`);

  const { payload } = await jwtVerify(json.id_token, google ? GOOGLE_JWKS : APPLE_JWKS, {
    issuer: google ? ["https://accounts.google.com", "accounts.google.com"] : "https://appleid.apple.com",
    audience: google ? env("GOOGLE_CLIENT_ID") : env("APPLE_CLIENT_ID"),
  });
  if (payload.nonce !== z.nonce) throw new Error("nonce stimmt nicht");
  if (!payload.sub) throw new Error("sub fehlt");

  const email = typeof payload.email === "string" ? payload.email.toLowerCase() : null;
  const bestaetigt = payload.email_verified === true || payload.email_verified === "true";

  let name: string | null = typeof payload.name === "string" ? payload.name : null;
  // Apple liefert den Namen nur beim allerersten Login, im Formularfeld "user"
  if (!google && appleUser) {
    try {
      const u = JSON.parse(appleUser) as { name?: { firstName?: string; lastName?: string } };
      name = [u.name?.firstName, u.name?.lastName].filter(Boolean).join(" ") || null;
    } catch {
      /* egal */
    }
  }
  return { anbieter: z.anbieter, anbieterId: payload.sub, email, emailBestaetigt: bestaetigt, name };
}

export const ANBIETER_NAME: Record<Anbieter, string> = { google: "Google", apple: "Apple" };
