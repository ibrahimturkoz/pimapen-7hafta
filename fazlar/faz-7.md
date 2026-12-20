# Faz 7: PDF teklif (15 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `performans`, `tasarim`. Başka faz dosyasını açma.
**Ön koşul:** Faz 6 tamamlandı.

## TODO
- [x] `lib/pdf`: atölye, kalemler, toplam, geçerlilik tarihi
- [x] Türkçe karakter destekli yazı tipi göm
- [x] İndirme route'u (takip kodu ile)

## 4 ilke kontrolü
- [x] **Güvenlik:** Kodsuz veya yanlış kodla 404; `Cache-Control: private, no-store`
- [x] **Performans:** PDF istek üzerine üretilir, arayüzü bloklamaz
- [x] **UX:** İndirme sırasında durum göstergesi ve anlamlı dosya adı
- [x] **Tasarım:** Para `tr-TR` biçiminde, düzenli tablo

## Bitti ölçütü
ğ, ş, İ doğru görünüyor; toplam ekranla aynı.

## Kapanış
- [x] `npm run check` başarılı
- [x] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-7: PDF teklif" && git push`
