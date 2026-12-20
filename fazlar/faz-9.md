# Faz 9: Usta girişi ve panel (25 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `performans`, `ux`. Başka faz dosyasını açma.
**Ön koşul:** Faz 8 tamamlandı.

## TODO
- [ ] Supabase Auth ile e-posta girişi (açık kayıt kapalı)
- [ ] `proxy.ts` ile oturum yenileme; her sunucu işleminde yetki kontrolü
- [ ] Teklif ve sipariş listesi: filtre + sayfalama
- [ ] Sipariş durumunu güncelle, geçmişe yaz

## 4 ilke kontrolü
- [ ] **Güvenlik:** Yetki yalnız arayüzde gizleme ile değil sunucu + RLS ile; geçersiz durum geçişi reddedilir
- [ ] **Performans:** Sayfa başına 20 kayıt, yalnız gereken sütunlar
- [ ] **UX:** Boş listede yönlendirici mesaj
- [ ] **Tasarım:** Mobilde kart, geniş ekranda tablo

## Bitti ölçütü
Girişsiz erişim yönlendiriliyor; usta durum değiştirebiliyor.

## Kapanış
- [ ] `npm run check` başarılı
- [ ] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [ ] `ROADMAP.md`'de fazı işaretle
- [ ] `git add -A && git commit -m "faz-9: Usta girişi ve panel" && git push`
