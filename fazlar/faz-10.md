# Faz 10: E-posta bildirimi (10 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `performans`. Başka faz dosyasını açma.
**Ön koşul:** Faz 9 tamamlandı.

## TODO
- [ ] `lib/email`: teklif, onay, durum şablonları
- [ ] Gönderimi `after()` ile yanıt sonrasına al
- [ ] Gönderim hatasını kişisel veri yazmadan logla

## 4 ilke kontrolü
- [ ] **Güvenlik:** Alıcı DB'den okunur; kullanıcı metni kaçışlanır; gönderici alan adı doğrulanır
- [ ] **Performans:** İşlem e-postayı beklemez
- [ ] **UX:** E-posta başarısız olsa da sipariş kaydolur
- [ ] **Tasarım:** Sade, mobil uyumlu şablon ve takip bağlantısı

## Bitti ölçütü
Durum değişince test adresine e-posta geliyor.

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-10: E-posta bildirimi" && git push`
