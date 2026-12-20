# Faz 11: Yönetim: ürün ve fiyat (15 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `ux`. Başka faz dosyasını açma.
**Ön koşul:** Faz 10 tamamlandı.

## TODO
- [ ] Ürün tipi ve fiyat kuralı ekle/düzenle/pasifleştir
- [ ] Panel özeti: bekleyen teklif, aktif sipariş
- [ ] Eski tekliflerin kalem fiyatları değişmesin

## 4 ilke kontrolü
- [ ] **Güvenlik:** Yalnız atölye sahibi rolü; zod + RLS
- [ ] **Performans:** Özet tek toplu sorgu
- [ ] **UX:** TL girişi kuruşa güvenli çevrilir; silmeden önce onay
- [ ] **Tasarım:** Panel bileşenleri tasarım sistemiyle aynı

## Bitti ölçütü
Yeni ürün tipi mevcut formüllerle koda dokunmadan ekleniyor.

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-11: Yönetim: ürün ve fiyat" && git push`
