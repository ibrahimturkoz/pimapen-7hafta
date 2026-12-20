import type { TeklifPdfKalemi, TeklifPdfVerisi } from "./tur";

const gunBicimi = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const istanbulBicimi = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const mm = new Intl.NumberFormat("tr-TR");

const GUN_DESENI = /^\d{4}-\d{2}-\d{2}$/;

function gunTarihi(gun: string): Date {
  if (!GUN_DESENI.test(gun)) throw new RangeError("Gün YYYY-MM-DD biçiminde olmalı.");
  return new Date(`${gun}T00:00:00Z`);
}

// "2026-12-20" → "20 Aralık 2026"
export function gunMetni(gun: string): string {
  return gunBicimi.format(gunTarihi(gun));
}

export function istanbulGunu(an: Date): string {
  const parca = Object.fromEntries(istanbulBicimi.formatToParts(an).map((p) => [p.type, p.value]));
  return `${parca.year}-${parca.month}-${parca.day}`;
}

export function gunEkle(gun: string, sayi: number): string {
  const tarih = gunTarihi(gun);
  tarih.setUTCDate(tarih.getUTCDate() + sayi);
  return tarih.toISOString().slice(0, 10);
}

export function olcuMetni(k: Pick<TeklifPdfKalemi, "genislikMm" | "yukseklikMm">): string {
  return `${mm.format(k.genislikMm)} × ${mm.format(k.yukseklikMm)} mm`;
}

// Slug yalnız [a-z0-9-] içerir; dosya adı başlıkta kaçış gerektirmez.
export function pdfDosyaAdi(veri: Pick<TeklifPdfVerisi, "atolye" | "teklifTarihi">): string {
  return `teklif-${veri.atolye.slug}-${veri.teklifTarihi}.pdf`;
}
