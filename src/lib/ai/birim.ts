import { MAX_OLCU_MM } from "@/lib/pricing/sinirlar";

export const OLCU_BIRIMLERI = ["mm", "cm", "m"] as const;
export type OlcuBirimi = (typeof OLCU_BIRIMLERI)[number];

const CARPAN: Record<OlcuBirimi, number> = { mm: 1, cm: 10, m: 1_000 };

// Birim dönüşümü AI'da değil burada yapılır. Geçersiz ya da sınır dışıysa null.
export function mmyeCevir(deger: number, birim: OlcuBirimi): number | null {
  if (!Number.isFinite(deger) || deger <= 0) return null;
  const mm = Math.round(deger * CARPAN[birim]);
  return mm >= 1 && mm <= MAX_OLCU_MM ? mm : null;
}

const BIRIM_ESLESMESI: Record<string, OlcuBirimi> = {
  mm: "mm",
  milimetre: "mm",
  cm: "cm",
  santim: "cm",
  santimetre: "cm",
  m: "m",
  mt: "m",
  metre: "m",
};

export type OlcuOkuma = { ok: true; mm: number } | { ok: false; neden: "birim_yok" | "gecersiz" };

// "120 cm", "1,5 m", "1200mm". Birimsiz sayı belirsizdir (120 cm mi, 120 mm mi?), sorulur.
export function olcuMetniniOku(metin: string): OlcuOkuma {
  const eslesme = metin
    .trim()
    .toLocaleLowerCase("tr")
    .match(/^(\d{1,6}(?:[.,]\d{1,3})?)\s*([a-zçğıöşü]*)\.?$/u);
  if (!eslesme) return { ok: false, neden: "gecersiz" };
  const [, sayi = "", birimMetni] = eslesme;
  if (!birimMetni) return { ok: false, neden: "birim_yok" };
  const birim = BIRIM_ESLESMESI[birimMetni];
  if (!birim) return { ok: false, neden: "gecersiz" };
  const mm = mmyeCevir(Number(sayi.replace(",", ".")), birim);
  return mm === null ? { ok: false, neden: "gecersiz" } : { ok: true, mm };
}
