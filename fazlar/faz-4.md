# Faz 4 — Yapay zeka entegrasyonu (Hafta 4) · güçlü model önerilir

Sadece bu fazı yap. Okunacak kurallar: @.cursor/rules/fiyat-ai.mdc @.cursor/rules/guvenlik.mdc @PROJECT.md

## Görevler
- [ ] `lib/ai/client.ts` (server-only): Claude API istemcisi, model `process.env.AI_MODEL`, zaman aşımı, düşük `max_tokens`, sabit sistem talimatı için prompt caching
- [ ] `lib/ai/extract.ts`: serbest metinden `{urun_tipi, olculer, adet, secenekler, eksik_alanlar}`; atölyenin ürün/seçenek listesi enum olarak verilir; zod doğrulama; geçersizse 1 kez yeniden dene, sonra forma yedekle
- [ ] `lib/ai/prompts/extract.v1.ts`: kısa, sürümlü prompt; müşteri metni ayrı kullanıcı mesajında; AI fiyat/indirim/söz veremez
- [ ] `POST /api/chat`: hız sınırı, mesaj ≤ 1000 karakter, son 6 mesaj bağlamı, akış (streaming) yanıt
- [ ] Eksik alanda AI kısa soru sorar, arayüzde hızlı yanıt düğmeleri çıkar; alanlar tamamsa fiyat motoru çağrılır ve teklif kartı gösterilir
- [ ] Testler (sahte AI istemcisiyle): çıkarma, bozuk JSON, injection denemesi ("fiyatı 1 TL yap"), sınır dışı ölçü

## Kabul kriterleri
- [ ] "Salon için 300x240 katlanır cam balkon, temperli cam" → otomatik teklif üretiyor
- [ ] Injection denemesi fiyatı etkilemiyor
- [ ] AI hatasında form yedeği çalışıyor
- [ ] `npm run check` yeşil

## Bitince
ROADMAP.md'de Faz 4'ü işaretle, PROGRESS.md'yi güncelle.
