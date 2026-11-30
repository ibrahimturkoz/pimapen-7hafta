# Faz 1 — İskelet, güvenlik temeli, veritabanı (Hafta 1)

Sadece bu fazı yap. Okunacak kurallar: @.cursor/rules/guvenlik.mdc @.cursor/rules/veritabani.mdc @.cursor/rules/frontend-tasarim.mdc @PROJECT.md

## Görevler
- [ ] create-next-app: App Router, TypeScript strict, Tailwind, ESLint; shadcn/ui başlat; Vitest ekle
- [ ] package.json'a `check` scripti: lint + `tsc --noEmit` + `vitest run`
- [ ] `lib/env.ts`: .env.example'daki değişkenleri zod ile doğrula
- [ ] `lib/db/client.ts` (tarayıcı) ve `lib/db/server.ts` (sunucu, `import "server-only"`)
- [ ] `supabase/migrations`: veritabani.mdc'deki tüm tablolar, indeksler ve RLS politikaları
- [ ] `supabase/seed.sql`: 1 atölye + pimapen örnek fiyat kuralı
- [ ] `next.config.ts`: güvenlik başlıkları (CSP, X-Frame-Options, Referrer-Policy, X-Content-Type-Options)
- [ ] Supabase Auth ile usta girişi (e-posta + şifre) ve `/panel` için middleware koruması
- [ ] Boş ana sayfa + `/panel` iskeleti; modern tema token'ları (açık/koyu)
- [ ] `.gitignore` içinde `.env*` var, `.env.example` hariç
- [ ] Vercel'e ilk yayın için 5 maddelik adım listesi PROGRESS.md'ye yazıldı

## Kabul kriterleri
- [ ] Boş iskelet canlıda açılıyor
- [ ] Tüm tablolarda RLS açık
- [ ] Girişsiz `/panel` yönlendiriyor
- [ ] `npm run check` yeşil

## Bitince
ROADMAP.md'de Faz 1'i işaretle, PROGRESS.md'yi güncelle (en fazla 5 satır).
