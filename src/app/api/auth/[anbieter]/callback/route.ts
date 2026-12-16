import { NextResponse } from "next/server";
import { userFuerIdentitaet } from "@/lib/anmeldung";
import { basisUrl } from "@/lib/basis-url";
import { prisma } from "@/lib/db";
import { istAnbieter, leseZustand, OAUTH_COOKIE, tauscheCode } from "@/lib/oauth";
import { sessionCookie, startseite } from "@/lib/session";
import { oauthCookieOptionen } from "../cookie";

type Ctx = RouteContext<"/api/auth/[anbieter]/callback">;

// Google kommt per GET zurück, Apple per POST (form_post)
export async function GET(req: Request, ctx: Ctx) {
  const p = new URL(req.url).searchParams;
  return weiter(req, ctx, { code: p.get("code"), state: p.get("state"), error: p.get("error"), user: null });
}

export async function POST(req: Request, ctx: Ctx) {
  const fd = await req.formData();
  const s = (k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : null);
  return weiter(req, ctx, { code: s("code"), state: s("state"), error: s("error"), user: s("user") });
}

async function weiter(
  req: Request,
  ctx: Ctx,
  q: { code: string | null; state: string | null; error: string | null; user: string | null },
) {
  const { anbieter } = await ctx.params;
  const basis = basisUrl(req);
  const cookie = req.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(`${OAUTH_COOKIE}=`))
    ?.slice(OAUTH_COOKIE.length + 1);
  const z = leseZustand(cookie ? decodeURIComponent(cookie) : undefined);

  const zurueck = (pfad: string) => {
    const res = NextResponse.redirect(`${basis}${pfad}`, 303);
    res.cookies.set(OAUTH_COOKIE, "", { ...oauthCookieOptionen(), maxAge: 0 });
    return res;
  };
  const fehlerZiel = z?.verbindenUserId ? "/konto" : "/login";

  if (q.error) return zurueck(`${fehlerZiel}?fehler=abgebrochen`);
  if (!istAnbieter(anbieter) || !z || z.anbieter !== anbieter || !q.state || q.state !== z.state || !q.code) {
    return zurueck(`${fehlerZiel}?fehler=sitzung`);
  }

  try {
    const id = await tauscheCode(z, q.code, basis, q.user);
    const ergebnis = await userFuerIdentitaet(id, z.verbindenUserId);
    if ("fehler" in ergebnis) return zurueck(`${fehlerZiel}?fehler=${ergebnis.fehler}`);
    if (z.verbindenUserId) return zurueck("/konto?verbunden=1");
    const user = await prisma.user.findUniqueOrThrow({ where: { id: ergebnis.userId } });
    const res = zurueck(startseite(user));
    const c = sessionCookie(user.id);
    res.cookies.set(c.name, c.value, c.options);
    return res;
  } catch (e) {
    console.error(`[oauth:${anbieter}]`, e);
    return zurueck(`${fehlerZiel}?fehler=anbieter`);
  }
}
