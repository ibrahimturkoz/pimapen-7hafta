import { z } from "zod";
import {
  SIPARIS_DURUMLARI,
  SIPARIS_GECISLERI,
  TEKLIF_DURUMLARI,
  type SiparisDurumu,
} from "@/lib/durumlar";

export const SAYFA_BOYUTU = 20;
// Ofsetli sayfalama; çok derin sayfa isteği veritabanını boşuna yormasın.
export const MAX_SAYFA = 500;

export type AramaParametreleri = Record<string, string | string[] | undefined>;

export type ListeFiltresi<D extends string> = { durum: D | null; sayfa: number };

function ilkDeger(deger: string | string[] | undefined): string | undefined {
  return Array.isArray(deger) ? deger[0] : deger;
}

// URL'den gelen filtre güvenilmez: tanınmayan durum yok sayılır, geçersiz sayfa 1 olur.
export function listeFiltresiOku<D extends string>(
  parametreler: AramaParametreleri,
  durumlar: readonly [D, ...D[]],
): ListeFiltresi<D> {
  const durum = z.enum(durumlar).safeParse(ilkDeger(parametreler.durum));
  const sayfa = z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_SAYFA)
    .safeParse(ilkDeger(parametreler.sayfa));
  return {
    durum: durum.success ? (durum.data as D) : null,
    sayfa: sayfa.success ? sayfa.data : 1,
  };
}

// Bir fazla satır istenir: sonraki sayfanın varlığı ayrı sayım sorgusu olmadan anlaşılır.
export function sayfaAraligi(sayfa: number): { ilk: number; son: number } {
  const ilk = (sayfa - 1) * SAYFA_BOYUTU;
  return { ilk, son: ilk + SAYFA_BOYUTU };
}

export function sayfala<T>(satirlar: T[]): { kayitlar: T[]; sonrakiVar: boolean } {
  return { kayitlar: satirlar.slice(0, SAYFA_BOYUTU), sonrakiVar: satirlar.length > SAYFA_BOYUTU };
}

export function listeAdresi(yol: string, filtre: ListeFiltresi<string>): string {
  const sorgu = new URLSearchParams();
  if (filtre.durum) sorgu.set("durum", filtre.durum);
  if (filtre.sayfa > 1) sorgu.set("sayfa", String(filtre.sayfa));
  const metin = sorgu.toString();
  return metin ? `${yol}?${metin}` : yol;
}

// Satır şemaları ------------------------------------------------------------------

const tekIliski = <T extends z.ZodType>(sema: T) =>
  z
    .union([sema, z.array(sema).max(1)])
    .nullable()
    .transform((s) => (Array.isArray(s) ? (s[0] ?? null) : s));

const teklifSatiriSemasi = z
  .object({
    id: z.uuid(),
    durum: z.enum(TEKLIF_DURUMLARI),
    musteri_ad: z.string(),
    toplam_kurus: z.number().int(),
    created_at: z.string(),
    siparisler: tekIliski(z.object({ id: z.uuid() })),
  })
  .transform((s) => ({
    id: s.id,
    durum: s.durum,
    musteriAd: s.musteri_ad,
    toplamKurus: s.toplam_kurus,
    olusturma: s.created_at,
    siparisId: s.siparisler?.id ?? null,
  }));

export type PanelTeklifi = z.output<typeof teklifSatiriSemasi>;

export function teklifSatirlariniDonustur(girdi: unknown): PanelTeklifi[] {
  return z.array(teklifSatiriSemasi).parse(girdi);
}

const siparisSatiriSemasi = z
  .object({
    id: z.uuid(),
    durum: z.enum(SIPARIS_DURUMLARI),
    created_at: z.string(),
    teklifler: z.object({ musteri_ad: z.string(), toplam_kurus: z.number().int() }),
  })
  .transform((s) => ({
    id: s.id,
    durum: s.durum,
    olusturma: s.created_at,
    musteriAd: s.teklifler.musteri_ad,
    toplamKurus: s.teklifler.toplam_kurus,
  }));

export type PanelSiparisi = z.output<typeof siparisSatiriSemasi>;

export function siparisSatirlariniDonustur(girdi: unknown): PanelSiparisi[] {
  return z.array(siparisSatiriSemasi).parse(girdi);
}

const siparisDetaySemasi = z
  .object({
    id: z.uuid(),
    durum: z.enum(SIPARIS_DURUMLARI),
    created_at: z.string(),
    teklifler: z.object({
      musteri_ad: z.string(),
      musteri_telefon: z.string().nullable(),
      toplam_kurus: z.number().int(),
      teklif_kalemleri: z.array(
        z.object({
          genislik_mm: z.number().int(),
          yukseklik_mm: z.number().int(),
          adet: z.number().int(),
          urun_tipleri: z.object({ ad: z.string() }),
        }),
      ),
    }),
    durum_gecmisi: z.array(
      z.object({
        onceki_durum: z.enum(SIPARIS_DURUMLARI).nullable(),
        yeni_durum: z.enum(SIPARIS_DURUMLARI),
        created_at: z.string(),
      }),
    ),
  })
  .transform((s) => ({
    id: s.id,
    durum: s.durum,
    olusturma: s.created_at,
    musteriAd: s.teklifler.musteri_ad,
    musteriTelefon: s.teklifler.musteri_telefon,
    toplamKurus: s.teklifler.toplam_kurus,
    kalemler: s.teklifler.teklif_kalemleri.map((k) => ({
      urunAdi: k.urun_tipleri.ad,
      genislikMm: k.genislik_mm,
      yukseklikMm: k.yukseklik_mm,
      adet: k.adet,
    })),
    gecmis: [...s.durum_gecmisi]
      .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
      .map((g) => ({ onceki: g.onceki_durum, yeni: g.yeni_durum, zaman: g.created_at })),
    sonrakiDurumlar: SIPARIS_GECISLERI[s.durum] as readonly SiparisDurumu[],
  }));

export type PanelSiparisDetayi = z.output<typeof siparisDetaySemasi>;

export function siparisDetayiniDonustur(girdi: unknown): PanelSiparisDetayi {
  return siparisDetaySemasi.parse(girdi);
}

const sayi = z.coerce.number().int().min(0);

const panelOzetiSemasi = z
  .object({
    bekleyen_teklif: sayi,
    bekleyen_tutar_kurus: sayi,
    siparis_alindi: sayi,
    siparis_uretimde: sayi,
    siparis_hazir: sayi,
  })
  .transform((o) => ({
    bekleyenTeklif: o.bekleyen_teklif,
    bekleyenTutarKurus: o.bekleyen_tutar_kurus,
    aktifSiparis: o.siparis_alindi + o.siparis_uretimde + o.siparis_hazir,
    siparisler: { alindi: o.siparis_alindi, uretimde: o.siparis_uretimde, hazir: o.siparis_hazir },
  }));

export type PanelOzeti = z.output<typeof panelOzetiSemasi>;

export function panelOzetiniDonustur(girdi: unknown): PanelOzeti {
  return panelOzetiSemasi.parse(girdi);
}

const kisaGunBicimi = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Istanbul",
});

// "2026-12-20T21:30:00Z" → "21 Ara 2026" (İstanbul günü)
export function kisaGunMetni(iso: string): string {
  return kisaGunBicimi.format(new Date(iso));
}
