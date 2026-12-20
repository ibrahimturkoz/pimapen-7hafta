# Faz 12: Güvenlik sertleştirme (15 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`. Başka faz dosyasını açma.
**Ön koşul:** Faz 11 tamamlandı.

## TODO
- [x] CSP, HSTS, `nosniff`, `Referrer-Policy`, `frame-ancestors`
- [x] Tüm route'larda zod ve hız sınırı taraması
- [x] RLS çapraz erişim testini tekrarla
- [x] `npm audit` ve sır taraması

## 4 ilke kontrolü
- [x] **Güvenlik:** Bu fazın tamamı; bulgular `docs/TEST_KAYDI.md`'ye
- [x] **Performans:** Başlıklar statik önbelleği gereksiz bozmaz
- [x] **UX:** Hata mesajı iç ayrıntı sızdırmaz, ne yapılacağını söyler
- [x] **Tasarım:** CSP sonrası iki tema ve yazı tipleri sağlam

## Bitti ölçütü
Yüksek/kritik açık yok veya gerekçesi kayıtlı.

## Kapanış
- [x] `npm run check` başarılı
- [x] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-12: Güvenlik sertleştirme" && git push`
