import "server-only";
import { z } from "zod";
import { durumEpostasi, epostaGonder, takipBaglantisi, type Gonderim } from "@/lib/email";
import type { SiparisDurumu } from "@/lib/durumlar";

// Durum güncellemesinin döndürdüğü satır; ek sorgu yok, RLS altında okunur.
export const BILDIRIM_SECIMI =
  "id, teklifler(takip_kodu, musteri_ad, musteri_eposta), atolyeler(ad, telefon)";

const siparisSatiriSemasi = z.object({
  id: z.uuid(),
  teklifler: z
    .object({
      takip_kodu: z.string().regex(/^[A-Za-z0-9_-]{22,64}$/),
      musteri_ad: z.string(),
      musteri_eposta: z.string().nullable(),
    })
    .nullable(),
  atolyeler: z.object({ ad: z.string(), telefon: z.string().nullable() }),
});

export type DurumBildirimBagimliliklari = {
  gonder: (gonderim: Gonderim) => Promise<boolean>;
  baglanti: (takipKodu: string) => string;
};

const varsayilan: DurumBildirimBagimliliklari = {
  gonder: epostaGonder,
  baglanti: takipBaglantisi,
};

// after() içinde çağrılır; hiçbir zaman fırlatmaz.
export async function durumuBildir(
  satir: unknown,
  durum: SiparisDurumu,
  b: DurumBildirimBagimliliklari = varsayilan,
): Promise<boolean> {
  try {
    const veri = siparisSatiriSemasi.safeParse(satir);
    if (!veri.success) {
      console.error("bildirim", "durum", "satir_gecersiz");
      return false;
    }
    const { id, teklifler, atolyeler } = veri.data;
    if (!teklifler?.musteri_eposta) return false;

    const eposta = durumEpostasi({
      musteriAd: teklifler.musteri_ad,
      atolye: atolyeler,
      takipUrl: b.baglanti(teklifler.takip_kodu),
      durum,
    });
    return await b.gonder({
      ...eposta,
      alici: teklifler.musteri_eposta,
      tekrarAnahtari: `durum/${id}/${durum}`,
    });
  } catch (hata) {
    console.error("bildirim", "durum", hata instanceof Error ? hata.name : "bilinmiyor");
    return false;
  }
}
