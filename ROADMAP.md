# ROADMAP.md — Faz İndeksi

**Kullanım:** Her faz için yeni bir Cursor sohbeti aç ve şunu yaz:
`@fazlar/faz-1.md bu fazı uygula` (sıradaki faz için numarayı değiştir).
Cursor görevleri sırayla yapar ve bitenleri kendisi işaretler. Faz bitince sohbeti kapat.

## Fazlar
- [ ] **Faz 0** — Hazırlık: hesaplar, anahtarlar, dosyalar (sen yaparsın, Cursor değil) → @fazlar/faz-0.md
- [ ] **Faz 1** — İskelet, güvenlik temeli, veritabanı (Hafta 1) → @fazlar/faz-1.md
- [ ] **Faz 2** — Fiyat motoru (Hafta 2) → @fazlar/faz-2.md
- [ ] **Faz 3** — Arayüz, teklif, sipariş (Hafta 3) → @fazlar/faz-3.md
- [ ] **Faz 4** — Yapay zeka entegrasyonu (Hafta 4) → @fazlar/faz-4.md
- [ ] **Faz 5** — Bildirim ve genişletme (Hafta 5) → @fazlar/faz-5.md
- [ ] **Faz 6** — Yayın, sunum, rapor (Hafta 6) → @fazlar/faz-6.md

## Token tasarruf kuralları
1. Her faz = yeni sohbet. Uzun sohbeti sürdürme.
2. Sadece ilgili faz dosyasını ver; "tüm projeye bak" deme.
3. Hata olursa hata mesajını + tek ilgili dosyayı ver.
4. Güçlü modeli yalnızca Faz 2 ve Faz 4'te kullan; geri kalanında Auto/hızlı model.

## Dört temel ilke (her fazda geçerli)
| İlke | Kural dosyası | Özet |
|---|---|---|
| Güvenlik | .cursor/rules/guvenlik.mdc | RLS, zod, hız sınırı, sırlar sunucuda, AI girdisi güvenilmez |
| Performans ve hız | .cursor/rules/performans.mdc | Lighthouse ≥ 90, JS < 150 KB, sayfalama, önbellek, streaming |
| Kullanıcı deneyimi (UX) | .cursor/rules/ui-ux.mdc | Mobil öncelikli, loading/boş/hata durumları, erişilebilirlik |
| Front-end tasarım kalitesi | .cursor/rules/frontend-tasarim.mdc | Token'lı tema, tipografi hiyerarşisi, kontrast, şablon görünümünden kaçınma |