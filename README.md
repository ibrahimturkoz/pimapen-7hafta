# TeklifUsta

Ölçüye göre üretim yapan atölyeler (PVC pencere, cam balkon, mobilya) için teklif ve sipariş uygulaması. Müşteri ne istediğini kendi cümleleriyle yazar, yapay zekâ ölçüleri ve seçenekleri okur, fiyatı atölyenin kuralları hesaplar. Müşteri teklifi onaylar, usta siparişi panelden izler.

İlke: **AI anlar, kod hesaplar.** AI'a fiyat, yetki ya da veritabanı erişimi verilmez.

- **Canlı:** <https://teklifusta.vercel.app> · örnek atölye: [/yildiz-pvc/teklif](https://teklifusta.vercel.app/yildiz-pvc/teklif)
- **Plan:** [ROADMAP.md](ROADMAP.md) · [Teknolojiler](TEKNOLOJILER.md) · [Test kaydı](docs/TEST_KAYDI.md)

## Ekranlar (360 px)

| Müşteri talebi | Takip ve onay | Usta paneli |
|---|---|---|
| ![AI eksik alanı soruyor](docs/ekranlar/1-teklif-sohbet.png) | ![Onaylanan teklif ve sipariş aşamaları](docs/ekranlar/2-takip-siparis.png) | ![Sipariş listesi](docs/ekranlar/3-panel-siparisler.png) |

## Akış

1. **Talep** (`/[atolye]/teklif`): müşteri mesajı Gemini'ye yalnız veri olarak gider; dönen taslak zod ile süzülür (ürün, ölçü, adet, seçenek). Eksik alan sorulur; AI çalışmazsa elle doldurulan form açılır.
2. **Fiyat:** `lib/pricing` atölyenin fiyat kurallarıyla tutarı kuruş tamsayısı olarak hesaplar. İstemciden gelen fiyat alanları yok sayılır.
3. **Teklif:** kayıt, PDF (`/api/teklif/[kod]/pdf`) ve müşteriye e-posta. Müşteri 128 bitlik gizli takip koduyla `/takip/[kod]` sayfasını açar.
4. **Onay:** tek RPC'de teklif kilitlenir ve sipariş açılır; çift tıklama tek sipariş üretir.
5. **Panel** (`/panel`): usta girişi, teklif/sipariş listeleri, durum geçişi (`alındı → üretimde → hazır → teslim edildi` ya da iptal), ürün ve fiyat yönetimi.

## Mimari

```
src/
  app/            Next.js App Router sayfaları ve API route'ları
  components/     ui (ortak), talep, takip, panel, yonetim
  lib/ai          Gemini ile alan çıkarma (fiyatsız katalog, araç yok)
  lib/pricing     Saf fiyat motoru: para kuruş, ölçü mm, tek yuvarlama noktası
  lib/pdf         @react-pdf ile sunucuda teklif PDF'i (Inter TTF gömülü)
  lib/email       Resend bildirimleri, yanıttan sonra (after) gönderilir
  lib/guvenlik    Güvenlik başlıkları ve nonce'lu CSP
  lib/talep       Herkese açık uçlar: hız sınırı, gövde sınırı, kaynak denetimi
  lib/auth, panel, yonetim   Usta oturumu ve panel sorguları
  proxy.ts        İstek başına CSP nonce'u, panel oturum yenileme
supabase/
  migrations/     Şema, RLS, tetikleyiciler, RPC'ler
  seed.sql        Örnek atölye, 3 ürün, 8 fiyat kuralı
```

- **Veritabanı:** Supabase Postgres. Her tabloda RLS açık; atölye kimliği istemciden değil, oturumdaki üyelikten gelir. Panel sorguları kullanıcı oturumuyla çalışır. Secret key yalnızca herkese açık talep ve takip akışında, dar sorgularla kullanılır.
- **Güvenlik:** tüm dış girdi sunucuda zod ile doğrulanır. Herkese açık uçlarda IP başına hız sınırı (sayaç anahtarı IP'nin HMAC özeti) ve gövde boyutu sınırı vardır. Yanıtlarda HSTS, nonce'lu CSP, `X-Frame-Options: DENY` ve `nosniff` bulunur. Loglara yalnızca hata kodu yazılır, kişisel veri yazılmaz.
- **Yayın:** Vercel (`fra1`) ve Supabase (`eu-central-1`) aynı bölgede, Frankfurt'ta.

## Kurulum

Gerekenler: Node 24, bir Supabase projesi, Google AI Studio (Gemini) anahtarı ve Resend anahtarı.

```bash
npm ci
cp .env.example .env.local   # değerleri doldurun
npx supabase login
npx supabase link --project-ref <proje-ref>
npx supabase db push --include-seed
npm run dev                  # http://localhost:3000/yildiz-pvc/teklif
```

| Değişken | Açıklama |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase proje adresi ve publishable key |
| `SUPABASE_SECRET_KEY` | Yalnızca sunucuda kullanılır; RLS'i atlar |
| `GOOGLE_API_KEY` | Gemini API anahtarı |
| `RESEND_API_KEY`, `EMAIL_FROM` | E-posta gönderimi; gönderen adres doğrulanmış alan adından olmalı |
| `SITE_URL` | E-postadaki bağlantıların kökü (ör. `https://teklifusta.vercel.app`) |

**Usta hesabı:** açık kayıt kapalıdır. Supabase panelinde *Authentication → Users → Add user* ile kullanıcıyı açın, sonra SQL Editor'de atölyeye bağlayın:

```sql
insert into public.uyeler (atolye_id, kullanici_id, rol)
values ('00000000-0000-4000-8000-000000000001', '<kullanici-id>', 'sahip');
```

## Komutlar

| Komut | İş |
|---|---|
| `npm run check` | ESLint, TypeScript ve birim testleri (CI'da da çalışır) |
| `npm run test:db` | Gerçek Supabase'e karşı RLS ve çapraz erişim testleri; geçici kayıtları kendisi siler |
| `npm run build` | Üretim derlemesi |

## Yayın (Vercel)

```bash
npx vercel link --project teklifusta
npx vercel env add <AD> --environment production   # yukarıdaki 7 değişken
npx vercel deploy --prod
```

Her push'ta otomatik dağıtım için Vercel'in GitHub uygulamasını depoya yetkilendirin ve `npx vercel git connect` çalıştırın.

## Bilinen sınırlar

- Vercel Hobby planı ticari olmayan kullanım içindir; gerçek işletmede ücretli plan gerekir.
- Resend'de alan adı doğrulanmadan (`onboarding@resend.dev`) e-posta yalnız hesap sahibinin adresine gider.
- Gemini ücretsiz katmanında dakikalık ve günlük istek sınırı vardır; sınır aşılınca müşteri elle doldurulan forma yönlendirilir.
