import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // PDF yazı tipleri çalışma anında diskten okunur; izleyici bunları kendiliğinden bulamaz.
  outputFileTracingIncludes: {
    "/api/teklif/*/pdf": ["./src/lib/pdf/fontlar/*.ttf"],
  },
  // Takip bağlantısı gizli koddur: arama motoruna ve Referer ile başka siteye gitmez.
  async headers() {
    return [
      {
        source: "/takip/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

export default nextConfig;
