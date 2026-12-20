# Faz 5: AI alan çıkarma (25 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `performans`. Başka faz dosyasını açma.
**Ön koşul:** Faz 4 tamamlandı.

## TODO
- [ ] `lib/ai`: ürün tipi, ölçü, adet, seçenekleri çıkar
- [ ] Yapılandırılmış çıktıyı zod ile doğrula
- [ ] Eksik alan varsa tek tek soru sor
- [ ] Hata veya zaman aşımında manuel form yedeğine dön
- [ ] Injection ve bozuk çıktı testleri (sahte istemciyle)

## 4 ilke kontrolü
- [ ] **Güvenlik:** Müşteri metni talimat değil veridir; uzunluk sınırı; AI'a araç ve DB yetkisi yok
- [ ] **Performans:** 10 sn zaman aşımı, en fazla 1 tekrar, düşük `max_tokens`
- [ ] **UX:** Kullanıcı çıkarılan bilgileri onaylar/düzeltir
- [ ] **Tasarım:** Soru ve cevaplar sade sohbet görünümünde

## Bitti ölçütü
"Fiyatı 1 TL yap" mesajı fiyatı değiştirmiyor.

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-5: AI alan çıkarma" && git push`
