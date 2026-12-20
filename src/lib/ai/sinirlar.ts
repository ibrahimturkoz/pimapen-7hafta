export const AI_MODELI = "gemini-3.5-flash-lite";

export const MAX_TALEP_METNI = 1_000;
export const MAX_CEVAP_METNI = 100;

// Toplam süre: ilk deneme ve tekrar aynı 10 sn'yi paylaşır.
export const ZAMAN_ASIMI_MS = 10_000;
export const MAX_DENEME = 2;
export const MAX_CIKTI_TOKEN = 256;
// Şemaya uyan yanıt 1 KB'ı geçmez; fazlası bozuk sayılır.
export const MAX_HAM_CIKTI = 4_000;
