import { fiyatHesapla, kurusaYuvarla, type FiyatHatasi } from "@/lib/pricing";
import { teklifIstegiSemasi, type Musteri, type TeklifOzeti } from "./sema";
import type { AtolyeKatalogu } from "./katalog";

export type TeklifKaydi = {
  atolyeId: string;
  urunTipiId: string;
  musteri: Musteri;
  talepMetni: string | null;
  genislikMm: number;
  yukseklikMm: number;
  adet: number;
  secenekler: Record<string, boolean | number>;
  birimFiyatKurus: number;
  toplamKurus: number;
};

export type TeklifBagimliliklari = {
  katalogOku: (slug: string) => Promise<AtolyeKatalogu | null>;
  kaydet: (kayit: TeklifKaydi) => Promise<string>;
};

export type TeklifSonucu =
  | { ok: true; ozet: TeklifOzeti }
  | { ok: false; durum: 400 | 404 | 422; kod: string; mesaj: string; alan?: FiyatHatasi["alan"] };

// Sıra: doğrula → atölye ve ürünü sunucuda bul → lib/pricing ile hesapla → kaydet.
// İstemciden gelen fiyat, toplam ya da atölye kimliği kullanılmaz.
export async function teklifOlustur(
  girdi: unknown,
  { katalogOku, kaydet }: TeklifBagimliliklari,
): Promise<TeklifSonucu> {
  const istek = teklifIstegiSemasi.safeParse(girdi);
  if (!istek.success) {
    const musteriHatasi = istek.error.issues.some((s) => s.path[0] === "musteri");
    return {
      ok: false,
      durum: 400,
      kod: musteriHatasi ? "MUSTERI_GECERSIZ" : "TALEP_GECERSIZ",
      mesaj: musteriHatasi
        ? "Ad ve telefon bilgilerini kontrol edip tekrar gönderin."
        : "Talep bilgileri okunamadı. Ölçüleri kontrol edip tekrar gönderin.",
    };
  }
  const { atolye, musteri, talepMetni, talep } = istek.data;

  const katalog = await katalogOku(atolye);
  if (!katalog) {
    return {
      ok: false,
      durum: 404,
      kod: "ATOLYE_YOK",
      mesaj: "Atölye bulunamadı. Bağlantıyı atölyeden yeniden isteyin.",
    };
  }

  const urun = katalog.urunler.find((u) => u.kod === talep.urunKodu);
  if (!urun) {
    return {
      ok: false,
      durum: 422,
      kod: "URUN_YOK",
      mesaj: "Seçilen ürün bu atölyede yok. Listeden başka bir ürün seçin.",
    };
  }

  const fiyat = fiyatHesapla(talep, urun.fiyat);
  if (!fiyat.ok) {
    return {
      ok: false,
      durum: 422,
      kod: fiyat.hata.kod,
      mesaj: fiyat.hata.mesaj,
      alan: fiyat.hata.alan,
    };
  }

  const takipKodu = await kaydet({
    atolyeId: katalog.atolye.id,
    urunTipiId: urun.id,
    musteri,
    talepMetni: talepMetni ?? null,
    genislikMm: talep.genislikMm,
    yukseklikMm: talep.yukseklikMm,
    adet: talep.adet,
    secenekler: talep.secenekler,
    birimFiyatKurus: Number(kurusaYuvarla(BigInt(fiyat.toplamKurus), BigInt(talep.adet))),
    toplamKurus: fiyat.toplamKurus,
  });

  return {
    ok: true,
    ozet: {
      takipKodu,
      urunAdi: urun.ad,
      genislikMm: talep.genislikMm,
      yukseklikMm: talep.yukseklikMm,
      adet: talep.adet,
      satirlar: fiyat.satirlar,
      toplamKurus: fiyat.toplamKurus,
    },
  };
}
