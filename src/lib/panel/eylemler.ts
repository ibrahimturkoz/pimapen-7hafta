"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { eylemYetkisi } from "@/lib/auth/sunucu";
import { BILDIRIM_SECIMI, durumuBildir } from "@/lib/panel/bildirim";
import {
  SIPARIS_DURUM_ETIKETI,
  SIPARIS_DURUMLARI,
  siparisGecisiGecerliMi,
  sonDurumMu,
} from "@/lib/durumlar";

export type DurumGuncellemeSonucu = { tamam?: string; hata?: string };

const guncellemeSemasi = z.object({
  siparisId: z.uuid(),
  onceki: z.enum(SIPARIS_DURUMLARI),
  yeni: z.enum(SIPARIS_DURUMLARI),
  onay: z.literal("evet").nullable(),
});

// Geçiş kuralı burada, veritabanı tetikleyicisinde (23514) ve RLS'te ayrı ayrı uygulanır.
export async function siparisDurumunuGuncelle(
  _onceki: DurumGuncellemeSonucu,
  form: FormData,
): Promise<DurumGuncellemeSonucu> {
  const yetki = await eylemYetkisi();
  if (!yetki) return { hata: "Oturumunuz kapanmış. Sayfayı yenileyip yeniden giriş yapın." };

  const girdi = guncellemeSemasi.safeParse({
    siparisId: form.get("siparisId"),
    onceki: form.get("onceki"),
    yeni: form.get("yeni"),
    onay: form.get("onay"),
  });
  if (!girdi.success) return { hata: "İstek geçersiz. Sayfayı yenileyip tekrar deneyin." };

  const { siparisId, onceki, yeni, onay } = girdi.data;
  if (!siparisGecisiGecerliMi(onceki, yeni)) {
    return {
      hata: `"${SIPARIS_DURUM_ETIKETI[onceki]}" durumundan "${SIPARIS_DURUM_ETIKETI[yeni]}" durumuna geçilemez.`,
    };
  }
  if (sonDurumMu(yeni) && onay !== "evet") {
    return { hata: "Bu işlem geri alınamaz. Onay kutusunu işaretleyip tekrar deneyin." };
  }

  // Koşulda önceki durum da var: bu arada başkası değiştirdiyse üzerine yazılmaz.
  const { data, error } = await yetki.db
    .from("siparisler")
    .update({ durum: yeni })
    .eq("id", siparisId)
    .eq("atolye_id", yetki.atolye.id)
    .eq("durum", onceki)
    .select(BILDIRIM_SECIMI);

  if (error) {
    if (error.code === "23514") {
      return { hata: "Bu durum değişikliğine izin verilmiyor. Sayfayı yenileyip tekrar deneyin." };
    }
    console.error("siparis_durumu", error.code);
    return { hata: "Durum kaydedilemedi. Birazdan tekrar deneyin." };
  }
  if (!data || data.length === 0) {
    revalidatePath(`/panel/siparisler/${siparisId}`);
    return { hata: "Sipariş bu arada değişmiş ya da bulunamadı. Güncel durumu kontrol edin." };
  }

  // Durum kaydedildi; e-posta yanıtı bekletmez, başarısız olsa da kayıt geçerli kalır.
  const satir = data[0];
  after(() => durumuBildir(satir, yeni));

  revalidatePath(`/panel/siparisler/${siparisId}`);
  revalidatePath("/panel/siparisler");
  return { tamam: `Durum "${SIPARIS_DURUM_ETIKETI[yeni]}" olarak kaydedildi.` };
}
