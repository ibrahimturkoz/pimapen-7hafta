import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { GIRIS_YOLU, supabaseGenelAyar } from "./ayar";

// Kullanıcının oturumuyla çalışır: her sorgu RLS'ten geçer. İstek başına yeni istemci.
export async function kullaniciIstemcisi(): Promise<SupabaseClient> {
  const cerezDeposu = await cookies();
  const { url, anahtar } = supabaseGenelAyar();
  return createServerClient(url, anahtar, {
    cookies: {
      getAll: () => cerezDeposu.getAll(),
      setAll(cerezler) {
        try {
          for (const { name, value, options } of cerezler) cerezDeposu.set(name, value, options);
        } catch {
          // Server Component çerez yazamaz; oturumu proxy yeniler.
        }
      },
    },
  });
}

const uyelikSemasi = z.object({
  atolye_id: z.uuid(),
  rol: z.enum(["sahip", "calisan"]),
  atolyeler: z.object({ ad: z.string(), slug: z.string() }),
});

export type UstaOturumu = {
  db: SupabaseClient;
  kullaniciId: string;
  atolye: { id: string; ad: string; slug: string; rol: "sahip" | "calisan" } | null;
};

// Atölye kimliği istemciden alınmaz: doğrulanmış oturumun üyeliğinden okunur.
export const ustaOturumu = cache(async (): Promise<UstaOturumu | null> => {
  const db = await kullaniciIstemcisi();
  const { data, error } = await db.auth.getClaims();
  const kullaniciId = data?.claims.sub;
  if (error || !kullaniciId) return null;

  const uyelik = await db
    .from("uyeler")
    .select("atolye_id, rol, atolyeler(ad, slug)")
    .eq("kullanici_id", kullaniciId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (uyelik.error) {
    console.error("uyelik_oku", uyelik.error.code);
    throw new Error("Üyelik okunamadı.");
  }

  const satir = uyelik.data ? uyelikSemasi.parse(uyelik.data) : null;
  return {
    db,
    kullaniciId,
    atolye: satir && {
      id: satir.atolye_id,
      ad: satir.atolyeler.ad,
      slug: satir.atolyeler.slug,
      rol: satir.rol,
    },
  };
});

export type AtolyeOturumu = UstaOturumu & { atolye: NonNullable<UstaOturumu["atolye"]> };

// Sayfalar için: oturum yoksa girişe yönlendirir. Üyeliği olmayan kullanıcı için null döner.
export async function panelOturumu(): Promise<AtolyeOturumu | null> {
  const oturum = await ustaOturumu();
  if (!oturum) redirect(GIRIS_YOLU);
  return oturum.atolye ? (oturum as AtolyeOturumu) : null;
}

// Sunucu eylemleri için: yönlendirme yapmaz, yetki yoksa null döner.
export async function eylemYetkisi(): Promise<AtolyeOturumu | null> {
  const oturum = await ustaOturumu();
  return oturum?.atolye ? (oturum as AtolyeOturumu) : null;
}
