# Faz 10: E-posta bildirimi (10 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `performans`. Başka faz dosyasını açma.
**Ön koşul:** Faz 9 tamamlandı.

## TODO
- [x] `lib/email`: teklif, onay, durum şablonları
- [x] Gönderimi `after()` ile yanıt sonrasına al
- [x] Gönderim hatasını kişisel veri yazmadan logla

## 4 ilke kontrolü
- [x] **Güvenlik:** Alıcı DB'den okunur; kullanıcı metni kaçışlanır; gönderici alan adı doğrulanır
- [x] **Performans:** İşlem e-postayı beklemez
- [x] **UX:** E-posta başarısız olsa da sipariş kaydolur
- [x] **Tasarım:** Sade, mobil uyumlu şablon ve takip bağlantısı

## Bitti ölçütü
Durum değişince test adresine e-posta geliyor.

## Kapanış
- [x] `npm run check` başarılı
- [x] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-10: E-posta bildirimi" && git push`
