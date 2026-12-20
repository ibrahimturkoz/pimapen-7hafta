# Faz 11: Yönetim: ürün ve fiyat (15 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `ux`. Başka faz dosyasını açma.
**Ön koşul:** Faz 10 tamamlandı.

## TODO
- [x] Ürün tipi ve fiyat kuralı ekle/düzenle/pasifleştir
- [x] Panel özeti: bekleyen teklif, aktif sipariş
- [x] Eski tekliflerin kalem fiyatları değişmesin

## 4 ilke kontrolü
- [x] **Güvenlik:** Yalnız atölye sahibi rolü; zod + RLS
- [x] **Performans:** Özet tek toplu sorgu
- [x] **UX:** TL girişi kuruşa güvenli çevrilir; silmeden önce onay
- [x] **Tasarım:** Panel bileşenleri tasarım sistemiyle aynı

## Bitti ölçütü
Yeni ürün tipi mevcut formüllerle koda dokunmadan ekleniyor.

## Kapanış
- [x] `npm run check` başarılı
- [x] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-11: Yönetim: ürün ve fiyat" && git push`
