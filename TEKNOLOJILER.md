# Teknolojiler ve Sürümler
Sürümler 14.12.2026 tarihinde npm kayıtlarından alındı. `npm install -E` ile sabitle.

| Alan | Paket | Sürüm |
|---|---|---|
| Çalışma ortamı | Node.js (LTS) | 24.x |
| Çatı | next, eslint-config-next | 16.4.6 |
| Arayüz | react, react-dom | 19.3.1 |
| Dil | typescript | 5.9.3 |
| Stil | tailwindcss, @tailwindcss/postcss | 4.3.5 |
| Doğrulama | zod | 4.6.7 |
| Sunucu sınırı | server-only | 0.0.1 |
| Veritabanı/Auth | @supabase/supabase-js | 2.120.0 |
| SSR oturum | @supabase/ssr | 0.12.7 |
| DB aracı | supabase (CLI) | 3.6.0 |
| AI | @google/genai (model: gemini-3.5-flash-lite) | 3.12.0 |
| PDF | @react-pdf/renderer | 4.9.2 |
| E-posta | resend | 6.44.0 |
| Test | vitest | 5.1.2 |
| Lint/biçim | eslint / prettier | 9.39.5 / 3.10.3 |
| Yayın | Vercel | güncel platform |

## Notlar
- TypeScript 7 çıktı ama typescript-eslint henüz `<6.1` destekliyor; bu yüzden 5.9.3.
- Next 16.5.1 çok yeni (7 Aralık); 16.4.6 tercih edildi. Kurulumdan sonra `npm audit` çalıştır.
- Vercel Hobby planı ticari olmayan kullanım içindir; gerçek işletmede ücretli plan gerekir.
- Resend'de başkalarına e-posta için doğrulanmış alan adı gerekir.
- Gemini API ücretsiz katmanla kullanılır; günlük/dakikalık istek limitlerine dikkat et.