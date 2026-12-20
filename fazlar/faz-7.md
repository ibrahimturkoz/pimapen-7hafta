# Faz 7: PDF teklif (15 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `performans`, `tasarim`. Başka faz dosyasını açma.
**Ön koşul:** Faz 6 tamamlandı.

## TODO
- [ ] `lib/pdf`: atölye, kalemler, toplam, geçerlilik tarihi
- [ ] Türkçe karakter destekli yazı tipi göm
- [ ] İndirme route'u (takip kodu ile)

## 4 ilke kontrolü
- [ ] **Güvenlik:** Kodsuz veya yanlış kodla 404; `Cache-Control: private, no-store`
- [ ] **Performans:** PDF istek üzerine üretilir, arayüzü bloklamaz
- [ ] **UX:** İndirme sırasında durum göstergesi ve anlamlı dosya adı
- [ ] **Tasarım:** Para `tr-TR` biçiminde, düzenli tablo

## Bitti ölçütü
ğ, ş, İ doğru görünüyor; toplam ekranla aynı.

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-7: PDF teklif" && git push`
