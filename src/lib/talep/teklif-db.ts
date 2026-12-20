import "server-only";
import { yoneticiIstemcisi } from "@/lib/db/yonetici";
import { MAX_PDF_KALEMI } from "@/lib/pdf";

// Secret key ile tek, dar sorgu: yalnız takip koduyla eşleşen ve gönderilmiş teklif.
export async function takipKoduylaTeklifOku(takipKodu: string): Promise<unknown | null> {
  const { data, error } = await yoneticiIstemcisi()
    .from("teklifler")
    .select(
      "musteri_ad, toplam_kurus, gecerlilik_tarihi, created_at, atolyeler(ad, slug, telefon, eposta), teklif_kalemleri(genislik_mm, yukseklik_mm, adet, secenekler, birim_fiyat_kurus, tutar_kurus, urun_tipleri(ad, fiyat_kurallari(kod, ad)))",
    )
    .eq("takip_kodu", takipKodu)
    .neq("durum", "taslak")
    .order("sira", { referencedTable: "teklif_kalemleri" })
    .limit(MAX_PDF_KALEMI, { referencedTable: "teklif_kalemleri" })
    .maybeSingle();

  if (error) {
    console.error("teklif_oku", error.code);
    throw new Error("Teklif okunamadı.");
  }
  return data;
}
