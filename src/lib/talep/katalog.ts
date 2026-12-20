import "server-only";
import { cache } from "react";
import { z } from "zod";
import { aiKataloguOlustur, type AiKatalogu } from "@/lib/ai/katalog";
import { yoneticiIstemcisi } from "@/lib/db/yonetici";
import { FIYAT_HESAP_TURLERI, type FiyatKatalogu, type FiyatKurali } from "@/lib/pricing";
import { atolyeSlugSemasi } from "./sema";

const satirSemasi = z.object({
  id: z.uuid(),
  ad: z.string(),
  telefon: z.string().nullable(),
  eposta: z.string().nullable(),
  urun_tipleri: z
    .array(
      z.object({
        id: z.uuid(),
        kod: z.string(),
        ad: z.string(),
        min_genislik_mm: z.int(),
        max_genislik_mm: z.int(),
        min_yukseklik_mm: z.int(),
        max_yukseklik_mm: z.int(),
        fiyat_kurallari: z.array(
          z.object({
            kod: z.string(),
            ad: z.string(),
            hesap_turu: z.enum(FIYAT_HESAP_TURLERI),
            birim_fiyat_kurus: z.coerce.number().int(),
            zorunlu: z.boolean(),
          }),
        ),
      }),
    )
    .max(50),
});

export type KatalogUrunu = {
  id: string;
  kod: string;
  ad: string;
  fiyat: FiyatKatalogu;
};

export type AtolyeKatalogu = {
  atolye: { id: string; ad: string; telefon: string | null; eposta: string | null };
  urunler: KatalogUrunu[];
  // Müşteriye ve AI'a giden, fiyatsız görünüm.
  aiKatalogu: AiKatalogu | null;
};

// Herkese açık sayfa ve uçlar için: yalnız aktif ürünler ve aktif kurallar, yalnız gereken
// sütunlar, tek sorgu. Aktif zorunlu kuralı olmayan ürünün fiyatı hesaplanamaz; listelenmez.
export const atolyeKataloguOku = cache(async (slug: string): Promise<AtolyeKatalogu | null> => {
  const gecerliSlug = atolyeSlugSemasi.safeParse(slug);
  if (!gecerliSlug.success) return null;

  const { data, error } = await yoneticiIstemcisi()
    .from("atolyeler")
    .select(
      "id, ad, telefon, eposta, urun_tipleri(id, kod, ad, min_genislik_mm, max_genislik_mm, min_yukseklik_mm, max_yukseklik_mm, fiyat_kurallari(kod, ad, hesap_turu, birim_fiyat_kurus, zorunlu))",
    )
    .eq("slug", gecerliSlug.data)
    .eq("urun_tipleri.aktif", true)
    .eq("urun_tipleri.fiyat_kurallari.aktif", true)
    .order("ad", { referencedTable: "urun_tipleri" })
    .limit(50, { referencedTable: "urun_tipleri" })
    .maybeSingle();

  if (error) {
    console.error("atolye_katalogu", error.code);
    throw new Error("Atölye kataloğu okunamadı.");
  }
  if (!data) return null;

  const satir = satirSemasi.safeParse(data);
  if (!satir.success) throw new Error("Atölye kataloğu beklenen biçimde değil.");

  const urunler: KatalogUrunu[] = satir.data.urun_tipleri
    .filter((u) => u.fiyat_kurallari.some((k) => k.zorunlu))
    .map((u) => ({
      id: u.id,
      kod: u.kod,
      ad: u.ad,
      fiyat: {
        urun: {
          minGenislikMm: u.min_genislik_mm,
          maxGenislikMm: u.max_genislik_mm,
          minYukseklikMm: u.min_yukseklik_mm,
          maxYukseklikMm: u.max_yukseklik_mm,
        },
        kurallar: u.fiyat_kurallari.map((k): FiyatKurali => ({
          kod: k.kod,
          ad: k.ad,
          hesapTuru: k.hesap_turu,
          birimFiyatKurus: k.birim_fiyat_kurus,
          zorunlu: k.zorunlu,
        })),
      },
    }));

  return {
    atolye: {
      id: satir.data.id,
      ad: satir.data.ad,
      telefon: satir.data.telefon,
      eposta: satir.data.eposta,
    },
    urunler,
    aiKatalogu:
      urunler.length > 0
        ? aiKataloguOlustur(
            urunler.map((u) => ({ kod: u.kod, ad: u.ad, kurallar: u.fiyat.kurallar })),
          )
        : null,
  };
});
