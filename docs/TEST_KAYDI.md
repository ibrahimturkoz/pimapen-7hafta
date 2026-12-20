# Test Kaydı

| Tarih | Faz | Komut/Senaryo | Sonuç | Not |
|---|---|---|---|---|
| 20.12.2026 | Faz 1 | `npm run check` (eslint + `tsc --noEmit` + vitest) | Başarılı | 1 test dosyası, 2 test (env doğrulama) |
| 20.12.2026 | Faz 1 | `npm run build` | Başarılı | `/` ve `/_not-found` statik |
| 20.12.2026 | Faz 1 | `npm audit` | Başarılı | 0 açık; eslint 9.39.5 "desteklenmiyor" uyarısı (sürüm bilinçli sabit) |
| 20.12.2026 | Faz 2 | `npm run check` | Başarılı | 2 test dosyası, 51 test; 48 kontrast çifti (açık+koyu) WCAG AA |
| 20.12.2026 | Faz 2 | `npm run build` | Başarılı | Tailwind 4.3.5; `/tasarim` yalnız geliştirmede, üretimde 404 |
| 20.12.2026 | Faz 2 | `npm audit` (tailwindcss, @tailwindcss/postcss sonrası) | Başarılı | 0 açık |
| 20.12.2026 | Faz 2 | `/tasarim` 360 px, açık/koyu tema | Başarılı | `scrollWidth` 360 (taşma yok); tüm etkileşimli öğeler ≥ 44 px; `:focus-visible` 3 px halka |
| 20.12.2026 | Faz 2 | Klavye gezinme | Başarılı | "İçeriğe geç" bağlantısı, etiketli alanlar, `aria-invalid` + `aria-describedby` hata bağı |
