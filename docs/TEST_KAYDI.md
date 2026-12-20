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
| 20.12.2026 | Faz 3 | `supabase db push --remote --include-seed` | Başarılı | 1 migration (8 tablo, RLS, yetkiler, indeksler) + seed: 1 atölye, 3 ürün tipi, 8 fiyat kuralı |
| 20.12.2026 | Faz 3 | `npm run test:db` (iki atölyeyle çapraz erişim, gerçek Supabase) | Başarılı | 39 test: anonim rol 8 tabloda 42501; A, B'nin 8 tablodaki satırını göremez; B adına ekleme/güncelleme/silme, satırı B'ye taşıma, B'nin teklifine kalem bağlama (FK 23503), kendini B'ye üye yapma engelli; takip kodu istemciden belirlenemez; durum geçmişi yalnız tetikleyiciyle yazılır. Geçici kayıtlar test sonunda silinir |
| 20.12.2026 | Faz 3 | `npm run check` | Başarılı | 3 test dosyası, 53 test; durum listesi ↔ DB enum eşleşmesi |
| 20.12.2026 | Faz 3 | `supabase db lint --remote` | Başarılı | `public` ve `private` şemalarında sorun yok (tek bulgu Supabase'in kendi `extensions` fonksiyonunda) |
| 20.12.2026 | Faz 3 | `npm audit` (@supabase/supabase-js, supabase CLI sonrası) | Başarılı | 0 açık |
