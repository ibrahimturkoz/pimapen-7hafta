import { z } from "zod";
import type { FiyatKurali } from "@/lib/pricing";
import { MAX_KURAL_SAYISI } from "@/lib/pricing/sinirlar";

const kodSemasi = z.string().regex(/^[a-z0-9_]{2,40}$/);
const adSemasi = z.string().trim().min(1).max(80);

// AI'a ve müşteri ekranına giden katalog. Fiyat alanı bilinçli olarak yok.
export const aiKataloguSemasi = z.object({
  urunler: z
    .array(
      z.object({
        kod: kodSemasi,
        ad: adSemasi,
        secenekler: z
          .array(z.object({ kod: kodSemasi, ad: adSemasi, miktarli: z.boolean() }))
          .max(MAX_KURAL_SAYISI),
      }),
    )
    .min(1)
    .max(50),
});

export type AiKatalogu = z.infer<typeof aiKataloguSemasi>;
export type AiUrunu = AiKatalogu["urunler"][number];

// Zorunlu kurallar müşteri seçimi değildir; seçenek olarak yalnız isteğe bağlı kurallar görünür.
export function aiKataloguOlustur(
  urunler: { kod: string; ad: string; kurallar: FiyatKurali[] }[],
): AiKatalogu {
  return {
    urunler: urunler.map((urun) => ({
      kod: urun.kod,
      ad: urun.ad,
      secenekler: urun.kurallar
        .filter((kural) => !kural.zorunlu)
        .map((kural) => ({
          kod: kural.kod,
          ad: kural.ad,
          miktarli: kural.hesapTuru === "adet",
        })),
    })),
  };
}
