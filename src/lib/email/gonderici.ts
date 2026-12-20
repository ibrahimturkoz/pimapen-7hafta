// Resend yalnız hesapta SPF/DKIM ile doğrulanmış alan adından gönderir.
// Ücretsiz posta sağlayıcıları doğrulanamaz; bunlardan gönderim sahte gönderen gibi görünür ve reddedilir.
const ORTAK_SAGLAYICILAR = new Set([
  "gmail.com",
  "googlemail.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "icloud.com",
  "me.com",
  "yandex.com",
  "yandex.com.tr",
  "mail.ru",
  "proton.me",
  "protonmail.com",
]);

export function gonderenAlanAdi(gonderen: string): string | null {
  const eslesme = /@([a-z0-9.-]+)>?\s*$/i.exec(gonderen.trim());
  return eslesme?.[1]?.toLowerCase() ?? null;
}

export function gondericiAlanAdiUygunMu(gonderen: string): boolean {
  const alanAdi = gonderenAlanAdi(gonderen);
  return alanAdi !== null && alanAdi.includes(".") && !ORTAK_SAGLAYICILAR.has(alanAdi);
}
