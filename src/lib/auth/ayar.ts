import { z } from "zod";

// Proxy'de de kullanılır; bu yüzden server-only değil. Yalnız herkese açık (NEXT_PUBLIC_) değerleri okur.
const genelAyarSemasi = z.object({
  url: z.url(),
  anahtar: z.string().min(1),
});

export type SupabaseGenelAyar = z.infer<typeof genelAyarSemasi>;

export function supabaseGenelAyar(): SupabaseGenelAyar {
  const sonuc = genelAyarSemasi.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anahtar: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  if (!sonuc.success) {
    throw new Error("Ortam değişkenleri eksik ya da geçersiz: NEXT_PUBLIC_SUPABASE_*");
  }
  return sonuc.data;
}

export const GIRIS_YOLU = "/giris";
export const PANEL_YOLU = "/panel";

// Girişten sonra yalnız panel içine dönülür; başka siteye ya da uygulama dışı yola yönlendirme yok.
const DONUS_YOLU = /^\/panel(?:\/[A-Za-z0-9_-]+)*\/?(?:\?[A-Za-z0-9_=&%.-]*)?$/;

export function guvenliDonusYolu(deger: unknown): string {
  if (typeof deger !== "string" || deger.length > 200 || !DONUS_YOLU.test(deger)) {
    return PANEL_YOLU;
  }
  return deger;
}
