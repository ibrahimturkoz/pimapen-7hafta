import "server-only";
import { z } from "zod";
import {
  epostaGonder,
  onayEpostasi,
  takipBaglantisi,
  teklifEpostasi,
  type Gonderim,
} from "@/lib/email";
import { takipKoduylaBildirimOku } from "./teklif-db";

export type MusteriBildirimi = "teklif" | "onay";

export type BildirimBagimliliklari = {
  oku: (takipKodu: string) => Promise<unknown | null>;
  gonder: (gonderim: Gonderim) => Promise<boolean>;
  baglanti: (takipKodu: string) => string;
};

const varsayilan: BildirimBagimliliklari = {
  oku: takipKoduylaBildirimOku,
  gonder: epostaGonder,
  baglanti: takipBaglantisi,
};

const bildirimSatiriSemasi = z.object({
  id: z.uuid(),
  musteri_ad: z.string(),
  musteri_eposta: z.string().nullable(),
  toplam_kurus: z.coerce.number().int().min(0),
  gecerlilik_tarihi: z.iso.date().nullable(),
  atolyeler: z.object({ ad: z.string(), telefon: z.string().nullable() }),
});

// after() içinde çağrılır; hiçbir zaman fırlatmaz. Müşteri e-posta vermediyse gönderim yok.
export async function musteriyeBildir(
  tur: MusteriBildirimi,
  takipKodu: string,
  b: BildirimBagimliliklari = varsayilan,
): Promise<boolean> {
  try {
    const ham = await b.oku(takipKodu);
    if (!ham) return false;
    const satir = bildirimSatiriSemasi.safeParse(ham);
    if (!satir.success) {
      console.error("bildirim", tur, "satir_gecersiz");
      return false;
    }
    const { id, musteri_ad, musteri_eposta, toplam_kurus, gecerlilik_tarihi, atolyeler } =
      satir.data;
    if (!musteri_eposta) return false;

    const ortak = { musteriAd: musteri_ad, atolye: atolyeler, takipUrl: b.baglanti(takipKodu) };
    const eposta =
      tur === "teklif"
        ? teklifEpostasi({ ...ortak, toplamKurus: toplam_kurus, gecerlilikGunu: gecerlilik_tarihi })
        : onayEpostasi({ ...ortak, toplamKurus: toplam_kurus });

    return await b.gonder({ ...eposta, alici: musteri_eposta, tekrarAnahtari: `${tur}/${id}` });
  } catch (hata) {
    console.error("bildirim", tur, hata instanceof Error ? hata.name : "bilinmiyor");
    return false;
  }
}
