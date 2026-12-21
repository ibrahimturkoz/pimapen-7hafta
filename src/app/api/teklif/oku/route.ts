import { alanlariCikar } from "@/lib/ai/cikar";
import { geminiIstemcisi } from "@/lib/ai/gemini";
import { atolyeKataloguOku } from "@/lib/talep/katalog";
import {
  ayniKaynakMi,
  hataYaniti,
  hizSiniriniTuket,
  jsonGovdesiOku,
  jsonYanit,
  kimlikSiniriniTuket,
} from "@/lib/talep/istek";
import { okuIstegiSemasi } from "@/lib/talep/sema";
import { MAX_OKU_GOVDESI } from "@/lib/talep/sinirlar";

// AI başarısız olsa da 200 döner: istemci "manuel" sonucunda formu açar, metin korunur.
export async function POST(istek: Request) {
  if (!ayniKaynakMi(istek)) {
    return hataYaniti(403, "KAYNAK_GECERSIZ", "İstek bu siteden gönderilmeli.");
  }
  if (!(await hizSiniriniTuket(istek, "oku"))) {
    return hataYaniti(
      429,
      "COK_FAZLA_ISTEK",
      "Çok fazla deneme yapıldı. Bilgileri formdan girebilirsiniz.",
    );
  }

  const govde = await jsonGovdesiOku(istek, MAX_OKU_GOVDESI);
  const girdi = govde.ok ? okuIstegiSemasi.safeParse(govde.veri) : null;
  if (!girdi?.success) {
    return hataYaniti(400, "GOVDE_GECERSIZ", "Mesaj okunamadı. Kısaltıp tekrar gönderin.");
  }

  try {
    const katalog = await atolyeKataloguOku(girdi.data.atolye);
    if (!katalog?.aiKatalogu) {
      return hataYaniti(
        404,
        "ATOLYE_YOK",
        "Atölye bulunamadı. Bağlantıyı atölyeden yeniden isteyin.",
      );
    }
    // Toplam tavan dolduysa AI çağrılmaz; müşteri formu elle doldurur.
    if (!(await kimlikSiniriniTuket("okuGenel", "genel"))) {
      return jsonYanit({ durum: "manuel", neden: "ai_hatasi" });
    }
    return jsonYanit(await alanlariCikar(girdi.data.metin, katalog.aiKatalogu, geminiIstemcisi));
  } catch {
    return jsonYanit({ durum: "manuel", neden: "ai_hatasi" });
  }
}
