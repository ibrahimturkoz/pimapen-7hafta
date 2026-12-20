# Faz 0: Hazırlık (süre dışı)

**Oku:** `.cursor/rules/` → `00-genel`, `guvenlik`. Başka faz dosyasını açma.

## TODO
- [x] Node 24 LTS, Git ve Cursor Pro'yu doğrula
- [x] GitHub'da mevcut `pimapen-7hafta` deposu doğrulandı, dosyalar ilk commit olarak yüklenecek
- [x] Supabase, Vercel, Resend hesaplarını ve Gemini API anahtarını hazırla
- [x] `.gitignore` içinde `.env*` olduğunu, `!.env.example` istisnasını kontrol et

## 4 ilke kontrolü
- [x] **Güvenlik:** Anahtarlar yalnızca `.env.local` ve Vercel'de; hesaplarda 2FA açık
- [x] **Performans:** Ücretsiz plan limitlerini not et
- [x] **UX:** Örnek 3 müşteri mesajı yaz (her ürün için bir tane)
- [x] **Tasarım:** Renk ve yazı tipi kararını tek satırla not et

## Bitti ölçütü
Depo GitHub'da görünüyor, hesaplar hazır.

## Kapanış
- [x] `ROADMAP.md`'de fazı işaretle
- [x] `git add -A && git commit -m "faz-0: Hazırlık" && git push`
