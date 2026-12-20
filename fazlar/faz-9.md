# Faz 9: Usta girişi ve panel (25 dk)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`, `performans`, `ux`. Başka faz dosyasını açma.
**Ön koşul:** Faz 8 tamamlandı.

## TODO
- [x] Supabase Auth ile e-posta girişi (açık kayıt kapalı)
- [x] `proxy.ts` ile oturum yenileme; her sunucu işleminde yetki kontrolü
- [x] Teklif ve sipariş listesi: filtre + sayfalama
- [x] Sipariş durumunu güncelle, geçmişe yaz

## 4 ilke kontrolü
- [x] **Güvenlik:** Yetki yalnız arayüzde gizleme ile değil sunucu + RLS ile; geçersiz durum geçişi reddedilir
- [x] **Performans:** Sayfa başına 20 kayıt, yalnız gereken sütunlar
- [x] **UX:** Boş listede yönlendirici mesaj
- [x] **Tasarım:** Mobilde kart, geniş ekranda tablo

## Bitti ölçütü
Girişsiz erişim yönlendiriliyor; usta durum değiştirebiliyor.

## Kapanış
- [x] `npm run check` başarılı
- [x] Sonucu `docs/TEST_KAYDI.md`'ye yaz
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-9: Usta girişi ve panel" && git push`
