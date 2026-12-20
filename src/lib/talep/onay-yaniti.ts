import "server-only";
import { ayniKaynakMi, jsonGovdesiOku } from "./istek";
import { bulunamadiYaniti, ozelHataYaniti, ozelJsonYanit } from "./ozel-yanit";
import { HIZ_SINIRLARI, MAX_ONAY_GOVDESI } from "./sinirlar";
import { onayIstegiSemasi, type OnaySonucu } from "./takip";
import { takipKoduSemasi } from "./teklif-oku";

export type OnayBagimliliklari = {
  hizSiniri: () => Promise<boolean>;
  onayla: (takipKodu: string) => Promise<OnaySonucu>;
  // Yalnız yeni sipariş açıldığında; yanıtı bekletmemeli ve fırlatmamalı.
  siparisAcildi?: (takipKodu: string) => void;
};

export type OnayYaniti = { sonuc: "onaylandi"; yeniSiparis: boolean };

// Sipariş kaydedildi; bildirim hatası onay yanıtını bozmamalı.
function bildirimiBaslat(siparisAcildi: OnayBagimliliklari["siparisAcildi"], takipKodu: string) {
  try {
    siparisAcildi?.(takipKodu);
  } catch (hata) {
    console.error("onay_bildirimi", hata instanceof Error ? hata.name : "bilinmiyor");
  }
}

export async function teklifOnayYaniti(
  istek: Request,
  takipKodu: string,
  { hizSiniri, onayla, siparisAcildi }: OnayBagimliliklari,
): Promise<Response> {
  if (!ayniKaynakMi(istek)) {
    return ozelHataYaniti(403, "KAYNAK_GECERSIZ", "Onay bu siteden gönderilmeli.");
  }

  const kod = takipKoduSemasi.safeParse(takipKodu);
  if (!kod.success) return bulunamadiYaniti();

  if (!(await hizSiniri())) {
    return ozelHataYaniti(
      429,
      "COK_FAZLA_ISTEK",
      "Çok fazla deneme yapıldı. 10 dakika sonra tekrar deneyin.",
      { "Retry-After": String(HIZ_SINIRLARI.onay.pencereSn) },
    );
  }

  const govde = await jsonGovdesiOku(istek, MAX_ONAY_GOVDESI);
  if (!govde.ok || !onayIstegiSemasi.safeParse(govde.veri).success) {
    return ozelHataYaniti(
      400,
      "ONAY_GECERSIZ",
      "Onay okunamadı. Sayfayı yenileyip özeti kontrol ettikten sonra tekrar onaylayın.",
    );
  }

  try {
    const sonuc = await onayla(kod.data);
    if (sonuc === "onaylandi") bildirimiBaslat(siparisAcildi, kod.data);
    switch (sonuc) {
      case "onaylandi":
      case "zaten_onayli":
        return ozelJsonYanit(
          { sonuc: "onaylandi", yeniSiparis: sonuc === "onaylandi" } satisfies OnayYaniti,
          200,
        );
      case "suresi_doldu":
        return ozelHataYaniti(
          409,
          "SURESI_DOLDU",
          "Bu teklifin geçerlilik süresi doldu. Güncel fiyat için atölyeden yeni teklif isteyin.",
        );
      case "onaylanamaz":
        return ozelHataYaniti(
          409,
          "ONAYLANAMAZ",
          "Bu teklif artık onaylanamıyor. Ayrıntı için atölyeyi arayın.",
        );
      case "yok":
        return bulunamadiYaniti();
    }
  } catch (hata) {
    console.error("teklif_onay", hata instanceof Error ? hata.name : "bilinmiyor");
    return ozelHataYaniti(
      500,
      "SUNUCU_HATASI",
      "Onay şu an kaydedilemedi. Birazdan tekrar deneyin; iki kez onaylamak ikinci sipariş açmaz.",
    );
  }
}
