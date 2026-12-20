# Faz 3: Veritabanı ve RLS (25 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `performans`. Başka faz dosyasını açma.
**Ön koşul:** Faz 2 tamamlandı.

## TODO
- [ ] Tablolar: `atolyeler`, `uyeler`, `urun_tipleri`, `fiyat_kurallari`, `teklifler`, `teklif_kalemleri`, `siparisler`, `durum_gecmisi`
- [ ] Her tabloda `atolye_id` (`atolyeler` için `id`), para alanları kuruş `bigint`
- [ ] Tüm tablolarda RLS; üyelik tabanlı politikalar
- [ ] Tahmin edilemez `takip_kodu` (en az 128 bit rastgele, benzersiz)
- [ ] Seed: 1 atölye, 3 ürün tipi
- [ ] İki atölyeyle çapraz erişim testi

## 4 ilke kontrolü
- [ ] **Güvenlik:** Anonim rolün tablolara doğrudan erişimi yok; secret key yalnız sunucuda
- [ ] **Performans:** `atolye_id`, `takip_kodu`, `created_at` indeksleri
- [ ] **UX:** Seed verisi Türkçe ve gerçekçi
- [ ] **Tasarım:** Durum adları tek bir sabit listeden gelir

## Bitti ölçütü
A atölyesi B'nin verisini okuyamıyor ve yazamıyor (test kayıtlı).

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-3: Veritabanı ve RLS" && git push`
