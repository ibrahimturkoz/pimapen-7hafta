export const FIYAT_HATA_KODLARI = [
  "TALEP_GECERSIZ",
  "OLCU_GECERSIZ",
  "OLCU_ARALIK_DISI",
  "ADET_GECERSIZ",
  "SECENEK_GECERSIZ",
  "BILINMEYEN_SECENEK",
  "SECENEK_MIKTARI_GECERSIZ",
  "FIYAT_KURALI_GECERSIZ",
  "ZORUNLU_KURAL_YOK",
  "TUTAR_SINIR_ASIMI",
] as const;

export type FiyatHataKodu = (typeof FIYAT_HATA_KODLARI)[number];

export const FIYAT_HATA_MESAJI: Record<FiyatHataKodu, string> = {
  TALEP_GECERSIZ: "Talep bilgileri okunamadı. Lütfen formu yeniden doldurun.",
  OLCU_GECERSIZ: "Ölçüler 1 ile 20.000 mm arasında tam sayı olmalı.",
  OLCU_ARALIK_DISI: "Bu ölçü, ürünün üretilebilir aralığının dışında.",
  ADET_GECERSIZ: "Adet 1 ile 1.000 arasında tam sayı olmalı.",
  SECENEK_GECERSIZ: "Seçenekler okunamadı. Lütfen seçimlerinizi kontrol edin.",
  BILINMEYEN_SECENEK: "Bu ürün için tanımlı olmayan bir seçenek seçildi.",
  SECENEK_MIKTARI_GECERSIZ: "Bu seçenek için miktar girilemez; yalnız seçilebilir.",
  FIYAT_KURALI_GECERSIZ: "Ürünün fiyat tanımı hatalı. Lütfen atölyeyle iletişime geçin.",
  ZORUNLU_KURAL_YOK: "Bu ürün için henüz fiyat tanımlanmamış.",
  TUTAR_SINIR_ASIMI: "Tutar teklif sınırını aşıyor. Lütfen atölyeyle görüşün.",
};

export type FiyatHatasi = {
  kod: FiyatHataKodu;
  mesaj: string;
  alan?: "genislikMm" | "yukseklikMm" | "adet" | "secenekler";
};

export function fiyatHatasi(kod: FiyatHataKodu, alan?: FiyatHatasi["alan"]): FiyatHatasi {
  return alan
    ? { kod, mesaj: FIYAT_HATA_MESAJI[kod], alan }
    : { kod, mesaj: FIYAT_HATA_MESAJI[kod] };
}
