# Güvenlik taraması ve sertleştirme

Tarih: 21.12.2026. Kapsam: bağımlılıklar, API route'ları, sunucu eylemleri, ortam değişkenleri,
RLS politikaları ve veritabanı yetkileri, girdi doğrulama, hız sınırları, CI/yedekleme iş akışları,
Supabase Auth ayarı.

## Sonuç

- `npm audit`: taramadan önce de sonra da **0 açık**.
- Kod tabanında **8 bulgu**: 0 kritik, 1 yüksek, 5 orta, 2 düşük. Sekizi de düzeltildi.
- `npm run check`: 20 test dosyası, 376 test geçti (363 → 376); eslint ve `tsc --noEmit` temiz.

| #   | Ciddiyet | Alan                 | Bulgu                                                                                                    | Durum                                 |
| --- | -------- | -------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 1   | Yüksek   | Veritabanı yetkileri | Teklif durumunda geçiş kuralı yok: fiyat kilidi aşılabiliyor, üye sahte onay ve sipariş açabiliyor       | Düzeltildi                            |
| 2   | Orta     | Herkese açık teklif  | Müşteri adı serbest metin olarak e-postaya giriyor (spam/oltalama rölesi)                                | Düzeltildi                            |
| 3   | Orta     | Hız sınırı           | IPv6'da sınır tam adres başına; tek /64 bloğuyla tüm sınırlar aşılıyor                                   | Düzeltildi                            |
| 4   | Orta     | AI maliyeti          | AI ucu için IP'den bağımsız toplam tavan yok                                                             | Düzeltildi                            |
| 5   | Orta     | CI ve yedekleme      | GitHub Actions eylemleri taşınabilir etikete bağlı; yedekleme işi DB adresini üçüncü taraf eyleme açıyor | Düzeltildi                            |
| 6   | Orta     | Giriş                | Parola politikası zayıf (6 karakter, kural yok); parola değişiminde yeniden doğrulama yok                | Düzeltildi (canlı ayar elle, aşağıda) |
| 7   | Düşük    | Giriş                | Giriş sınırı yalnız IP başına; tek hesaba dağıtık deneme                                                 | Düzeltildi                            |
| 8   | Düşük    | Veritabanı           | Yeni fonksiyonlar varsayılan olarak `PUBLIC`'e çalıştırılabilir açılıyor                                 | Düzeltildi                            |

## 1. `npm audit`

```
found 0 vulnerabilities
```

