# Faz 4: Fiyat motoru (20 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`. Başka faz dosyasını açma.
**Ön koşul:** Faz 3 tamamlandı.

## TODO
- [x] `lib/pricing`: saf fonksiyon, DB ve AI bağımlılığı yok
- [x] Girdi: ölçü (mm tamsayı), adet, seçenekler, fiyat kuralı
- [x] Çıktı: kalem kalem döküm ve kuruş toplam
- [x] Yuvarlama kuralını tek yerde tanımla
- [x] Sınır testleri: 0, negatif, aşırı büyük, bilinmeyen seçenek

## 4 ilke kontrolü
- [x] **Güvenlik:** İstemciden veya AI'dan gelen fiyat alanı yok sayılır
- [x] **Performans:** Senkron, ağ çağrısı yok
- [x] **UX:** Hatalar anlaşılır Türkçe koda eşlenir
- [x] **Tasarım:** Döküm etiketleri ekranda ve PDF'te ortak

## Bitti ölçütü
3 ürün için testler geçiyor; aynı girdi aynı fiyat.

## Kapanış
- [x] `npm run check` başarılı
- [x] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-4: Fiyat motoru" && git push`
