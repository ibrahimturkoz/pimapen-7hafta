"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hizSiniriniTuket, kimlikSiniriniTuket } from "@/lib/talep/istek";
import { GIRIS_YOLU, guvenliDonusYolu } from "./ayar";
import { kullaniciIstemcisi } from "./sunucu";

export type GirisDurumu = { hata?: string; eposta?: string };

const girisSemasi = z.object({
  eposta: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  sifre: z.string().min(1).max(128),
});

// Açık kayıt yok: yalnız Supabase'de önceden açılmış hesapla şifreyle giriş.
export async function girisYap(_onceki: GirisDurumu, form: FormData): Promise<GirisDurumu> {
  const epostaGirdisi = typeof form.get("eposta") === "string" ? String(form.get("eposta")) : "";
  const eposta = epostaGirdisi.slice(0, 254);

  if (!(await hizSiniriniTuket(await headers(), "giris"))) {
    return {
      eposta,
      hata: "Çok fazla giriş denemesi yapıldı. 10 dakika bekleyip tekrar deneyin.",
    };
  }

  const girdi = girisSemasi.safeParse({ eposta: form.get("eposta"), sifre: form.get("sifre") });
  if (!girdi.success) {
    return { eposta, hata: "E-posta adresinizi ve şifrenizi eksiksiz yazın." };
  }

  if (!(await kimlikSiniriniTuket("girisHesap", girdi.data.eposta))) {
    return {
      eposta,
      hata: "Bu hesap için çok fazla giriş denemesi yapıldı. 10 dakika bekleyip tekrar deneyin.",
    };
  }

  const db = await kullaniciIstemcisi();
  const { error } = await db.auth.signInWithPassword({
    email: girdi.data.eposta,
    password: girdi.data.sifre,
  });
  if (error) {
    if (error.code === "invalid_credentials") {
      return {
        eposta,
        hata: "E-posta ya da şifre hatalı. Büyük/küçük harfe dikkat edip tekrar deneyin.",
      };
    }
    console.error("giris", error.code ?? error.status);
    return { eposta, hata: "Giriş şu an yapılamadı. Birkaç dakika sonra tekrar deneyin." };
  }

  redirect(guvenliDonusYolu(form.get("sonra")));
}

export async function cikisYap(): Promise<void> {
  const db = await kullaniciIstemcisi();
  await db.auth.signOut();
  redirect(GIRIS_YOLU);
}
