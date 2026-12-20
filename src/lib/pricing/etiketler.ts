// Döküm metinleri: teklif ekranı ve PDF aynı fonksiyonları kullanır.
import type { DokumSatiri } from "./hesapla";
import type { FiyatHesapTuru } from "./sinirlar";

export const HESAP_TURU_ETIKETI: Record<FiyatHesapTuru, string> = {
  m2: "Metrekare",
  metre: "Metre",
  adet: "Adet",
  sabit: "Sabit",
};

export const DOKUM_BASLIKLARI = {
  kalem: "Kalem",
  miktar: "Miktar",
  birimFiyat: "Birim fiyat",
  tutar: "Tutar",
  toplam: "Toplam",
} as const;

const tamSayi = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const ondalik = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function kurusMetni(kurus: number): string {
  const isaret = kurus < 0 ? "-" : "";
  const mutlak = Math.abs(kurus);
  const lira = Math.trunc(mutlak / 100);
  const kalan = String(mutlak % 100).padStart(2, "0");
  return `${isaret}${tamSayi.format(lira)},${kalan} ₺`;
}

// Yalnız gösterim içindir; tutar hesabı miktarın tam sayı halinden yapılır.
export function miktarMetni(satir: Pick<DokumSatiri, "hesapTuru" | "miktar">): string {
  switch (satir.hesapTuru) {
    case "m2":
      return `${ondalik.format(satir.miktar / 1_000_000)} m²`;
    case "metre":
      return `${ondalik.format(satir.miktar / 1_000)} m`;
    case "adet":
      return `${tamSayi.format(satir.miktar)} adet`;
    case "sabit":
      return "Sabit";
  }
}

export function birimFiyatMetni(satir: Pick<DokumSatiri, "hesapTuru" | "birimFiyatKurus">): string {
  const fiyat = kurusMetni(satir.birimFiyatKurus);
  switch (satir.hesapTuru) {
    case "m2":
      return `${fiyat} / m²`;
    case "metre":
      return `${fiyat} / m`;
    case "adet":
      return `${fiyat} / adet`;
    case "sabit":
      return fiyat;
  }
}
