# Faz 6: Müşteri talep ekranı (20 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `ux`, `tasarim`, `guvenlik`. Başka faz dosyasını açma.
**Ön koşul:** Faz 5 tamamlandı.

## TODO
- [x] `/[atolye]/teklif` sayfası: serbest metin + soru akışı
- [x] Manuel form yedeği
- [x] `POST /api/teklif`: zod → fiyat → kayıt
- [x] IP bazlı hız sınırı (Postgres sayaç)
- [x] Kişisel veri aydınlatma metni

## 4 ilke kontrolü
- [x] **Güvenlik:** Atölye ve ürün sunucuda doğrulanır; istek boyutu sınırlı
- [x] **Performans:** AI yanıtı beklenirken akışlı/aşamalı geri bildirim
- [x] **UX:** Yükleniyor, boş, hata durumları; girilen metin kaybolmaz
- [x] **Tasarım:** Tek sütun, net birincil buton

## Bitti ölçütü
Telefonda mesajdan teklif özetine ulaşılıyor.

## Kapanış
- [x] `npm run check` başarılı
- [x] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-6: Müşteri talep ekranı" && git push`
