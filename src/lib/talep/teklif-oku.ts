import { z } from "zod";
import {
  gunEkle,
  istanbulGunu,
  MAX_PDF_KALEMI,
  TEKLIF_GECERLILIK_GUNU,
  type TeklifPdfKalemi,
  type TeklifPdfVerisi,
} from "@/lib/pdf";

// 16 bayt base64url = 22 karakter; üst sınır sorguya gidecek girdiyi kısıtlar.
export const takipKoduSemasi = z.string().regex(/^[A-Za-z0-9_-]{22,64}$/);

const tutar = z.coerce.number().int().min(0);

export const teklifSatiriSemasi = z.object({
  musteri_ad: z.string(),
  toplam_kurus: tutar,
  gecerlilik_tarihi: z.iso.date().nullable(),
  created_at: z.string(),
  atolyeler: z.object({
    ad: z.string(),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    telefon: z.string().nullable(),
    eposta: z.string().nullable(),
  }),
  teklif_kalemleri: z
    .array(
      z.object({
        genislik_mm: z.int(),
        yukseklik_mm: z.int(),
        adet: z.int(),
        secenekler: z.record(z.string(), z.unknown()),
        birim_fiyat_kurus: tutar,
        tutar_kurus: tutar,
        urun_tipleri: z.object({
          ad: z.string(),
          fiyat_kurallari: z.array(z.object({ kod: z.string(), ad: z.string() })),
        }),
      }),
    )
    .min(1)
    .max(MAX_PDF_KALEMI),
});

export type TeklifSatiri = z.input<typeof teklifSatiriSemasi>;

// Seçenek değeri: true → seçildi, sayı → ürün başına miktar (lib/pricing ile aynı anlam).
export function secenekEtiketleri(
  secenekler: Record<string, unknown>,
  kurallar: { kod: string; ad: string }[],
): string[] {
  const adlar = new Map(kurallar.map((k) => [k.kod, k.ad]));
  return Object.entries(secenekler)
    .flatMap(([kod, deger]) => {
      const ad = adlar.get(kod);
      if (!ad) return [];
      if (deger === true || deger === 1) return [ad];
      if (typeof deger === "number" && Number.isInteger(deger) && deger > 1) {
        return [`${ad} × ${deger}`];
      }
      return [];
    })
    .sort((a, b) => a.localeCompare(b, "tr"));
}

type KalemSatiri = z.output<typeof teklifSatiriSemasi>["teklif_kalemleri"][number];

export function kalemleriDonustur(kalemler: KalemSatiri[]): TeklifPdfKalemi[] {
  return kalemler.map((k) => ({
    urunAdi: k.urun_tipleri.ad,
    genislikMm: k.genislik_mm,
    yukseklikMm: k.yukseklik_mm,
    adet: k.adet,
    secenekler: secenekEtiketleri(k.secenekler, k.urun_tipleri.fiyat_kurallari),
    birimFiyatKurus: k.birim_fiyat_kurus,
    tutarKurus: k.tutar_kurus,
  }));
}

export function teklifGunleri(satir: { created_at: string; gecerlilik_tarihi: string | null }) {
  const teklifTarihi = istanbulGunu(new Date(satir.created_at));
  return {
    teklifTarihi,
    gecerlilikTarihi: satir.gecerlilik_tarihi ?? gunEkle(teklifTarihi, TEKLIF_GECERLILIK_GUNU),
  };
}

// Toplam, kayıttaki toplam_kurus'tur: müşterinin ekranda gördüğü tutarla aynıdır, yeniden hesaplanmaz.
export function pdfVerisineDonustur(girdi: unknown): TeklifPdfVerisi {
  const satir = teklifSatiriSemasi.parse(girdi);
  return {
    atolye: satir.atolyeler,
    musteriAd: satir.musteri_ad,
    ...teklifGunleri(satir),
    kalemler: kalemleriDonustur(satir.teklif_kalemleri),
    toplamKurus: satir.toplam_kurus,
  };
}
