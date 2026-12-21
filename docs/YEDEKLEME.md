# Veritabanı Yedekleme

TeklifUsta'nın verisi (atölyeler, ürünler, fiyat kuralları, teklifler, siparişler, Auth kullanıcıları) tek bir Supabase Postgres veritabanındadır (`eu-central-1`, Free plan). Uygulama Supabase Storage kullanmaz; dosya (PDF) her istekte üretilir. Bu yüzden veritabanı dökümü verinin tamamıdır.

## 1. Supabase'in kendi yedekleri (21.12.2026'da [resmi belgeden](https://supabase.com/docs/guides/platform/backups) bakıldı)

| Özellik                       | Free    | Pro                | Team               | Enterprise         |
| ----------------------------- | ------- | ------------------ | ------------------ | ------------------ |
| Günlük otomatik yedek         | **Yok** | Son 7 gün          | Son 14 gün         | 30 güne kadar      |
| Point-in-Time Recovery (PITR) | **Yok** | Ek ücretli eklenti | Ek ücretli eklenti | Ek ücretli eklenti |

- Supabase Free projeleri yedeklemez. Belge Free plan için açıkça "Supabase CLI `db dump` ile düzenli dışa aktarın ve yedeği proje dışında tutun" der.
- PITR yalnız ücretli planlarda, ek ücretle (7 gün saklama ~100 $/ay) açılır; en kötü durumda 2 dakikalık veri kaybı (RPO) sağlar.
- Proje silinirse Supabase'deki yedekler de kalıcı olarak silinir; proje dışı yedek bu yüzden ücretli planda da yararlıdır.

**Sonuç:** Free planda yerleşik yedek yok; aşağıdaki GitHub Actions yedeği kuruldu. Gerçek işletmeye geçildiğinde Pro plan (günlük yedek) önerilir; bu iş akışı yine de proje dışı ikinci kopya olarak çalışmaya devam edebilir.

## 2. Kurulan sistem

İş akışı: [`.github/workflows/yedekleme.yml`](../.github/workflows/yedekleme.yml)

| Konu              | Karar                                                                                                                                                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sıklık            | Her gün 00:23 UTC (03:23 İstanbul). Ayrıca Actions sekmesinden elle (`workflow_dispatch`) çalıştırılabilir                                                                                                                         |
| Araç              | Supabase CLI 3.6.0 (`TEKNOLOJILER.md` ile aynı sürüm), `supabase db dump`                                                                                                                                                          |
| İçerik            | `roles.sql` (roller), `schema.sql` (şema, RLS, fonksiyonlar, tetikleyiciler), `data.sql` (veri, `COPY` ile), `SHA256SUMS`                                                                                                          |
| Doğrulama         | Her çalıştırmada döküm runner'da geçici bir yerel Supabase veritabanına tek işlemde (`ON_ERROR_STOP`) geri yüklenir; hata olursa iş başarısız olur ve yedek yüklenmez. Tablo sayıları loga yazılır (yalnız sayı, kişisel veri yok) |
| Şifreleme         | `tar.gz` paketi GnuPG ile AES-256 simetrik şifrelenir. Açık metin dosyalar `shred` ile silinir                                                                                                                                     |
| Saklama yeri      | GitHub Actions artifact'ı (`supabase-yedek-<tarih>.tar.gz.gpg`), GitHub'ın kendi depolamasında, Supabase'den ayrı                                                                                                                  |
| Saklama süresi    | 30 gün (KVKK: gereğinden uzun tutulmaz). En fazla 30 günlük geri dönüş                                                                                                                                                             |
| Kayıp riski (RPO) | En fazla ~24 saat                                                                                                                                                                                                                  |

### Neden depoya commit edilmiyor, neden şifreli?

Depo **herkese açık** (public). Supabase'in örnek iş akışı dökümü depoya commit eder; bu, müşteri adlarını, telefonlarını, e-postalarını ve `auth.users` şifre özetlerini herkese açar ve Git geçmişinde kalıcı olur. Public depolarda Actions artifact'larını da giriş yapmış herhangi bir GitHub kullanıcısı indirebilir. Bu yüzden yedek **yüklenmeden önce şifrelenir**; şifre (`YEDEK_SIFRESI`) olmadan dosya işe yaramaz.

Diğer güvenlik önlemleri:

- İş akışı yalnız `schedule` ve `workflow_dispatch` ile çalışır; `pull_request` tetikleyicisi yok, çatal PR'ları sırlara ulaşamaz.
- Token yetkisi `contents: read`; iş akışı depoya yazmaz.
- Bağlantı adresi ve şifre GitHub Secrets'ta durur, loglarda maskelenir. Şifre komut satırına değil, stdin ile gpg'ye verilir.
- Logda yalnız dosya boyutları ve tablo sayıları görünür.

## 3. İlk kurulum (bir kez, depo sahibi yapar)

