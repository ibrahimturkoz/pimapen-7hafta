import "server-only";
import { z } from "zod";
import type { AiIstemcisi } from "./istemci";
import { kullaniciIcerigi, sistemTalimati } from "./istem";
import { aiKataloguSemasi } from "./katalog";
import { aiCiktisiSemasi, ciktiJsonSemasi, ciktiyiTaslagaCevir } from "./sema";
import {
  MAX_CIKTI_TOKEN,
  MAX_DENEME,
  MAX_HAM_CIKTI,
  MAX_TALEP_METNI,
  ZAMAN_ASIMI_MS,
} from "./sinirlar";
import type { Taslak } from "./sohbet";

export const talepMetniSemasi = z.string().trim().min(3).max(MAX_TALEP_METNI);

export type CikarmaHatasi =
  "gecersiz_girdi" | "katalog_gecersiz" | "zaman_asimi" | "ai_hatasi" | "bozuk_cikti";

// "manuel": arayüz formu boş/elle doldurulacak şekilde açar; müşterinin metni korunur.
export type CikarmaSonucu =
  { durum: "tamam"; taslak: Taslak } | { durum: "manuel"; neden: CikarmaHatasi };

function jsonOku(ham: string): unknown {
  if (ham.length > MAX_HAM_CIKTI) return undefined;
  try {
    return JSON.parse(ham);
  } catch {
    return undefined;
  }
}

// İstemci sinyali dinlemese bile süre dolunca beklemeyi bırakır.
function sureyleSinirla<T>(is: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const iptal = () => reject(new Error("zaman_asimi"));
    if (signal.aborted) return iptal();
    signal.addEventListener("abort", iptal, { once: true });
    is.then(resolve, reject).finally(() => signal.removeEventListener("abort", iptal));
  });
}

export async function alanlariCikar(
  metinGirdisi: unknown,
  katalogGirdisi: unknown,
  istemci: AiIstemcisi,
  { zamanAsimiMs = ZAMAN_ASIMI_MS }: { zamanAsimiMs?: number } = {},
): Promise<CikarmaSonucu> {
  const metin = talepMetniSemasi.safeParse(metinGirdisi);
  if (!metin.success) return { durum: "manuel", neden: "gecersiz_girdi" };
  const katalog = aiKataloguSemasi.safeParse(katalogGirdisi);
  if (!katalog.success) return { durum: "manuel", neden: "katalog_gecersiz" };

  const signal = AbortSignal.timeout(zamanAsimiMs);
  const istek = {
    sistem: sistemTalimati(katalog.data),
    icerik: kullaniciIcerigi(metin.data),
    jsonSemasi: ciktiJsonSemasi(katalog.data),
    maxCiktiToken: MAX_CIKTI_TOKEN,
    signal,
  };

  let neden: CikarmaHatasi = "ai_hatasi";
  for (let deneme = 0; deneme < MAX_DENEME && !signal.aborted; deneme++) {
    try {
      const ham = await sureyleSinirla(istemci.jsonUret(istek), signal);
      const cikti = aiCiktisiSemasi.safeParse(jsonOku(ham));
      if (cikti.success) {
        return { durum: "tamam", taslak: ciktiyiTaslagaCevir(cikti.data, katalog.data) };
      }
      neden = "bozuk_cikti";
    } catch {
      neden = "ai_hatasi";
    }
  }
  if (signal.aborted) neden = "zaman_asimi";
  return { durum: "manuel", neden };
}
