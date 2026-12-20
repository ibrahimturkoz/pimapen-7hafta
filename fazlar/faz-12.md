# Faz 12: Güvenlik sertleştirme (15 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`. Başka faz dosyasını açma.
**Ön koşul:** Faz 11 tamamlandı.

## TODO
- [ ] CSP, HSTS, `nosniff`, `Referrer-Policy`, `frame-ancestors`
- [ ] Tüm route'larda zod ve hız sınırı taraması
- [ ] RLS çapraz erişim testini tekrarla
- [ ] `npm audit` ve sır taraması

## 4 ilke kontrolü
- [ ] **Güvenlik:** Bu fazın tamamı; bulgular `docs/TEST_KAYDI.md`'ye
- [ ] **Performans:** Başlıklar statik önbelleği gereksiz bozmaz
- [ ] **UX:** Hata mesajı iç ayrıntı sızdırmaz, ne yapılacağını söyler
- [ ] **Tasarım:** CSP sonrası iki tema ve yazı tipleri sağlam

## Bitti ölçütü
Yüksek/kritik açık yok veya gerekçesi kayıtlı.

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-12: Güvenlik sertleştirme" && git push`