Bağımlılıklar sabit sürümlü (`package.json`'da `^`/`~` yok), `package-lock.json` izleniyor. Yeni
paket eklenmedi.

## 2. Düzeltmeler (ciddiyete göre)

### Bulgu 1 · Yüksek · Teklif durumu, gönderilmiş teklif ve sipariş yetkileri

**Sorun.** RLS atölyeler arası erişimi doğru engelliyordu, ama atölye _içinde_ her üye (çalışan
dahil) `teklifler.durum`'u serbestçe değiştirebiliyordu. Fiyat kilidi (`teklif_tutari_kilidi`)
yalnız `durum <> 'taslak'` iken çalıştığı için şu zincir mümkündü:

1. Müşterinin gördüğü / onayladığı teklif `gonderildi` → `taslak` yapılır.
2. Kalem ve toplam değiştirilir (taslakta kilit yok).
3. Teklif yeniden `gonderildi` yapılır: müşteri bağlantısı aynı, fiyat farklı.

Ayrıca üye teklifi müşteri onaylamadan `onaylandi` yapabiliyor, gönderilmiş teklife yeni kalem
ekleyebiliyor ve `siparisler`'e istediği durumla (ör. `teslim_edildi`, geçiş kuralını atlayarak)
doğrudan kayıt açabiliyordu. Uygulama bu yazma yetkilerinin hiçbirini kullanmıyor: sipariş yalnız
`public.teklif_onayla` (service_role) ile açılıyor.

**Önce** (`20261220123500_veritabani_ve_rls.sql`):

```sql
create policy teklifler_update on public.teklifler for update to authenticated
  using (atolye_id in (select private.atolyelerim()))
  with check (atolye_id in (select private.atolyelerim()));
grant update (durum, ...) on public.teklifler to authenticated;

create policy siparisler_insert on public.siparisler for insert to authenticated
  with check (atolye_id in (select private.atolyelerim()));
grant insert (atolye_id, teklif_id, durum, teslim_tarihi) on public.siparisler to authenticated;
-- teklif durumu için geçiş tetikleyicisi yok; kalem eklemede kilit yok
```

**Sonra** (`20261221120000_guvenlik_sertlestirme.sql`):

```sql
-- Durum yalnız ileri: taslak → gonderildi → onaylandi | reddedildi | suresi_doldu (secret key dahil)
-- "onaylandi" oturumlu kullanıcıdan gelemez (42501); oturumla yeni teklif yalnız taslak.
create trigger teklifler_durum_denetimi before insert or update of durum on public.teklifler
  for each row execute function private.teklif_durumunu_denetle();

-- Oturumlu kullanıcı gönderilmiş teklife kalem ekleyemez (23514).
create trigger teklif_kalemleri_ekleme_kilidi before insert on public.teklif_kalemleri
  for each row execute function private.teklif_kalemi_ekleme_kilidi();

-- Sipariş yalnız müşteri onayıyla (teklif_onayla) açılır.
drop policy siparisler_insert on public.siparisler;
revoke insert on public.siparisler from authenticated;
```

Herkese açık kayıt (`herkese_acik_teklif_olustur`) ve onay (`teklif_onayla`) service_role ile
çalıştığı için etkilenmez: teklifi `gonderildi` açıp kalemini ekleyebilir, `gonderildi →
onaylandi | suresi_doldu` izinli geçiştir.

**Doğrulama.** `src/db/urun-yonetimi.db.test.ts`'e 3 DB testi eklendi: gönderilmiş teklif sahip,
çalışan ve secret key için taslağa dönemez (23514); üye onaylayamaz ve sipariş açamaz (42501);
üye gönderilmiş teklife kalem ekleyemez (23514) ve `onaylandi` teklif ekleyemez (42501). Mevcut
çapraz erişim testleri yeni kurallarla uyumlu (`taslak → gonderildi`, `gonderildi → reddedildi`
izinli kaldı).

### Bulgu 2 · Orta · Müşteri adı e-posta içeriğine serbest metin olarak giriyordu

**Sorun.** Herkese açık `/api/teklif` uçundaki müşteri adı, müşteri e-postasına "Merhaba {ad}"
olarak yazılıyor. Alıcı adresi doğrulanmadığı için biri, başkasının adresine atölye adıyla ve
gerçek alan adından "Kazandınız https://kotu.example" gibi bir metin gönderebiliyordu. HTML
kaçışı vardı (XSS yok); sorun metnin kendisi.

**Önce** (`src/lib/talep/sema.ts`):

```ts
ad: z.string().trim().min(2).max(100),
```

**Sonra:**

```ts
// Ad, atölye adına giden e-postaya yazılır: bağlantı, adres ya da rakam taşıyamaz.
ad: z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^\p{L}(?:[\p{L}\p{M} '’-]|\.(?=\s|$))*$/u),
```

Harfle başlar; harf, boşluk, kesme ve tire; nokta yalnız kısaltma sonunda (`Dr. Ece`). Aynı şema
istemcideki iletişim formunda da kullanılıyor; hata mesajı çözümü söyler: "Adınızı yalnız
harflerle yazın (en az 2 harf; rakam ve bağlantı olmadan)."

**Doğrulama.** `talep.test.ts`: Türkçe adlar (`Gülşen İğdeli`, `Mehmet-Ali Öz`, `Ali O'Brien`,
`Dr. Ece Su`) geçer; URL, çıplak alan adı, e-posta, telefon, HTML ve tireyle başlayan ad reddedilir.

### Bulgu 3 · Orta · IPv6 hız sınırı adres başına sayılıyordu

**Sorun.** Hız sayacı anahtarı tam IP'den üretiliyordu. IPv6'da bir kullanıcı genelde bütün bir
/64 bloğuna (2⁶⁴ adres) sahiptir; her istekte farklı adres kullanarak AI, teklif (e-posta),
onay, PDF ve giriş sınırlarının hepsini aşabilirdi.

**Önce** (`src/lib/talep/istek.ts`):

```ts
p_anahtar: hizAnahtari(tur, istemciIpsi(istek), env().SUPABASE_SECRET_KEY),
```

**Sonra:**

```ts
export function hizOnegi(ip: string): string {
  /* IPv6 → "2001:db8:abcd:12::/64", ::ffff:a.b.c.d → a.b.c.d */
}

export async function hizSiniriniTuket(istek, tur) {
  return sayaciTuket(tur, hizOnegi(istemciIpsi(istek)));
}
```

**Doğrulama.** `talep.test.ts`: aynı /64'teki kısaltılmış, tam yazılmış ve büyük harfli adresler
aynı anahtara; komşu /64 farklı anahtara düşer; IPv4 ve IPv4'e eşlenmiş adres değişmez.

### Bulgu 4 · Orta · AI ucu için toplam maliyet tavanı yoktu

**Sorun.** `/api/teklif/oku` her çağrıda ücretli Gemini isteği yapar. Sınır yalnız IP başınaydı
(10 / 10 dk); çok sayıda adresten gelen bir saldırı faturayı sınırsız büyütebilirdi.

**Önce** (`src/app/api/teklif/oku/route.ts`):

```ts
return jsonYanit(await alanlariCikar(girdi.data.metin, katalog.aiKatalogu, geminiIstemcisi));
```

**Sonra:**

```ts
// Toplam tavan dolduysa AI çağrılmaz; müşteri formu elle doldurur.
if (!(await kimlikSiniriniTuket("okuGenel", "genel"))) {
  return jsonYanit({ durum: "manuel", neden: "ai_hatasi" });
}
return jsonYanit(await alanlariCikar(...));
```

`HIZ_SINIRLARI.okuGenel = { limit: 300, pencereSn: 600 }`. Sayaç yalnız IP sınırını geçen,
gövdesi geçerli ve atölyesi bulunan isteklerde artar. Tavan dolunca müşteri engellenmez: arayüz
mevcut "manuel" yoluyla formu açar, yazdığı metin korunur.

### Bulgu 5 · Orta · GitHub Actions eylemleri taşınabilir etikete bağlıydı

**Sorun.** Etiketler (`@v1`, `@v4`) yayıncı ya da ele geçirilmiş hesap tarafından başka koda
taşınabilir. Yedekleme işi `SUPABASE_DB_URL` (veritabanı şifresi dahil) sırrını ortam
değişkeni olarak taşıyor ve üçüncü taraf `supabase/setup-cli` eylemini çalıştırıyor; etiket
taşınırsa sır sızar.

**Önce:**

```yaml
- uses: actions/checkout@v4
- uses: actions/setup-node@v4
- uses: supabase/setup-cli@v1
  uses: actions/upload-artifact@v4
```

**Sonra:**

```yaml
- uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
  with:
    persist-credentials: false
- uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
- uses: supabase/setup-cli@1dedf2c611547ede7232d26866dd3c56ab903bbb # v1.7.3
  uses: actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02 # v4.6.2
```

SHA'lar `git ls-remote --tags` ile ilgili sürüm etiketinden alındı. CI'da `persist-credentials:
false`: depo jetonu checkout sonrası diskte kalmaz (CI push yapmıyor).

### Bulgu 6 · Orta · Zayıf parola politikası

**Sorun.** Usta hesapları müşteri kişisel verisine (ad, telefon, e-posta) erişiyor; 6 karakterlik,
kuralsız parola kabul ediliyordu. Parola değişiminde yeniden doğrulama istenmiyordu: açık kalan
bir oturum parolayı değiştirip hesabı ele geçirebilirdi.

**Önce** (`supabase/config.jsonc`):

```jsonc
"minimum_password_length": 6,
"password_requirements": "",
"secure_password_change": false,
```

**Sonra:**

```jsonc
"minimum_password_length": 10,
"password_requirements": "lower_upper_letters_digits",
"secure_password_change": true,
```

DB testlerinin rastgele parolaları yeni kuralı her zaman karşılasın diye sonlarına `Aa1` eklendi
(önceden yaklaşık %2 olasılıkla rakamsız parola üretilebiliyordu).

**Elle yapılacak:** `config.jsonc` yalnız yerel Supabase'i ayarlar. Canlı projede Supabase
Dashboard → Authentication altındaki e-posta/parola ayarlarında aynı üç değer (en az 10 karakter,
küçük + büyük harf + rakam, güvenli parola değişimi) girilmeli.

### Bulgu 7 · Düşük · Giriş sınırı yalnız IP başınaydı

**Sorun.** Tek bir usta hesabına farklı adreslerden (botnet) parola denenebiliyordu; her adres
kendi 10 / 10 dk hakkını kullanıyordu.

**Önce** (`src/lib/auth/eylemler.ts`):

```ts
if (!(await hizSiniriniTuket(await headers(), "giris"))) { ... }
const girdi = girisSemasi.safeParse(...);
const { error } = await db.auth.signInWithPassword(...);
```

**Sonra:**

```ts
if (!(await hizSiniriniTuket(await headers(), "giris"))) { ... }
const girdi = girisSemasi.safeParse(...);
if (!(await kimlikSiniriniTuket("girisHesap", girdi.data.eposta))) {
  return { eposta, hata: "Bu hesap için çok fazla giriş denemesi yapıldı. 10 dakika bekleyip tekrar deneyin." };
}
const { error } = await db.auth.signInWithPassword(...);
```

`girisHesap = { limit: 10, pencereSn: 600 }`. E-posta saklanmaz; anahtar, IP'de olduğu gibi
sunucu sırrıyla HMAC özetidir. Bilinçli denge: saldırgan bir hesabı en fazla 10 dakikalık
pencerelerle geçici olarak kilitleyebilir; parola denemesi ise hesap başına 10 / 10 dk'ya iner.

### Bulgu 8 · Düşük · Yeni fonksiyonların varsayılan çalıştırma yetkisi

**Sorun.** İlk migration varsayılan yetkileri yalnız `anon` için geri alıyordu. PostgreSQL yeni
fonksiyonlara varsayılan olarak `PUBLIC`'e `EXECUTE` verir (anon da `PUBLIC`'in üyesi). İleride
`revoke` satırı unutulmuş bir `security definer` fonksiyon herkese açık API'den çağrılabilirdi.

