import { z } from "zod";
import { fiyatHatasi, type FiyatHatasi } from "./hatalar";
import {
  FIYAT_HESAP_TURLERI,
  MAX_ADET,
  MAX_KURAL_SAYISI,
  MAX_OLCU_MM,
  MAX_SECENEK_MIKTARI,
  MAX_SECENEK_SAYISI,
  MAX_TUTAR_KURUS,
  type FiyatHesapTuru,
} from "./sinirlar";
import { kurusaYuvarla } from "./yuvarlama";

const kodSemasi = z.string().regex(/^[a-z0-9_]{2,40}$/);
const olcuSemasi = z.int().min(1).max(MAX_OLCU_MM);

// İstemciden ya da AI'dan gelir. Tanımsız alanlar (ör. fiyat, toplam) atılır.
export const fiyatTalebiSemasi = z.object({
  genislikMm: olcuSemasi,
  yukseklikMm: olcuSemasi,
  adet: z.int().min(1).max(MAX_ADET),
  // true: seçildi. Sayı: ürün başına miktar (yalnız "adet" türü kurallarda 1'den büyük olabilir).
  secenekler: z
    .record(kodSemasi, z.union([z.boolean(), z.int().min(0).max(MAX_SECENEK_MIKTARI)]))
    .refine((s) => Object.keys(s).length <= MAX_SECENEK_SAYISI)
    .default({}),
});

export type FiyatTalebi = z.input<typeof fiyatTalebiSemasi>;

// Sunucuda veritabanından okunur; yine de bozuk veriye karşı doğrulanır.
const fiyatKuraliSemasi = z.object({
  kod: kodSemasi,
  ad: z.string().min(1).max(80),
  hesapTuru: z.enum(FIYAT_HESAP_TURLERI),
  birimFiyatKurus: z.int().min(0).max(MAX_TUTAR_KURUS),
  zorunlu: z.boolean(),
});

const katalogSemasi = z.object({
  urun: z
    .object({
      minGenislikMm: olcuSemasi,
      maxGenislikMm: olcuSemasi,
      minYukseklikMm: olcuSemasi,
      maxYukseklikMm: olcuSemasi,
    })
    .refine((u) => u.minGenislikMm <= u.maxGenislikMm && u.minYukseklikMm <= u.maxYukseklikMm),
  kurallar: z
    .array(fiyatKuraliSemasi)
    .max(MAX_KURAL_SAYISI)
    .refine((k) => new Set(k.map((kural) => kural.kod)).size === k.length),
});

export type FiyatKurali = z.infer<typeof fiyatKuraliSemasi>;
export type FiyatKatalogu = z.infer<typeof katalogSemasi>;

export type DokumSatiri = {
  kod: string;
  ad: string;
  hesapTuru: FiyatHesapTuru;
  birimFiyatKurus: number;
  // Birim hesap türüne göre: m2 → mm², metre → mm, adet → adet, sabit → 1.
  miktar: number;
  tutarKurus: number;
};

export type FiyatSonucu =
  { ok: true; satirlar: DokumSatiri[]; toplamKurus: number } | { ok: false; hata: FiyatHatasi };

const PAYDA: Record<FiyatHesapTuru, bigint> = {
  m2: 1_000_000n,
  metre: 1_000n,
  adet: 1n,
  sabit: 1n,
};

function hata(...args: Parameters<typeof fiyatHatasi>): FiyatSonucu {
  return { ok: false, hata: fiyatHatasi(...args) };
}

function talepHatasi(error: z.ZodError): FiyatSonucu {
  const alan = error.issues[0]?.path[0];
  if (alan === "genislikMm" || alan === "yukseklikMm") return hata("OLCU_GECERSIZ", alan);
  if (alan === "adet") return hata("ADET_GECERSIZ", "adet");
  if (alan === "secenekler") return hata("SECENEK_GECERSIZ", "secenekler");
  return hata("TALEP_GECERSIZ");
}

function satirMiktari(
  hesapTuru: FiyatHesapTuru,
  talep: { genislikMm: number; yukseklikMm: number; adet: number },
  urunBasiMiktar: number,
): number {
  switch (hesapTuru) {
    case "m2":
      return talep.genislikMm * talep.yukseklikMm * talep.adet;
    case "metre":
      return talep.genislikMm * talep.adet;
    case "adet":
      return urunBasiMiktar * talep.adet;
    case "sabit":
      return 1;
  }
}

function siralama(a: FiyatKurali, b: FiyatKurali): number {
  if (a.zorunlu !== b.zorunlu) return a.zorunlu ? -1 : 1;
  return a.kod < b.kod ? -1 : a.kod > b.kod ? 1 : 0;
}

// Saf ve senkron: veritabanı, ağ ve AI erişimi yok. Aynı girdi her zaman aynı sonucu verir.
// "sabit" türü kalem başına bir kez eklenir, adetle çarpılmaz.
export function fiyatHesapla(talepGirdisi: unknown, katalogGirdisi: FiyatKatalogu): FiyatSonucu {
  const katalog = katalogSemasi.safeParse(katalogGirdisi);
  if (!katalog.success) return hata("FIYAT_KURALI_GECERSIZ");

  const talep = fiyatTalebiSemasi.safeParse(talepGirdisi);
  if (!talep.success) return talepHatasi(talep.error);

  const { urun, kurallar } = katalog.data;
  const { genislikMm, yukseklikMm, adet, secenekler } = talep.data;

  if (genislikMm < urun.minGenislikMm || genislikMm > urun.maxGenislikMm) {
    return hata("OLCU_ARALIK_DISI", "genislikMm");
  }
  if (yukseklikMm < urun.minYukseklikMm || yukseklikMm > urun.maxYukseklikMm) {
    return hata("OLCU_ARALIK_DISI", "yukseklikMm");
  }

  const kuralByKod = new Map(kurallar.map((kural) => [kural.kod, kural]));
  for (const [kod, deger] of Object.entries(secenekler)) {
    const kural = kuralByKod.get(kod);
    if (!kural) return hata("BILINMEYEN_SECENEK", "secenekler");
    if (typeof deger === "number" && deger > 1 && kural.hesapTuru !== "adet") {
      return hata("SECENEK_MIKTARI_GECERSIZ", "secenekler");
    }
  }

  if (!kurallar.some((kural) => kural.zorunlu)) return hata("ZORUNLU_KURAL_YOK");

  const satirlar: DokumSatiri[] = [];
  let toplam = 0n;

  for (const kural of [...kurallar].sort(siralama)) {
    const secim = secenekler[kural.kod];
    const secimMiktari = secim === true ? 1 : secim === false || secim === undefined ? 0 : secim;
    const urunBasiMiktar = kural.zorunlu ? Math.max(secimMiktari, 1) : secimMiktari;
    if (urunBasiMiktar === 0) continue;

    const miktar = satirMiktari(kural.hesapTuru, { genislikMm, yukseklikMm, adet }, urunBasiMiktar);
    const tutar = kurusaYuvarla(
      BigInt(kural.birimFiyatKurus) * BigInt(miktar),
      PAYDA[kural.hesapTuru],
    );
    toplam += tutar;
    if (toplam > BigInt(MAX_TUTAR_KURUS)) return hata("TUTAR_SINIR_ASIMI");

    satirlar.push({
      kod: kural.kod,
      ad: kural.ad,
      hesapTuru: kural.hesapTuru,
      birimFiyatKurus: kural.birimFiyatKurus,
      miktar,
      tutarKurus: Number(tutar),
    });
  }

  return { ok: true, satirlar, toplamKurus: Number(toplam) };
}
