import { after } from "next/server";
import { musteriyeBildir } from "@/lib/talep/bildirim";
import { atolyeKataloguOku } from "@/lib/talep/katalog";
import { teklifKaydet } from "@/lib/talep/kayit";
import {
  ayniKaynakMi,
  hataYaniti,
  hizSiniriniTuket,
  jsonGovdesiOku,
  jsonYanit,
} from "@/lib/talep/istek";
import { MAX_TEKLIF_GOVDESI } from "@/lib/talep/sinirlar";
import { teklifOlustur } from "@/lib/talep/teklif-olustur";

export async function POST(istek: Request) {
  if (!ayniKaynakMi(istek)) {
    return hataYaniti(403, "KAYNAK_GECERSIZ", "İstek bu siteden gönderilmeli.");
  }
  if (!(await hizSiniriniTuket(istek, "teklif"))) {
    return hataYaniti(
      429,
      "COK_FAZLA_ISTEK",
      "Çok fazla deneme yapıldı. 10 dakika sonra tekrar gönderin.",
    );
  }

  const govde = await jsonGovdesiOku(istek, MAX_TEKLIF_GOVDESI);
  if (!govde.ok) {
    return govde.neden === "boyut"
      ? hataYaniti(413, "GOVDE_BUYUK", "Talep çok uzun. Metni kısaltıp tekrar gönderin.")
      : hataYaniti(400, "GOVDE_GECERSIZ", "Talep okunamadı. Sayfayı yenileyip tekrar deneyin.");
  }

  try {
    const sonuc = await teklifOlustur(govde.veri, {
      katalogOku: atolyeKataloguOku,
      kaydet: teklifKaydet,
    });
    if (!sonuc.ok) {
      return jsonYanit(
        { hata: { kod: sonuc.kod, mesaj: sonuc.mesaj, alan: sonuc.alan } },
        sonuc.durum,
      );
    }
    const { takipKodu } = sonuc.ozet;
    after(() => musteriyeBildir("teklif", takipKodu));
    return jsonYanit(sonuc.ozet, 201);
  } catch {
    return hataYaniti(
      500,
      "SUNUCU_HATASI",
      "Teklif şu an kaydedilemedi. Bilgileriniz duruyor; birazdan tekrar gönderin.",
    );
  }
}
