# Faz 1: Proje iskeleti (15 dk)

**Oku:** `.cursor/rules/` → `00-genel` + 4 ilke dosyasının tümü. Başka faz dosyasını açma.
**Ön koşul:** Faz 0 tamamlandı.

## TODO
- [x] Next.js (App Router, TS, `src/`) kur; sürümleri `TEKNOLOJILER.md`'den sabitle
- [x] ESLint, Prettier, Vitest kur
- [x] `check` betiği: lint + `tsc --noEmit` + `vitest run --passWithNoTests`
- [x] `lib/env.ts`: ortam değişkenlerini zod ile doğrula
- [x] GitHub Actions: push'ta `npm ci && npm run check`

## 4 ilke kontrolü
- [x] **Güvenlik:** `package-lock.json` commit edilir; `npm audit` temiz
- [x] **Performans:** Varsayılan Server Component
- [x] **UX:** Kök `loading`, `error`, `not-found` sayfaları
- [x] **Tasarım:** `lang="tr"` ve `next/font`

## Bitti ölçütü
`npm run check` ve CI yeşil.

## Kapanış
- [x] `npm run check` başarılı
- [x] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-1: Proje iskeleti" && git push`
