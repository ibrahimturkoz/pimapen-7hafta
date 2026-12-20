import { z } from "zod";
import {
  SIPARIS_DURUMLARI,
  TEKLIF_DURUMLARI,
  type SiparisDurumu,
  type TeklifDurumu,
} from "@/lib/durumlar";
import { istanbulGunu, type TeklifPdfKalemi, type TeklifPdfVerisi } from "@/lib/pdf";
import { kalemleriDonustur, teklifGunleri, teklifSatiriSemasi } from "./teklif-oku";

// Veritabanındaki public.teklif_onayla dönüş değerleriyle aynı (migration 20261220190000).
export const ONAY_SONUCLARI = [
  "onaylandi",
  "zaten_onayli",
  "suresi_doldu",
  "onaylanamaz",
  "yok",
] as const;
export type OnaySonucu = (typeof ONAY_SONUCLARI)[number];
export const onaySonucuSemasi = z.enum(ONAY_SONUCLARI);

// Müşteri özeti gördüğünü ve onayladığını açıkça bildirir; boş ya da başka gövde kabul edilmez.
export const onayIstegiSemasi = z.strictObject({ onay: z.literal(true) });

const gecmisSemasi = z.object({
  yeni_durum: z.enum(SIPARIS_DURUMLARI),
  created_at: z.string(),
});

const siparisSemasi = z.object({
  durum: z.enum(SIPARIS_DURUMLARI),
  created_at: z.string(),
  durum_gecmisi: z.array(gecmisSemasi),
});

// Müşteri adı ve iletişim bilgisi takip sayfasında gösterilmez (KVKK: gereken veri kadar).
const takipSatiriSemasi = teklifSatiriSemasi.omit({ musteri_ad: true }).extend({
  durum: z.enum(TEKLIF_DURUMLARI),
  // Tek siparişli ilişki PostgREST'te nesne ya da tek elemanlı dizi olarak gelebilir.
  siparisler: z
    .union([siparisSemasi, z.array(siparisSemasi).max(1)])
    .nullable()
    .transform((s) => (Array.isArray(s) ? (s[0] ?? null) : s)),
});

export type TakipSatiri = z.input<typeof takipSatiriSemasi>;

export type SiparisAdimi = {
  durum: SiparisDurumu;
  asama: "tamam" | "simdi" | "sirada" | "iptal";
  // ISO zaman damgası; adıma henüz gelinmediyse yok.
  zaman?: string;
};

export type TakipGorunumu = Pick<TeklifPdfVerisi, "atolye" | "teklifTarihi" | "gecerlilikTarihi"> & {
  kalemler: TeklifPdfKalemi[];
  toplamKurus: number;
  // Gönderilmiş ama süresi geçmiş teklif, veritabanı henüz işaretlemese de "suresi_doldu" görünür.
  durum: TeklifDurumu;
  onaylanabilir: boolean;
  siparis: { durum: SiparisDurumu; adimlar: SiparisAdimi[] } | null;
};

const SIPARIS_AKISI = SIPARIS_DURUMLARI.filter(
  (d): d is Exclude<SiparisDurumu, "iptal"> => d !== "iptal",
);

export function siparisAdimlari(
  durum: SiparisDurumu,
  gecmis: { durum: SiparisDurumu; zaman: string }[],
): SiparisAdimi[] {
  const sirali = [...gecmis].sort((a, b) => Date.parse(a.zaman) - Date.parse(b.zaman));
  const sonZaman = new Map(sirali.map((g) => [g.durum, g.zaman]));

  if (durum === "iptal") {
    const gecilenler = SIPARIS_AKISI.filter((d) => sonZaman.has(d)).map(
      (d): SiparisAdimi => ({ durum: d, asama: "tamam", zaman: sonZaman.get(d) }),
    );
    return [...gecilenler, { durum: "iptal", asama: "iptal", zaman: sonZaman.get("iptal") }];
  }

  const simdi = SIPARIS_AKISI.indexOf(durum);
  const son = SIPARIS_AKISI.length - 1;
  return SIPARIS_AKISI.map((d, i): SiparisAdimi => {
    const asama = i < simdi || (i === simdi && i === son) ? "tamam" : i === simdi ? "simdi" : "sirada";
    return asama === "sirada" ? { durum: d, asama } : { durum: d, asama, zaman: sonZaman.get(d) };
  });
}

export function takipGorunumuneDonustur(girdi: unknown, simdi: Date = new Date()): TakipGorunumu {
  const satir = takipSatiriSemasi.parse(girdi);
  const gunler = teklifGunleri(satir);
  const suresiGecti = istanbulGunu(simdi) > gunler.gecerlilikTarihi;
  const durum = satir.durum === "gonderildi" && suresiGecti ? "suresi_doldu" : satir.durum;
  const siparis = satir.siparisler;

  return {
    atolye: satir.atolyeler,
    ...gunler,
    kalemler: kalemleriDonustur(satir.teklif_kalemleri),
    toplamKurus: satir.toplam_kurus,
    durum,
    onaylanabilir: durum === "gonderildi",
    siparis: siparis && {
      durum: siparis.durum,
      adimlar: siparisAdimlari(siparis.durum, [
        // Sipariş açılırken tetikleyici "alindi" kaydı yazar; yoksa oluşturulma anı kullanılır.
        { durum: "alindi", zaman: siparis.created_at },
        ...siparis.durum_gecmisi.map((g) => ({ durum: g.yeni_durum, zaman: g.created_at })),
      ]),
    },
  };
}

const zamanBicimi = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Istanbul",
});

// "2026-12-20T14:30:00Z" → "20 Aralık 2026 17:30" (İstanbul saati)
export function zamanMetni(iso: string): string {
  return zamanBicimi.format(new Date(iso));
}
