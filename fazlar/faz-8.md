# Faz 8: Onay ve sipariş (15 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `ux`. Başka faz dosyasını açma.
**Ön koşul:** Faz 7 tamamlandı.

## TODO
- [x] `/takip/[kod]`: teklif görüntüleme
- [x] Onayla düğmesi → tek işlemde sipariş (DB fonksiyonu)
- [x] Süresi geçmiş teklif onaylanamaz
- [x] Sipariş durum zaman çizelgesi

## 4 ilke kontrolü
- [x] **Güvenlik:** Onay yalnız POST; tekrar istek ikinci sipariş açmaz; sayfa `noindex`
- [x] **Performans:** Tek sorguda teklif + kalemler
- [x] **UX:** Onay öncesi özet ve doğrulama, sonrasında net başarı mesajı
- [x] **Tasarım:** Durumlar renk + metin ile gösterilir

## Bitti ölçütü
Çift tıklama tek sipariş oluşturuyor.

## Kapanış
- [x] `npm run check` başarılı
- [x] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-8: Onay ve sipariş" && git push`
