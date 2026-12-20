import "server-only";
import { z } from "zod";
import { yoneticiIstemcisi } from "@/lib/db/yonetici";
import type { TeklifKaydi } from "./teklif-olustur";

const takipKoduSemasi = z.string().regex(/^[A-Za-z0-9_-]{22,}$/);

export async function teklifKaydet(kayit: TeklifKaydi): Promise<string> {
  const { data, error } = await yoneticiIstemcisi().rpc("herkese_acik_teklif_olustur", {
    p_atolye_id: kayit.atolyeId,
    p_urun_tipi_id: kayit.urunTipiId,
    p_musteri_ad: kayit.musteri.ad,
    p_musteri_telefon: kayit.musteri.telefon,
    p_musteri_eposta: kayit.musteri.eposta ?? null,
    p_talep_metni: kayit.talepMetni,
    p_genislik_mm: kayit.genislikMm,
    p_yukseklik_mm: kayit.yukseklikMm,
    p_adet: kayit.adet,
    p_secenekler: kayit.secenekler,
    p_birim_fiyat_kurus: kayit.birimFiyatKurus,
    p_toplam_kurus: kayit.toplamKurus,
  });
  if (error) {
    // Kişisel veri loglanmaz; yalnız hata kodu.
    console.error("teklif_kaydi", error.code);
    throw new Error("Teklif kaydedilemedi.");
  }
  return takipKoduSemasi.parse(data);
}