1. **Bağlantı adresi:** Supabase panelinde projede **Connect** → **Session pooler** adresini kopyalayın (`postgresql://postgres.<ref>:[ŞİFRE]@aws-0-eu-central-1.pooler.supabase.com:5432/postgres`). GitHub runner'ları yalnız IPv4 destekler; `db.<ref>.supabase.co` doğrudan adresi IPv6 olduğu için **kullanılmaz**. Veritabanı şifresini bilmiyorsanız **Database → Settings → Reset database password** (uygulama secret/publishable key kullandığı için etkilenmez).
2. **Şifreleme parolası:** En az 32 karakterlik rastgele bir parola üretin, örneğin PowerShell'de:
   ```powershell
   [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
   ```
   Bu parolayı **GitHub dışında** da saklayın (parola yöneticisi). GitHub Secrets'tan geri okunamaz; parola kaybolursa yedekler açılamaz.
3. **Sırlar:** GitHub'da depo → **Settings → Secrets and variables → Actions → New repository secret**:
   - `SUPABASE_DB_URL` = 1. adımdaki adres (şifre yerine konmuş)
   - `YEDEK_SIFRESI` = 2. adımdaki parola
4. **İlk çalıştırma:** **Actions → Veritabanı yedeği → Run workflow**. Yeşil bittiğinde çalıştırma sayfasının altında **Artifacts** bölümünde `supabase-yedek-…` görünür.

## 4. İzleme

- Zamanlanmış iş başarısız olursa GitHub, cron satırını en son değiştiren kişiye e-posta atar.
- Haftada bir **Actions → Veritabanı yedeği** listesinde son çalıştırmaların yeşil olduğuna bakın.
- **Dikkat:** GitHub, public depolarda 60 gün boyunca hiç commit olmazsa zamanlanmış iş akışlarını kendiliğinden kapatır (e-postayla haber verir). Bu olursa Actions sekmesinden **Enable workflow** ile yeniden açın.
- Ayda bir aşağıdaki geri yükleme adımlarını yeni (boş) bir Supabase projesine deneyin.

## 5. Geri yükleme

Komutlar Git Bash'te (Windows) veya Linux/macOS terminalinde çalışır. Gerekenler: `gpg` (Git for Windows ile gelir), `psql` (PostgreSQL istemcisi) ve bir yedek dosyası.

> Geri yükleme hedef veritabanının üzerine yazar. **Önce yeni, boş bir Supabase projesine** yükleyip veriyi kontrol edin; canlı projeye yalnız emin olduktan sonra yükleyin.

1. **Yedeği indirin:** Actions → Veritabanı yedeği → istenen tarihteki çalıştırma → **Artifacts** → `supabase-yedek-…` (zip içinde `.tar.gz.gpg` gelir). GitHub CLI varsa: `gh run download <run-id> -n supabase-yedek-…`.
2. **Şifreyi çözün ve açın:**
   ```bash
   gpg --decrypt --output yedek.tar.gz supabase-yedek-2026-12-22T0023Z.tar.gz.gpg   # parolayı sorar
   tar -xzf yedek.tar.gz
   sha256sum -c SHA256SUMS   # üç dosya da "OK" olmalı
   ```
3. **Hedef projeyi hazırlayın:** Supabase'de yeni bir proje açın (aynı bölge: `eu-central-1`). Connect → Session pooler adresini alın.
4. **Yükleyin:**
   ```bash
   psql \
     --single-transaction \
     --variable ON_ERROR_STOP=1 \
     --file roles.sql \
     --file schema.sql \
     --command 'SET session_replication_role = replica' \
     --file data.sql \
     --dbname "postgresql://postgres.<YENI_REF>:<SIFRE>@aws-0-eu-central-1.pooler.supabase.com:5432/postgres"
   ```
   `session_replication_role = replica` veri yüklenirken tetikleyicileri ve yabancı anahtar denetimlerini kapatır (ör. gönderilmiş teklif kilidi, sipariş durum geçişi), böylece kayıtlar olduğu gibi geri gelir.
5. **Kontrol edin:** Supabase panelinde tablolardaki kayıt sayılarını iş akışı logundaki sayılarla karşılaştırın; `npx supabase migration list --remote=<YENI_REF>` ile 6 migration'ın uzakta göründüğünü doğrulayın.
6. **Uygulamayı yeni projeye bağlayın:** Vercel'de `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ve `SUPABASE_SECRET_KEY` değerlerini yeni projeninkilerle değiştirip yeniden dağıtın. Auth ayarlarını (açık kayıt kapalı: `enable_signup=false`, site adresi) yeni projede yeniden yapın; bunlar veritabanı dökümünde değildir. GitHub'daki `SUPABASE_DB_URL` sırrını da yeni adresle güncelleyin.
7. **Temizlik:** Açık metin `.sql` dosyalarını ve `yedek.tar.gz`'yi silin (kişisel veri içerir).

### Bilinen sınırlar

- Özel rollerin şifreleri dökümde yoktur; özel rol kullanılırsa yüklemeden sonra şifre yeniden atanmalı (projede özel rol yok).
- Auth yapılandırması (e-posta şablonları, kayıt ayarı, yönlendirme adresleri) ve API anahtarları yedeğe dahil değildir; bunlar `supabase/config.jsonc` ve README'de belgelidir.
- Artifact'lar GitHub hesabına bağlıdır; depo silinirse yedekler de silinir. Daha uzun saklama veya ikinci konum gerekirse şifreli dosya aynı adımla ayrı bir private depolamaya (ör. S3/R2 bucket) da gönderilebilir.
