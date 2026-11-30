# Faz 0 — Hazırlık (SEN yaparsın, Cursor'a yaptırma) · ~30 dk

Bu fazda kod yok. Sırayla yap, bitirdikçe kutuyu işaretle. Siteler arayüzü değiştirmiş olabilir; menü adları biraz farklı çıkarsa benzerini seç.
Sırları (gizli anahtarlar) kimseyle paylaşma, ekran görüntüsüne alma, GitHub'a yükleme.

## 1) GitHub
- [ ] github.com hesabın var / aç
- [ ] Sağ üst "+" → "New repository": ad `pimapen-7hafta`, **Private**, README/gitignore ekleme (boş kalsın), "Create repository"
- [ ] Repo adresini not et (Vercel ve git için lazım)

## 2) Supabase
- [ ] supabase.com'a GitHub ile giriş yap
- [ ] "New organization": Name `pimapen`, Type `Personal`, Plan `Free` → Create organization
- [ ] "New project": proje adı `pimapen`; **Database password**'ü oluştur ve güvenli bir yere kaydet (sonra görünmez); Region `Europe`
- [ ] "Data access" bölümünde:
  - [ ] Enable Data API → **işaretli**
  - [ ] Enable RLS on new tables automatically → **işaretle**
  - [ ] Grant API access to new tables automatically → **boş bırak**
- [ ] "Create new project"; durum "Healthy" olana kadar bekle (1-2 dk)
- [ ] Üstteki yeşil **Connect** düğmesi → `.env.local` sekmesi: Project URL ve Publishable key'i not et (veya kopyala simgesiyle kopyala)
- [ ] Sol alt dişli → **Project Settings → API Keys** → "Secret keys" altındaki anahtarı Reveal ile göster, kopyala (gizli!)
- [ ] Connect panelindeki "Install packages / Add files" adımlarını UYGULAMA; Faz 1'de Cursor yapacak

## 3) Vercel
- [ ] vercel.com'a GitHub ile giriş yap (ücretsiz Hobby planı)
- [ ] Şimdilik başka bir şey yapma; proje Faz 1'de yayınlanacak

## 4) Resend (e-posta, Faz 5'te lazım)
- [ ] resend.com'da hesap aç
- [ ] "API Keys" → "Create API Key" → anahtarı kopyala
- [ ] Not: kendi alan adını doğrulamadıysan deneme e-postaları büyük olasılıkla yalnızca kendi e-posta adresine gider; demo için yeterli

## 5) AI API anahtarı (Faz 4'te lazım)
- [ ] console.anthropic.com'da hesap aç (claude.ai hesabından ayrıdır)
- [ ] Gerekirse birkaç dolar kredi yükle (demo için yeterli)
- [ ] "API Keys" → yeni anahtar oluştur ve kopyala
- [ ] Kullanacağın modelin güncel adını Anthropic dokümanından (docs.claude.com) not et

## 6) `.env.local` dosyası
- [ ] Proje kökündeki `.env.example` dosyasını kopyala, adını `.env.local` yap
- [ ] Değerleri `=` işaretinden hemen sonra, boşluksuz ve tırnaksız yaz (satır sonundaki `# ...` yorumlarını silebilirsin):
  - `NEXT_PUBLIC_SUPABASE_URL` → Project URL
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` → Publishable key
  - `SUPABASE_SERVICE_ROLE_KEY` → Secret key
  - `AI_API_KEY` → AI API anahtarı
  - `AI_MODEL` → model adı
  - `RESEND_API_KEY` → Resend anahtarı
  - `EMAIL_FROM` → boş bırakabilirsin (Faz 5'te ayarlanır)
- [ ] Kaydet (Ctrl+S)

## Hazır mı?
Yukarıdaki kutuların hepsi işaretliyse Faz 1'e geç: yeni agent sohbeti aç ve
`@fazlar/faz-1.md bu fazı uygula` yaz.
Zaman kısıtlıysa Faz 1 için en az 1), 3) ve 7)'deki Supabase satırları yeterli; Resend ve AI anahtarı Faz 4-5'ten önce alınabilir.
