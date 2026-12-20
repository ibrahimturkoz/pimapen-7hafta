# Faz 1: Proje iskeleti (15 dk)

**Oku:** `.cursor/rules/` → `00-genel` + 4 ilke dosyasının tümü. Başka faz dosyasını açma.
**Ön koşul:** Faz 0 tamamlandı.

## TODO
- [ ] Next.js (App Router, TS, `src/`) kur; sürümleri `TEKNOLOJILER.md`'den sabitle
- [ ] ESLint, Prettier, Vitest kur
- [ ] `check` betiği: lint + `tsc --noEmit` + `vitest run --passWithNoTests`
- [ ] `lib/env.ts`: ortam değişkenlerini zod ile doğrula
- [ ] GitHub Actions: push'ta `npm ci && npm run check`

## 4 ilke kontrolü
- [ ] **Güvenlik:** `package-lock.json` commit edilir; `npm audit` temiz
- [ ] **Performans:** Varsayılan Server Component
- [ ] **UX:** Kök `loading`, `error`, `not-found` sayfaları
- [ ] **Tasarım:** `lang="tr"` ve `next/font`

## Bitti ölçütü
`npm run check` ve CI yeşil.

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-1: Proje iskeleti" && git push`
