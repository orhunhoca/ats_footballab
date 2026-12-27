/**
 * Yerel takvim gününü YYYY-AA-GG olarak verir.
 * `toISOString()` UTC'ye çevirdiği için Türkiye'de gece yarısı–03:00 arası (ve takvimden seçilen günler)
 * bir ÖNCEKİ güne kayar; tarih alanlarında her zaman bunu kullanın.
 */
export function localDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Bugünden n gün sonrası */
export function localDatePlusDays(days: number, from: Date = new Date()): string {
  return localDate(new Date(from.getFullYear(), from.getMonth(), from.getDate() + days));
}
