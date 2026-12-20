import "server-only";
import { z } from "zod";
import type { AtolyeOturumu } from "@/lib/auth/sunucu";
import { FIYAT_HESAP_TURLERI, MAX_KURAL_SAYISI } from "@/lib/pricing";
import { MAX_URUN } from "./sema";

// Kullanıcının oturumuyla (RLS) çalışır; atölye ayrıca oturumdaki üyelikle süzülür.

const ozetKuralSemasi = z.object({ zorunlu: z.boolean(), aktif: z.boolean() });

// Müşteri sayfası yalnız aktif ve en az bir aktif zorunlu kuralı olan ürünü gösterir.
const musteriyeAcikMi = (aktif: boolean, kurallar: z.infer<typeof ozetKuralSemasi>[]) =>
  aktif && kurallar.some((k) => k.zorunlu && k.aktif);

const urunListeSatiri = z
  .object({
    id: z.uuid(),
    ad: z.string(),
    aktif: z.boolean(),
    fiyat_kurallari: z.array(ozetKuralSemasi),
  })
  .transform((u) => ({
    id: u.id,
    ad: u.ad,
    aktif: u.aktif,
    aktifKuralSayisi: u.fiyat_kurallari.filter((k) => k.aktif).length,
    musteriyeAcik: musteriyeAcikMi(u.aktif, u.fiyat_kurallari),
  }));

export type YonetimUrunu = z.output<typeof urunListeSatiri>;

export async function urunleriListele({ db, atolye }: AtolyeOturumu): Promise<YonetimUrunu[]> {
  const { data, error } = await db
    .from("urun_tipleri")
    .select("id, ad, aktif, fiyat_kurallari(zorunlu, aktif)")
    .eq("atolye_id", atolye.id)
    .order("aktif", { ascending: false })
    .order("ad")
    .limit(MAX_URUN);
  if (error) {
    console.error("yonetim_urunler", error.code);
    throw new Error("Ürünler okunamadı.");
  }
  return z.array(urunListeSatiri).parse(data);
}

const kuralSatiri = z
  .object({
    id: z.uuid(),
    ad: z.string(),
    hesap_turu: z.enum(FIYAT_HESAP_TURLERI),
    birim_fiyat_kurus: z.coerce.number().int().min(0),
    zorunlu: z.boolean(),
    aktif: z.boolean(),
  })
  .transform((k) => ({
    id: k.id,
    ad: k.ad,
    hesapTuru: k.hesap_turu,
    birimFiyatKurus: k.birim_fiyat_kurus,
    zorunlu: k.zorunlu,
    aktif: k.aktif,
  }));

const urunDetaySatiri = z
  .object({
    id: z.uuid(),
    ad: z.string(),
    aciklama: z.string().nullable(),
    min_genislik_mm: z.int(),
    max_genislik_mm: z.int(),
    min_yukseklik_mm: z.int(),
    max_yukseklik_mm: z.int(),
    aktif: z.boolean(),
    fiyat_kurallari: z.array(kuralSatiri),
  })
  .transform((u) => ({
    id: u.id,
    ad: u.ad,
    aciklama: u.aciklama,
    minGenislikMm: u.min_genislik_mm,
    maxGenislikMm: u.max_genislik_mm,
    minYukseklikMm: u.min_yukseklik_mm,
    maxYukseklikMm: u.max_yukseklik_mm,
    aktif: u.aktif,
    kurallar: u.fiyat_kurallari,
    musteriyeAcik: musteriyeAcikMi(u.aktif, u.fiyat_kurallari),
  }));

export type YonetimUrunDetayi = z.output<typeof urunDetaySatiri>;
export type YonetimKurali = YonetimUrunDetayi["kurallar"][number];

// Ürün ve kuralları tek sorguda; zorunlu kurallar önce, sonra ada göre.
export async function urunDetayiOku(
  { db, atolye }: AtolyeOturumu,
  urunId: string,
): Promise<YonetimUrunDetayi | null> {
  const { data, error } = await db
    .from("urun_tipleri")
    .select(
      "id, ad, aciklama, min_genislik_mm, max_genislik_mm, min_yukseklik_mm, max_yukseklik_mm, aktif, fiyat_kurallari(id, ad, hesap_turu, birim_fiyat_kurus, zorunlu, aktif)",
    )
    .eq("id", urunId)
    .eq("atolye_id", atolye.id)
    .order("zorunlu", { referencedTable: "fiyat_kurallari", ascending: false })
    .order("ad", { referencedTable: "fiyat_kurallari" })
    .limit(MAX_KURAL_SAYISI, { referencedTable: "fiyat_kurallari" })
    .maybeSingle();
  if (error) {
    console.error("yonetim_urun", error.code);
    throw new Error("Ürün okunamadı.");
  }
  return data ? urunDetaySatiri.parse(data) : null;
}
