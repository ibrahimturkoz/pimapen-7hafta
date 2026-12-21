// İstek gövdesi üst sınırları (bayt). Talep metni 1.000 karakter, Türkçe karakter 2 bayta kadar.
export const MAX_OKU_GOVDESI = 4_096;
export const MAX_TEKLIF_GOVDESI = 8_192;
export const MAX_ONAY_GOVDESI = 256;

// IP başına, sabit pencere. AI çağrısı pahalı olduğu için daha sıkı.
// PDF üretimi CPU harcar; takip kodu denemesini de yavaşlatır.
// Takip sayfası ve onay da takip kodu denemesine karşı sınırlıdır.
// Usta girişi şifre denemesine karşı; Supabase Auth'un kendi sınırına ek olarak.
// Teklif sayfası her açılışta secret key ile katalog okur; gerçek müşteriye takılmayacak kadar geniş.
// okuGenel: IP'den bağımsız toplam AI çağrısı tavanı (çok adresten gelen maliyet saldırısı).
// girisHesap: tek hesaba farklı adreslerden şifre denemesi.
export const HIZ_SINIRLARI = {
  katalog: { limit: 120, pencereSn: 600 },
  oku: { limit: 10, pencereSn: 600 },
  okuGenel: { limit: 300, pencereSn: 600 },
  teklif: { limit: 5, pencereSn: 600 },
  pdf: { limit: 20, pencereSn: 600 },
  takip: { limit: 60, pencereSn: 600 },
  onay: { limit: 10, pencereSn: 600 },
  giris: { limit: 10, pencereSn: 600 },
  girisHesap: { limit: 10, pencereSn: 600 },
} as const;

export type HizSiniriTuru = keyof typeof HIZ_SINIRLARI;
