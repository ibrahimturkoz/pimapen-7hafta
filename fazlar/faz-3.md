# Faz 3: Veritabanı ve RLS (25 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `performans`. Başka faz dosyasını açma.
**Ön koşul:** Faz 2 tamamlandı.

## TODO
- [x] Tablolar: `atolyeler`, `uyeler`, `urun_tipleri`, `fiyat_kurallari`, `teklifler`, `teklif_kalemleri`, `siparisler`, `durum_gecmisi`
- [x] Her tabloda `atolye_id` (`atolyeler` için `id`), para alanları kuruş `bigint`
- [x] Tüm tablolarda RLS; üyelik tabanlı politikalar
- [x] Tahmin edilemez `takip_kodu` (en az 128 bit rastgele, benzersiz)
- [x] Seed: 1 atölye, 3 ürün tipi
- [x] İki atölyeyle çapraz erişim testi

## 4 ilke kontrolü
- [x] **Güvenlik:** Anonim rolün tablolara doğrudan erişimi yok; secret key yalnız sunucuda
- [x] **Performans:** `atolye_id`, `takip_kodu`, `created_at` indeksleri
- [x] **UX:** Seed verisi Türkçe ve gerçekçi
- [x] **Tasarım:** Durum adları tek bir sabit listeden gelir

## Bitti ölçütü
A atölyesi B'nin verisini okuyamıyor ve yazamıyor (test kayıtlı).

## Kapanış
- [x] `npm run check` başarılı
- [x] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-3: Veritabanı ve RLS" && git push`
