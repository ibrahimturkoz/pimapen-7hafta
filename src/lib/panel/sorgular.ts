import "server-only";
import type { AtolyeOturumu } from "@/lib/auth/sunucu";
import type { SiparisDurumu, TeklifDurumu } from "@/lib/durumlar";
import { MAX_PDF_KALEMI } from "@/lib/pdf";
import {
  panelOzetiniDonustur,
  sayfaAraligi,
  sayfala,
  siparisDetayiniDonustur,
  siparisSatirlariniDonustur,
  teklifSatirlariniDonustur,
  type ListeFiltresi,
  type PanelOzeti,
  type PanelSiparisDetayi,
} from "./liste";

// Tüm sorgular kullanıcının oturumuyla (RLS) çalışır; atölye ayrıca oturumdaki üyelikle süzülür.

export async function teklifleriListele(
  { db, atolye }: AtolyeOturumu,
  filtre: ListeFiltresi<TeklifDurumu>,
) {
  const { ilk, son } = sayfaAraligi(filtre.sayfa);
  let sorgu = db
    .from("teklifler")
    .select("id, durum, musteri_ad, toplam_kurus, created_at, siparisler(id)")
    .eq("atolye_id", atolye.id);
  if (filtre.durum) sorgu = sorgu.eq("durum", filtre.durum);

  const { data, error } = await sorgu
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(ilk, son);
  if (error) {
    console.error("panel_teklifler", error.code);
    throw new Error("Teklifler okunamadı.");
  }
  return sayfala(teklifSatirlariniDonustur(data));
}

export async function siparisleriListele(
  { db, atolye }: AtolyeOturumu,
  filtre: ListeFiltresi<SiparisDurumu>,
) {
  const { ilk, son } = sayfaAraligi(filtre.sayfa);
  let sorgu = db
    .from("siparisler")
    .select("id, durum, created_at, teklifler(musteri_ad, toplam_kurus)")
    .eq("atolye_id", atolye.id);
  if (filtre.durum) sorgu = sorgu.eq("durum", filtre.durum);

  const { data, error } = await sorgu
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(ilk, son);
  if (error) {
    console.error("panel_siparisler", error.code);
    throw new Error("Siparişler okunamadı.");
  }
  return sayfala(siparisSatirlariniDonustur(data));
}

// Bekleyen teklif ve aktif sipariş sayıları tek veritabanı çağrısında (public.panel_ozeti).
export async function panelOzetiOku({ db, atolye }: AtolyeOturumu): Promise<PanelOzeti> {
  const { data, error } = await db.rpc("panel_ozeti", { p_atolye_id: atolye.id }).single();
  if (error) {
    console.error("panel_ozeti", error.code);
    throw new Error("Panel özeti okunamadı.");
  }
  return panelOzetiniDonustur(data);
}

// Sipariş, teklif özeti, kalemler ve durum geçmişi tek sorguda.
export async function siparisDetayiOku(
  { db, atolye }: AtolyeOturumu,
  siparisId: string,
): Promise<PanelSiparisDetayi | null> {
  const { data, error } = await db
    .from("siparisler")
    .select(
      "id, durum, created_at, teklifler(musteri_ad, musteri_telefon, toplam_kurus, teklif_kalemleri(genislik_mm, yukseklik_mm, adet, urun_tipleri(ad))), durum_gecmisi(onceki_durum, yeni_durum, created_at)",
    )
    .eq("id", siparisId)
    .eq("atolye_id", atolye.id)
    .order("sira", { referencedTable: "teklifler.teklif_kalemleri" })
    .limit(MAX_PDF_KALEMI, { referencedTable: "teklifler.teklif_kalemleri" })
    .maybeSingle();
  if (error) {
    console.error("panel_siparis", error.code);
    throw new Error("Sipariş okunamadı.");
  }
  return data ? siparisDetayiniDonustur(data) : null;
}
