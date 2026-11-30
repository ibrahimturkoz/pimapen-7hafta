# Faz 2 — Fiyat motoru (Hafta 2) · güçlü model önerilir

Sadece bu fazı yap. Okunacak kurallar: @.cursor/rules/fiyat-ai.mdc @PROJECT.md

## Görevler
- [ ] `lib/pricing/types.ts`: zod şemaları (PriceInput, PricingRules, PriceBreakdown); para kuruş tamsayı
- [ ] `lib/pricing/calculate.ts`: saf `calculatePrice()`; m² ve adet birimi, minimum alan, cam/renk farkı, aksesuar, KDV, kalem kalem döküm
- [ ] `lib/pricing/calculate.test.ts`: pimapen ve cam balkon senaryoları, uç değerler, kuruş yuvarlama, geçersiz girdi hataları
- [ ] `lib/db/pricing-rules.ts`: atölye bazında kuralları çeker, `unstable_cache` + etiketle geçersiz kılma
- [ ] `/panel/fiyat-test`: ürün, ölçü, adet, cam, renk seçilince fiyat dökümü (shadcn form, anlık doğrulama)

## Kabul kriterleri
- [ ] Testler yeşil, aynı girdi her zaman aynı fiyatı veriyor
- [ ] `lib/pricing` içinde ağ, veritabanı veya AI çağrısı yok
- [ ] `npm run check` yeşil

## Bitince
ROADMAP.md'de Faz 2'yi işaretle, PROGRESS.md'yi güncelle.
