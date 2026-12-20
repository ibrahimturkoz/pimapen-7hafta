import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // PDF yazı tipleri çalışma anında diskten okunur; izleyici bunları kendiliğinden bulamaz.
  outputFileTracingIncludes: {
    "/api/teklif/*/pdf": ["./src/lib/pdf/fontlar/*.ttf"],
  },
};

export default nextConfig;
