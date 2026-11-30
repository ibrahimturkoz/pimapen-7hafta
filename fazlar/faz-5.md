# Faz 5 — Bildirim ve genişletme (Hafta 5)

Sadece bu fazı yap. Okunacak kurallar: @.cursor/rules/guvenlik.mdc @.cursor/rules/performans.mdc @.cursor/rules/frontend-tasarim.mdc @PROJECT.md

## Görevler
- [ ] `lib/email`: Resend istemcisi (server-only) + sade Türkçe şablonlar (teklif hazır, durum değişti); telefon/e-posta loglanmaz
- [ ] Durum değişince: `siparis_durum_gecmisi` kaydı, e-posta yanıtı bloklamadan (`after()`) gönderilir, sonuç `bildirim_log`'a yazılır, hata olursa tekrar denemeye uygun kayıt kalır
- [ ] Seed ve panel üzerinden "cam balkon" ve "mobilya" ürün tipleri + fiyat kuralları
- [ ] `/panel/fiyatlar`: ürün tipi ekleme/düzenleme, kaydetmeden önce değişiklik özeti
- [ ] Hata düzeltme turu: `npm audit`, bağımlılık temizliği, Lighthouse, erişilebilirlik kontrolü

## Kabul kriterleri
- [ ] Durum değişince müşteriye e-posta gidiyor
- [ ] 3 sektör (pimapen, cam balkon, mobilya) çalışıyor
- [ ] Yeni ürün tipi koda dokunmadan ekleniyor
- [ ] `npm run check` yeşil

## Bitince
ROADMAP.md'de Faz 5'i işaretle, PROGRESS.md'yi güncelle.
