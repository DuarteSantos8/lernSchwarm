import bcrypt from "bcryptjs";

export function hashPasswort(pw: string) {
  return bcrypt.hash(pw, 12);
}

export function pruefePasswort(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}
