import { z } from "zod";
import {
  FIYAT_HESAP_TURLERI,
  MAX_OLCU_MM,
  tlMetnindenKurus,
  type FiyatHesapTuru,
} from "@/lib/pricing";

// Katalog ve AI en fazla 50 ürün okur (lib/talep/katalog.ts).
export const MAX_URUN = 50;

export type FormDurumu = {
  tamam?: string;
  hata?: string;
  alanHatalari?: Partial<Record<string, string>>;
  // Hata sonrası form sıfırlanır; kullanıcının yazdıkları buradan geri gelir.
  degerler?: Record<string, string>;
};

const HARF_KARSILIGI: Record<string, string> = {
  ç: "c",
  ğ: "g",
  ı: "i",
  ö: "o",
  ş: "s",
  ü: "u",
};

// Kod kullanıcıdan alınmaz, addan üretilir ve sonra değişmez: AI ve eski tekliflerin seçenekleri
// bu kodla eşleşir. "Açılır kanat (adet)" → "acilir_kanat_adet"
export function kodUret(ad: string): string | null {
  const kod = ad
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (h) => HARF_KARSILIGI[h] ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40)
    .replace(/_+$/, "");
  return kod.length >= 2 ? kod : null;
}

const metin = (form: FormData, alan: string) => {
  const deger = form.get(alan);
  return typeof deger === "string" ? deger : "";
};

export function formDegerleri(form: FormData, alanlar: readonly string[]): Record<string, string> {
  return Object.fromEntries(alanlar.map((a) => [a, metin(form, a).slice(0, 600)]));
}

const adSemasi = z
  .string()
  .trim()
  .min(2, "Ad en az 2 karakter olsun.")
  .max(80, "Ad en fazla 80 karakter olsun; kısaltın.");

const mmSemasi = z.coerce
  .number({ error: "Ölçüyü milimetre olarak, yalnız rakamla yazın." })
  .int("Ölçüyü milimetre olarak, küsuratsız yazın.")
  .min(1, "Ölçü en az 1 mm olsun.")
  .max(MAX_OLCU_MM, `Ölçü en fazla ${MAX_OLCU_MM.toLocaleString("tr-TR")} mm olabilir.`);

export const URUN_ALANLARI = [
  "ad",
  "aciklama",
  "minGenislikMm",
  "maxGenislikMm",
  "minYukseklikMm",
  "maxYukseklikMm",
] as const;

export const urunSemasi = z
  .object({
    ad: adSemasi,
    aciklama: z
      .string()
      .trim()
      .max(500, "Açıklama en fazla 500 karakter olsun; kısaltın.")
      .transform((a) => a || null),
    minGenislikMm: mmSemasi,
    maxGenislikMm: mmSemasi,
    minYukseklikMm: mmSemasi,
    maxYukseklikMm: mmSemasi,
  })
  .superRefine((u, ctx) => {
    if (u.minGenislikMm > u.maxGenislikMm) {
      ctx.addIssue({
        code: "custom",
        path: ["maxGenislikMm"],
        message: "En büyük genişlik, en küçük genişlikten az olamaz.",
      });
    }
    if (u.minYukseklikMm > u.maxYukseklikMm) {
      ctx.addIssue({
        code: "custom",
        path: ["maxYukseklikMm"],
        message: "En büyük yükseklik, en küçük yükseklikten az olamaz.",
      });
    }
  });

export const KURAL_ALANLARI = ["ad", "hesapTuru", "birimFiyat", "zorunlu"] as const;

export const kuralSemasi = z.object({
  ad: adSemasi,
  hesapTuru: z.enum(FIYAT_HESAP_TURLERI, { error: "Fiyatın neye göre hesaplanacağını seçin." }),
  birimFiyat: z.string().transform((m, ctx) => {
    const kurus = tlMetnindenKurus(m);
    if (kurus === null) {
      ctx.addIssue({
        code: "custom",
        message: "Fiyatı TL olarak yazın, en fazla 2 kuruş hanesiyle. Örnek: 1.250,50",
      });
      return z.NEVER;
    }
    return kurus;
  }),
  zorunlu: z
    .literal("evet")
    .nullable()
    .transform((secim) => secim === "evet"),
});

export const idSemasi = z.uuid();

export const aktiflikSemasi = z.object({
  tur: z.enum(["urun", "kural"]),
  id: z.uuid(),
  aktif: z.enum(["evet", "hayir"]).transform((a) => a === "evet"),
  onay: z.literal("evet").nullable(),
});

export function alanHatalari(error: z.ZodError): Partial<Record<string, string>> {
  const hatalar: Partial<Record<string, string>> = {};
  for (const sorun of error.issues) {
    const alan = String(sorun.path[0] ?? "");
    if (alan && !hatalar[alan]) hatalar[alan] = sorun.message;
  }
  return hatalar;
}

// Hesap türünün kullanıcıya açıklaması; formül lib/pricing'dedir.
export const HESAP_TURU_ACIKLAMASI: Record<FiyatHesapTuru, string> = {
  m2: "Metrekare: genişlik × yükseklik × adet",
  metre: "Metre: genişlik × adet",
  adet: "Adet: ürün başına miktar × adet",
  sabit: "Sabit: teklif kalemine bir kez",
};
