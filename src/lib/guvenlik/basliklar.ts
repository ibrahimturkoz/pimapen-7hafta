// next.config.ts ve proxy ikisi de kullanır; bu yüzden server-only değil ve sır içermez.

type CspAyari = {
  // Varsa betik ve stil yalnız bu nonce ile çalışır (istek başına üretilen dinamik sayfalar).
  // Yoksa derlemede üretilen statik sayfa içindir: Next'in satır içi betikleri nonce taşımaz.
  nonce?: string;
  gelistirme: boolean;
};

export function icerikGuvenlikPolitikasi({ nonce, gelistirme }: CspAyari): string {
  // React geliştirmede hata yığınını eval ile kurar; üretimde eval yok.
  const evalIzni = gelistirme ? " 'unsafe-eval'" : "";
  const betik = nonce
    ? `'self' 'nonce-${nonce}' 'strict-dynamic'${evalIzni}`
    : `'self' 'unsafe-inline'${evalIzni}`;
  // Geliştirme hata katmanı satır içi stil ekler; nonce varken 'unsafe-inline' yok sayılır.
  const stil = nonce && !gelistirme ? `'self' 'nonce-${nonce}'` : `'self' 'unsafe-inline'`;

  return [
    "default-src 'self'",
    `script-src ${betik}`,
    `style-src ${stil}`,
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

// JSON ve PDF yanıtları hiçbir kaynak yüklemez, gömülemez.
export const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";

export const ORTAK_GUVENLIK_BASLIKLARI = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // CSP frame-ancestors'u tanımayan eski tarayıcılar için.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
] as const;

export function nonceUret(): string {
  const bayt = new Uint8Array(16);
  crypto.getRandomValues(bayt);
  return btoa(String.fromCharCode(...bayt));
}
