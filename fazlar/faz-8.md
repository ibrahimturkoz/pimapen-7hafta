# Faz 8: Onay ve sipariş (15 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `ux`. Başka faz dosyasını açma.
**Ön koşul:** Faz 7 tamamlandı.

## TODO
- [ ] `/takip/[kod]`: teklif görüntüleme
- [ ] Onayla düğmesi → tek işlemde sipariş (DB fonksiyonu)
- [ ] Süresi geçmiş teklif onaylanamaz
- [ ] Sipariş durum zaman çizelgesi

## 4 ilke kontrolü
- [ ] **Güvenlik:** Onay yalnız POST; tekrar istek ikinci sipariş açmaz; sayfa `noindex`
- [ ] **Performans:** Tek sorguda teklif + kalemler
- [ ] **UX:** Onay öncesi özet ve doğrulama, sonrasında net başarı mesajı
- [ ] **Tasarım:** Durumlar renk + metin ile gösterilir

## Bitti ölçütü
Çift tıklama tek sipariş oluşturuyor.

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-8: Onay ve sipariş" && git push`
