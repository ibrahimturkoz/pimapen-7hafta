# TeklifUsta

Ölçüye göre üretim yapan küçük atölyeler (PVC pencere, cam balkon, mobilya) için yapay zekâ destekli teklif ve sipariş uygulaması. Müşteri talebini kendi cümleleriyle yazar, yapay zekâ ölçüleri ve seçenekleri okur, fiyatı ise atölyenin kurallarıyla **kod hesaplar**; onaylanan teklif siparişe dönüşür.

İlke: **AI anlar, kod hesaplar.** AI'a fiyat, yetki ya da veritabanı erişimi verilmez.

## Canlı demo

- Uygulama: <https://teklifusta.vercel.app>
- Örnek atölyenin teklif sayfası: <https://teklifusta.vercel.app/yildiz-pvc/teklif>

Belgeler: [Proje makalesi](docs/PROJE_MAKALESI.md) · [Yol haritası](ROADMAP.md) · [Teknolojiler](TEKNOLOJILER.md) · [Test kaydı](docs/TEST_KAYDI.md) · [Yedekleme](docs/YEDEKLEME.md)

## Özellikler

- Serbest metinden talep okuma: ürün tipi, ölçü, adet ve seçenekler yapay zekâ ile çıkarılır; eksik alan müşteriye sorulur.
- Yapay zekâ çalışmazsa ya da istek sınırı dolarsa elle doldurulan forma geçiş.
- Deterministik fiyat motoru: para kuruş tamsayısı, ölçü mm tamsayısı, tek yuvarlama noktası; istemciden gelen fiyat alanları yok sayılır.
- Türkçe karakter destekli, sunucuda üretilen PDF teklif.
- Tahmin edilemez takip koduyla müşteriye özel takip sayfası; teklif onayı ve sipariş aşamaları.
- Çift tıklamaya dayanıklı onay: tek veritabanı işleminde teklif kilitlenir ve tek sipariş açılır.
- Teklif, onay ve durum değişikliklerinde otomatik e-posta bildirimi.
- Usta paneli: teklif ve sipariş listeleri, filtre ve sayfalama, sipariş durum geçişleri (`alındı → üretimde → hazır → teslim edildi` ya da iptal).
- Ürün ve fiyat kuralı yönetimi: yeni ürün tipi koda dokunmadan panelden eklenir.
- Çok atölyeli yapı; her tabloda satır düzeyinde güvenlik (RLS).
- Mobil öncelikli arayüz, açık/koyu tema, klavye ve ekran okuyucu desteği.

## Kullanılan teknolojiler

| Alan | Teknoloji | Sürüm |
|---|---|---|
| Çalışma ortamı | Node.js (LTS) | 24.x |
| Çatı | Next.js (App Router) | 16.4.6 |
| Arayüz | React | 19.3.1 |
| Dil | TypeScript | 5.9.3 |
| Stil | Tailwind CSS | 4.3.5 |
| Doğrulama | zod | 4.6.7 |
| Veritabanı ve kimlik doğrulama | Supabase (Postgres, Auth, RLS), `@supabase/ssr` | 2.120.0 / 0.12.7 |
| Yapay zekâ | Google Gemini (`@google/genai`, model `gemini-3.5-flash-lite`) | 3.12.0 |
| PDF | `@react-pdf/renderer` | 4.9.2 |
| E-posta | Resend | 6.44.0 |
| Test | Vitest | 5.1.2 |
| Lint ve biçim | ESLint / Prettier | 9.39.5 / 3.10.3 |
| Yayın | Vercel | — |

Sürüm seçimlerinin gerekçeleri [TEKNOLOJILER.md](TEKNOLOJILER.md) dosyasındadır.

## Nasıl çalışır

```
Müşteri yazar → AI anlar → kod hesaplar → PDF teklif → müşteri onaylar → sipariş → usta durumu günceller
```

1. **Talep** (`/[atolye]/teklif`): müşteri mesajı Gemini'ye yalnız veri olarak gider; dönen taslak zod ile süzülür (ürün, ölçü, adet, seçenek). Eksik alan sorulur; AI çalışmazsa elle doldurulan form açılır.
2. **Fiyat:** `lib/pricing` atölyenin fiyat kurallarıyla tutarı kuruş tamsayısı olarak hesaplar. İstemciden gelen fiyat alanları yok sayılır.
3. **Teklif:** kayıt, PDF (`/api/teklif/[kod]/pdf`) ve müşteriye e-posta. Müşteri 128 bitlik gizli takip koduyla `/takip/[kod]` sayfasını açar.
4. **Onay:** tek RPC'de teklif kilitlenir ve sipariş açılır; çift tıklama tek sipariş üretir.
5. **Panel** (`/panel`): usta girişi, teklif ve sipariş listeleri, durum geçişi, ürün ve fiyat yönetimi. Her durum değişikliğinde müşteriye e-posta gider.

### Mimari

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

## Ekran görüntüleri

