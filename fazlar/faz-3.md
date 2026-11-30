# Faz 3 — Arayüz, teklif, sipariş (Hafta 3)

Sadece bu fazı yap. AI henüz yok; müşteri girdisi FORM ile alınır.
Okunacak kurallar: @.cursor/rules/ui-ux.mdc @.cursor/rules/frontend-tasarim.mdc @.cursor/rules/performans.mdc @.cursor/rules/guvenlik.mdc @PROJECT.md

## Görevler
- [ ] `/sohbet`: mobil öncelikli form (ürün tipi, ölçü, adet, seçenekler, ad/telefon/e-posta); mesaj balonu bileşenleri Faz 4 için hazır
- [ ] `POST /api/quote`: zod doğrulama + hız sınırı (rate_limits) → fiyat motoru → teklifler kaydı + tahmin edilemez `takip_kodu`
- [ ] `lib/pdf`: @react-pdf/renderer teklif PDF'i (Türkçe karakter destekli font); `GET /api/quote/[kod]/pdf`
- [ ] Teklif kartı: net fiyat dökümü, "Onayla" ve "PDF indir"
- [ ] `POST /api/order`: yalnızca takip kodu sahibi teklifi siparişe çevirir; siparisler + durum geçmişi kaydı
- [ ] `/panel/siparisler`: sayfalamalı liste, durum rozetleri, yetkili durum değiştirme, loading/boş/hata durumları
- [ ] `/takip/[kod]`: müşteri için adım göstergeli durum sayfası

## Kabul kriterleri
- [ ] Formdan teklif → PDF → sipariş → panelde görünüyor
- [ ] Anonim kullanıcı başka teklifi göremiyor
- [ ] Lighthouse mobil performans ≥ 90
- [ ] `npm run check` yeşil

## Bitince
ROADMAP.md'de Faz 3'ü işaretle, PROGRESS.md'yi güncelle.
