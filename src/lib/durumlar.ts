// Veritabanı enum'ları (teklif_durumu, siparis_durumu) bu listelerle birebir aynı olmalı.

export const TEKLIF_DURUMLARI = [
  "taslak",
  "gonderildi",
  "onaylandi",
  "reddedildi",
  "suresi_doldu",
] as const;

export const SIPARIS_DURUMLARI = ["alindi", "uretimde", "hazir", "teslim_edildi", "iptal"] as const;

export type TeklifDurumu = (typeof TEKLIF_DURUMLARI)[number];
export type SiparisDurumu = (typeof SIPARIS_DURUMLARI)[number];

export const TEKLIF_DURUM_ETIKETI: Record<TeklifDurumu, string> = {
  taslak: "Hazırlanıyor",
  gonderildi: "Gönderildi",
  onaylandi: "Onaylandı",
  reddedildi: "Reddedildi",
  suresi_doldu: "Süresi doldu",
};

export const SIPARIS_DURUM_ETIKETI: Record<SiparisDurumu, string> = {
  alindi: "Sipariş alındı",
  uretimde: "Üretimde",
  hazir: "Teslime hazır",
  teslim_edildi: "Teslim edildi",
  iptal: "İptal edildi",
};

// Veritabanındaki private.siparis_durum_gecisini_denetle tetikleyicisiyle aynı (migration 20261220200000).
export const SIPARIS_GECISLERI: Record<SiparisDurumu, readonly SiparisDurumu[]> = {
  alindi: ["uretimde", "iptal"],
  uretimde: ["hazir", "iptal"],
  hazir: ["teslim_edildi", "iptal"],
  teslim_edildi: [],
  iptal: [],
};

export function siparisGecisiGecerliMi(onceki: SiparisDurumu, yeni: SiparisDurumu): boolean {
  return SIPARIS_GECISLERI[onceki].includes(yeni);
}

// Bu durumlardan geri dönülemez; arayüz ayrıca onay ister.
export function sonDurumMu(durum: SiparisDurumu): boolean {
  return SIPARIS_GECISLERI[durum].length === 0;
}