Canlı uygulamadan, 360 px telefon genişliğinde alınmıştır.

| Müşteri talebi | Takip ve onay | Usta paneli |
|---|---|---|
| ![AI eksik alanı soruyor](docs/ekranlar/1-teklif-sohbet.png) | ![Onaylanan teklif ve sipariş aşamaları](docs/ekranlar/2-takip-siparis.png) | ![Sipariş listesi](docs/ekranlar/3-panel-siparisler.png) |

## Kurulum

Gerekenler: Node 24, bir Supabase projesi, Google AI Studio (Gemini) anahtarı ve Resend anahtarı.

```bash
git clone https://github.com/ibrahimturkoz/pimapen-7hafta.git
cd pimapen-7hafta
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm install
npx supabase login
npx supabase link --project-ref <proje-ref>
npx supabase db push --include-seed
npm run dev                  # http://localhost:3000/yildiz-pvc/teklif
```

`.env.local` içinde doldurulacak değişkenler:

| Değişken | Açıklama |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase proje adresi ve publishable key |
| `SUPABASE_SECRET_KEY` | Yalnızca sunucuda kullanılır; RLS'i atlar |
| `GOOGLE_API_KEY` | Gemini API anahtarı |
| `RESEND_API_KEY`, `EMAIL_FROM` | E-posta gönderimi; gönderen adres doğrulanmış alan adından olmalı |
| `SITE_URL` | E-postadaki bağlantıların kökü (ör. `https://teklifusta.vercel.app`) |

### Usta hesabı

Açık kayıt kapalıdır. Supabase panelinde *Authentication → Users → Add user* ile kullanıcıyı açın, sonra SQL Editor'de atölyeye bağlayın:

```sql
insert into public.uyeler (atolye_id, kullanici_id, rol)
values ('00000000-0000-4000-8000-000000000001', '<kullanici-id>', 'sahip');
```

Ardından `/giris` sayfasından bu hesapla panele girilir.

### Yayın (Vercel)

```bash
npx vercel link --project teklifusta
npx vercel env add <AD> --environment production   # yukarıdaki 7 değişken
npx vercel deploy --prod
```

Her push'ta otomatik dağıtım için Vercel'in GitHub uygulamasını depoya yetkilendirin ve `npx vercel git connect` çalıştırın.

## Test ve kalite kontrol

| Komut | İş |
|---|---|
| `npm run check` | ESLint, TypeScript tip kontrolü ve birim testleri (CI'da da çalışır) |
| `npm run test:db` | Gerçek Supabase'e karşı RLS ve çapraz erişim testleri; geçici kayıtları kendisi siler |
| `npm run build` | Üretim derlemesi |

- **Birim testleri:** 20 test dosyası, 363 test. Fiyat motoru, AI çıktısının süzülmesi ve prompt injection, PDF üretimi, takip ve onay, panel, e-posta şablonları ve güvenlik başlıklarını kapsar.
- **Veritabanı testleri:** 4 dosya, 65 test. İki atölye arasında çapraz erişim, durum geçiş kuralları, eşzamanlı onayda tek sipariş ve gönderilmiş teklifin kilitlenmesi denenir.
- **Lighthouse (mobil):** ana sayfa 95, teklif 92, takip 93, giriş 97; erişilebilirlik dört sayfada 100.
- `npm audit`: 0 açık.

Her fazın komutları, senaryoları ve sonuçları [docs/TEST_KAYDI.md](docs/TEST_KAYDI.md) dosyasındadır.

## Proje durumu ve sınırlar

Sürüm 1.0.0 canlıdadır. Bilinen sınırlar:

- İlk sürümde 3 ürün tipi ve basit fiyat formülleri vardır; WhatsApp entegrasyonu sonraki aşamadır.
- Geliştirme sınırlı sürede yapılmış, kapsam buna göre daraltılmıştır. Gerçek işletmelerde uzun süreli test yapılmamıştır; pazar araştırması kapsam dışıdır.
- Vercel Hobby planı ticari olmayan kullanım içindir; gerçek işletmede ücretli plan gerekir.
- Resend'de alan adı doğrulanmadan (`onboarding@resend.dev`) e-posta yalnız hesap sahibinin adresine gider.
- Gemini ücretsiz katmanında dakikalık ve günlük istek sınırı vardır; sınır aşılınca müşteri elle doldurulan forma yönlendirilir.

## Lisans ve proje bilgisi

Bu depo bir ders projesidir; ayrı bir lisans dosyası bulunmadığından tüm hakları saklıdır.

- **Kurum:** Bartın MYO, Yapay Zeka Operatörlüğü
- **Ders:** Yapay Zeka ve Bulut Teknolojileri, 2026–2027
- **Öğrenci:** İbrahim Türköz
- **Danışman:** Öğr. Gör. Celal DEMİR
- Bu proje Bartın MYO final projesi kapsamında geliştirilmiştir. © 2026 İbrahim Türköz
