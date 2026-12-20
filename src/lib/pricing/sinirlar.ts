// Veritabanı check kısıtlarıyla aynı sınırlar (teklif_kalemleri, fiyat_kurallari).

export const MAX_OLCU_MM = 20_000;
export const MAX_ADET = 1_000;
export const MAX_TUTAR_KURUS = 100_000_000_000;
export const MAX_SECENEK_MIKTARI = 100;
export const MAX_SECENEK_SAYISI = 20;
export const MAX_KURAL_SAYISI = 50;

// Veritabanı enum'u (fiyat_hesap_turu) bu listeyle birebir aynı olmalı.
export const FIYAT_HESAP_TURLERI = ["m2", "metre", "adet", "sabit"] as const;
export type FiyatHesapTuru = (typeof FIYAT_HESAP_TURLERI)[number];
