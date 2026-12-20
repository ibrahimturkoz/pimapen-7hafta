import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { GIRIS_YOLU, PANEL_YOLU, supabaseGenelAyar } from "@/lib/auth/ayar";

// Proxy oturumu yeniler ve girişsiz ziyaretçiyi yönlendirir. Yetkinin asıl denetimi her sayfa ve
// sunucu eyleminde (lib/auth/sunucu) ve veritabanında RLS ile yapılır; proxy tek başına güvenilmez.
export async function proxy(istek: NextRequest) {
  let yanit = NextResponse.next({ request: istek });
  const { url, anahtar } = supabaseGenelAyar();

  const db = createServerClient(url, anahtar, {
    cookies: {
      getAll: () => istek.cookies.getAll(),
      setAll(cerezler, basliklar) {
        for (const { name, value } of cerezler) istek.cookies.set(name, value);
        yanit = NextResponse.next({ request: istek });
        for (const { name, value, options } of cerezler) yanit.cookies.set(name, value, options);
        for (const [ad, deger] of Object.entries(basliklar)) yanit.headers.set(ad, deger);
      },
    },
  });

  // getClaims imzayı doğrular; süresi dolmak üzere olan oturumu yeniler ve çerezi setAll ile yazar.
  const { data } = await db.auth.getClaims();
  const girisli = Boolean(data?.claims.sub);
  const { pathname, search } = istek.nextUrl;

  if (!girisli && pathname.startsWith(PANEL_YOLU)) {
    const hedef = new URL(GIRIS_YOLU, istek.url);
    if (pathname !== PANEL_YOLU || search) hedef.searchParams.set("sonra", pathname + search);
    return yonlendir(hedef, yanit);
  }
  if (girisli && pathname === GIRIS_YOLU) {
    return yonlendir(new URL(PANEL_YOLU, istek.url), yanit);
  }
  return yanit;
}

// Yenilenen ya da silinen oturum çerezleri yönlendirme yanıtında da gitmeli.
function yonlendir(hedef: URL, kaynak: NextResponse): NextResponse {
  const yanit = NextResponse.redirect(hedef);
  for (const cerez of kaynak.cookies.getAll()) yanit.cookies.set(cerez);
  yanit.headers.set("Cache-Control", "private, no-store");
  return yanit;
}

export const config = {
  matcher: ["/panel/:path*", "/giris"],
};
