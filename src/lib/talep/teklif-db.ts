import "server-only";
import { yoneticiIstemcisi } from "@/lib/db/yonetici";
import { MAX_PDF_KALEMI } from "@/lib/pdf";
import { onaySonucuSemasi, type OnaySonucu } from "./takip";

const KALEM_SECIMI =
  "teklif_kalemleri(genislik_mm, yukseklik_mm, adet, secenekler, birim_fiyat_kurus, tutar_kurus, urun_tipleri(ad, fiyat_kurallari(kod, ad)))";

// Secret key ile tek, dar sorgu: yalnız takip koduyla eşleşen ve gönderilmiş teklif.
export async function takipKoduylaTeklifOku(takipKodu: string): Promise<unknown | null> {
  const { data, error } = await yoneticiIstemcisi()
    .from("teklifler")
    .select(
      `musteri_ad, toplam_kurus, gecerlilik_tarihi, created_at, atolyeler(ad, slug, telefon, eposta), ${KALEM_SECIMI}`,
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

// Takip sayfası: teklif, kalemler, sipariş ve sipariş durum geçmişi tek sorguda.
// Müşteri adı, iletişim ve değiştiren kullanıcı seçilmez.
export async function takipKoduylaTakipOku(takipKodu: string): Promise<unknown | null> {
  const { data, error } = await yoneticiIstemcisi()
    .from("teklifler")
    .select(
      `durum, toplam_kurus, gecerlilik_tarihi, created_at, atolyeler(ad, slug, telefon, eposta), ${KALEM_SECIMI}, siparisler(durum, created_at, durum_gecmisi(yeni_durum, created_at))`,
    )
    .eq("takip_kodu", takipKodu)
    .neq("durum", "taslak")
    .order("sira", { referencedTable: "teklif_kalemleri" })
    .limit(MAX_PDF_KALEMI, { referencedTable: "teklif_kalemleri" })
    .maybeSingle();

  if (error) {
    console.error("takip_oku", error.code);
    throw new Error("Teklif okunamadı.");
  }
  return data;
}

// Bildirim alıcısı istemciden değil bu kayıttan okunur. Yalnız e-posta için gereken alanlar.
export async function takipKoduylaBildirimOku(takipKodu: string): Promise<unknown | null> {
  const { data, error } = await yoneticiIstemcisi()
    .from("teklifler")
    .select(
      "id, musteri_ad, musteri_eposta, toplam_kurus, gecerlilik_tarihi, atolyeler(ad, telefon)",
    )
    .eq("takip_kodu", takipKodu)
    .neq("durum", "taslak")
    .maybeSingle();

  if (error) {
    console.error("bildirim_oku", error.code);
    throw new Error("Bildirim verisi okunamadı.");
  }
  return data;
}

// Onay ve sipariş veritabanında tek işlemde yazılır (public.teklif_onayla).
export async function takipKoduylaOnayla(takipKodu: string): Promise<OnaySonucu> {
  const { data, error } = await yoneticiIstemcisi().rpc("teklif_onayla", {
    p_takip_kodu: takipKodu,
  });
  if (error) {
    console.error("teklif_onayla", error.code);
    throw new Error("Teklif onaylanamadı.");
  }
  return onaySonucuSemasi.parse(data);
}
