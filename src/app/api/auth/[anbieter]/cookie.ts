// Apple schickt den Rückweg als Cross-Site-POST: dafür braucht das Cookie SameSite=None (nur mit HTTPS möglich)
export function oauthCookieOptionen() {
  const sicher = process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "0";
  return {
    httpOnly: true,
    secure: sicher,
    sameSite: sicher ? ("none" as const) : ("lax" as const),
    path: "/api/auth",
    maxAge: 600,
  };
}
