import { NextResponse } from "next/server";
import { basisUrl } from "@/lib/basis-url";
import { aktiveAnbieter, anmeldeUrl, istAnbieter, neuerZustand, OAUTH_COOKIE, packeZustand } from "@/lib/oauth";
import { aktuellerUser } from "@/lib/session";
import { oauthCookieOptionen } from "../cookie";

export async function GET(req: Request, ctx: RouteContext<"/api/auth/[anbieter]/start">) {
  const { anbieter } = await ctx.params;
  const basis = basisUrl(req);
  if (!istAnbieter(anbieter) || !aktiveAnbieter().includes(anbieter)) {
    return NextResponse.redirect(`${basis}/login?fehler=anbieter`);
  }
  let verbindenUserId: string | undefined;
  if (new URL(req.url).searchParams.get("verbinden") === "1") {
    const user = await aktuellerUser();
    if (!user) return NextResponse.redirect(`${basis}/login`);
    verbindenUserId = user.id;
  }
  const z = neuerZustand(anbieter, verbindenUserId);
  const res = NextResponse.redirect(anmeldeUrl(z, basis));
  res.cookies.set(OAUTH_COOKIE, packeZustand(z), oauthCookieOptionen());
  return res;
}
