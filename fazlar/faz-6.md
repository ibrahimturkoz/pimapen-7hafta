# Faz 6: Müşteri talep ekranı (20 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `ux`, `tasarim`, `guvenlik`. Başka faz dosyasını açma.
**Ön koşul:** Faz 5 tamamlandı.

## TODO
- [ ] `/[atolye]/teklif` sayfası: serbest metin + soru akışı
- [ ] Manuel form yedeği
- [ ] `POST /api/teklif`: zod → fiyat → kayıt
- [ ] IP bazlı hız sınırı (Postgres sayaç)
- [ ] Kişisel veri aydınlatma metni

## 4 ilke kontrolü
- [ ] **Güvenlik:** Atölye ve ürün sunucuda doğrulanır; istek boyutu sınırlı
- [ ] **Performans:** AI yanıtı beklenirken akışlı/aşamalı geri bildirim
- [ ] **UX:** Yükleniyor, boş, hata durumları; girilen metin kaybolmaz
- [ ] **Tasarım:** Tek sütun, net birincil buton

## Bitti ölçütü
Telefonda mesajdan teklif özetine ulaşılıyor.

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-6: Müşteri talep ekranı" && git push`
