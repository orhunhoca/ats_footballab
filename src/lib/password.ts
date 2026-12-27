export const MIN_PASSWORD_LENGTH = 8;

/** Geçici şifre üretir (karıştırılabilen 0/O, 1/l/I harfleri yok) */
export function generatePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

/** Yeni şifre uygun değilse Türkçe açıklama, uygunsa null */
export function passwordProblem(next: string, again: string): string | null {
  if (next.length < MIN_PASSWORD_LENGTH) return `Yeni şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalıdır.`;
  if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(next) || !/\d/.test(next)) return "Yeni şifrede en az bir harf ve bir rakam olmalıdır.";
  if (next !== again) return "İki şifre birbirinin aynısı değil.";
  return null;
}