**Önce:**

```sql
alter default privileges in schema public revoke all on functions from anon;
```

**Sonra** (`20261221120000_guvenlik_sertlestirme.sql`):

```sql
alter default privileges in schema public revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from authenticated;
```

Mevcut fonksiyonların hepsi zaten açıkça `revoke` + `grant` ediliyordu; davranış değişmez. Yeni
fonksiyon, gereken rol için ayrıca `grant execute` yazılmadan çağrılamaz.

## 3. Sağlam bulunan alanlar

- Sırlar: `.env.local` izlenmiyor (`.gitignore`), sır okuyan modüller `server-only`,
  `NEXT_PUBLIC_` yalnız Supabase URL ve publishable key. Loglar yalnız hata kodu yazar.
- RLS: 9 tablonun 9'unda açık; atölye kimliği oturumdaki üyelikten, bileşik yabancı anahtarlar
  başka atölyenin satırına bağlanmayı engelliyor; anon hiçbir tabloya erişemiyor.
- Secret key yalnız takip kodu / herkese açık akışta, dar sütun seçimiyle kullanılıyor.
- Takip kodu 128 bit rastgele, istemci belirleyemiyor; geçersiz ve olmayan kod aynı 404'ü alıyor.
- API: Origin denetimi, hız sınırı gövde okunmadan önce, akışta kesilen gövde sınırı, zod.
  Sunucu eylemleri 64 KB gövde sınırı, oturum + rol + RLS.
- Başlıklar: istek başına nonce'lu CSP, HSTS, `X-Frame-Options`, `nosniff`, COOP,
  `Permissions-Policy`; takip ve panel `noindex`.
- AI fiyat hesaplamıyor; çıktısı zod ile doğrulanıyor, fiyat yalnız `lib/pricing`'te.
- Açık kayıt kapalı; girişten sonra yalnız `/panel` içine dönülüyor (açık yönlendirme yok).
- Yedekleme: artifact AES-256 ile şifreli, iş akışı yalnız zamanlanmış/elle tetiklenir.

## 4. Canlıya alma adımları

1. Migration'ı uygula: `npx supabase db push` (önce `--dry-run`).
2. DB testlerini çalıştır: `npm run test:db` (yeni 3 test dahil).
3. Supabase Dashboard'da parola ayarlarını Bulgu 6'daki değerlere getir.
4. Vercel'e yeniden dağıt (Bulgu 2, 3, 4, 7 uygulama kodunda).
