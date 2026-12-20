import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { GIRIS_YOLU, PANEL_YOLU, supabaseGenelAyar } from "@/lib/auth/ayar";
import { icerikGuvenlikPolitikasi, nonceUret } from "@/lib/guvenlik/basliklar";

const CSP = "Content-Security-Policy";

// Her sayfa isteğinde yeni nonce: Next, istek başlığındaki CSP'den okuyup kendi betiklerine ekler.
// Proxy ayrıca oturumu yeniler ve girişsiz ziyaretçiyi yönlendirir. Yetkinin asıl denetimi her
// sayfa ve sunucu eyleminde (lib/auth/sunucu) ve veritabanında RLS ile yapılır.
export async function proxy(istek: NextRequest) {
  const csp = icerikGuvenlikPolitikasi({
    nonce: nonceUret(),
    gelistirme: process.env.NODE_ENV === "development",
  });

  // Supabase çerezleri yenilerse istek başlıkları değişir; yanıt her seferinde CSP ile yeniden kurulur.
  const devam = () => {
    const basliklar = new Headers(istek.headers);
    basliklar.set(CSP, csp);
    const sonuc = NextResponse.next({ request: { headers: basliklar } });
    sonuc.headers.set(CSP, csp);
    return sonuc;
  };

  let yanit = devam();
  const { pathname, search } = istek.nextUrl;
  const panelde = pathname === PANEL_YOLU || pathname.startsWith(`${PANEL_YOLU}/`);
  if (!panelde && pathname !== GIRIS_YOLU) return yanit;

  const { url, anahtar } = supabaseGenelAyar();
  const db = createServerClient(url, anahtar, {
    cookies: {
      getAll: () => istek.cookies.getAll(),
      setAll(cerezler, basliklar) {
        for (const { name, value } of cerezler) istek.cookies.set(name, value);
        yanit = devam();
        for (const { name, value, options } of cerezler) yanit.cookies.set(name, value, options);
        for (const [ad, deger] of Object.entries(basliklar)) yanit.headers.set(ad, deger);
      },
    },
  });

  // getClaims imzayı doğrular; süresi dolmak üzere olan oturumu yeniler ve çerezi setAll ile yazar.
  const { data } = await db.auth.getClaims();
  const girisli = Boolean(data?.claims.sub);

  if (!girisli && panelde) {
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

// Statik ana sayfa ("/"), API ve derleme çıktıları hariç tüm sayfalar. "/"nin CSP'si next.config.ts'de.
export const config = {
  matcher: ["/((?!api/|_next/static/|_next/image|favicon\\.ico).+)"],
};
