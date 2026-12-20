# Faz 4: Fiyat motoru (20 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`. Başka faz dosyasını açma.
**Ön koşul:** Faz 3 tamamlandı.

## TODO
- [ ] `lib/pricing`: saf fonksiyon, DB ve AI bağımlılığı yok
- [ ] Girdi: ölçü (mm tamsayı), adet, seçenekler, fiyat kuralı
- [ ] Çıktı: kalem kalem döküm ve kuruş toplam
- [ ] Yuvarlama kuralını tek yerde tanımla
- [ ] Sınır testleri: 0, negatif, aşırı büyük, bilinmeyen seçenek

## 4 ilke kontrolü
- [ ] **Güvenlik:** İstemciden veya AI'dan gelen fiyat alanı yok sayılır
- [ ] **Performans:** Senkron, ağ çağrısı yok
- [ ] **UX:** Hatalar anlaşılır Türkçe koda eşlenir
- [ ] **Tasarım:** Döküm etiketleri ekranda ve PDF'te ortak

## Bitti ölçütü
3 ürün için testler geçiyor; aynı girdi aynı fiyat.

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-4: Fiyat motoru" && git push`
