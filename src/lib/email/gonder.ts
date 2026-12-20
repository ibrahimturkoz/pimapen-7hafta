import "server-only";
import { Resend } from "resend";
import { z } from "zod";
import { env } from "@/lib/env";
import { gondericiAlanAdiUygunMu } from "./gonderici";
import type { Eposta } from "./sablonlar";

export type Gonderim = Eposta & {
  alici: string;
  // Aynı bildirimin tekrar gönderilmesini Resend tarafında engeller (24 saat).
  tekrarAnahtari: string;
};

const aliciSemasi = z.email().max(254);

let istemci: Resend | undefined;

function resend(): Resend {
  istemci ??= new Resend(env().RESEND_API_KEY);
  return istemci;
}

// Hiçbir zaman fırlatmaz: e-posta hatası siparişi ya da yanıtı etkilememeli.
// Log yalnız hata adı ve durum kodu içerir; Resend mesajı alıcı adresini içerebilir.
export async function epostaGonder(gonderim: Gonderim): Promise<boolean> {
  try {
    const gonderen = env().EMAIL_FROM;
    if (!gondericiAlanAdiUygunMu(gonderen)) {
      console.error("eposta_gonderimi", "gonderici_alan_adi_uygun_degil");
      return false;
    }
    const alici = aliciSemasi.safeParse(gonderim.alici);
    if (!alici.success) {
      console.error("eposta_gonderimi", "alici_gecersiz");
      return false;
    }

    const { error } = await resend().emails.send(
      {
        from: gonderen,
        to: alici.data,
        subject: gonderim.konu,
        html: gonderim.html,
        text: gonderim.metin,
      },
      { idempotencyKey: gonderim.tekrarAnahtari },
    );
    if (error) {
      console.error("eposta_gonderimi", error.name, error.statusCode ?? "");
      return false;
    }
    return true;
  } catch (hata) {
    console.error("eposta_gonderimi", hata instanceof Error ? hata.name : "bilinmiyor");
    return false;
  }
}
