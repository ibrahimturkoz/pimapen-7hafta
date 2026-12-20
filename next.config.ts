import type { NextConfig } from "next";
import { API_CSP, ORTAK_GUVENLIK_BASLIKLARI } from "./src/lib/guvenlik/basliklar";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // PDF yazı tipleri çalışma anında diskten okunur; izleyici bunları kendiliğinden bulamaz.
  outputFileTracingIncludes: {
    "/api/teklif/*/pdf": ["./src/lib/pdf/fontlar/*.ttf"],
  },
  experimental: {
    // Formların en büyüğü birkaç KB; varsayılan 1 MB gereksiz yük kapısı.
    serverActions: { bodySizeLimit: "64kb" },
  },
  // Aynı başlığı eşleşen birden çok kural koyarsa sonraki kazanır: genel kural başta.
  async headers() {
    return [
      { source: "/:path*", headers: [...ORTAK_GUVENLIK_BASLIKLARI] },
      // Sayfaların CSP'si istek başına nonce ile src/proxy.ts'de.
      { source: "/api/:path*", headers: [{ key: "Content-Security-Policy", value: API_CSP }] },
      // Takip bağlantısı gizli koddur: arama motoruna ve Referer ile başka siteye gitmez.
      {
        source: "/takip/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      // Panel kişisel veri gösterir: dizine girmez.
      ...["/panel", "/panel/:path*", "/giris"].map((source) => ({
        source,
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      })),
    ];
  },
};

export default nextConfig;
