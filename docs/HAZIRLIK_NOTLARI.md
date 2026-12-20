# Faz 0 hazırlık notları

## Ortam
- Node 24.15.0 (LTS), npm 11.12.1, Git 2.56.0
- Depo: https://github.com/ibrahimturkoz/pimapen-7hafta (dal: `main`)

## Ücretsiz plan limitleri (kayıt sırasında panelden doğrula)
- **Supabase Free:** 500 MB veritabanı, 1 GB dosya deposu, 5 GB çıkış trafiği, 50.000 aylık aktif kullanıcı, en fazla 2 aktif proje; 7 gün işlem yoksa proje duraklatılır.
- **Vercel Hobby:** yalnız ticari olmayan kullanım; aylık ~100 GB veri aktarımı ve sınırlı fonksiyon süresi/çağrısı; limit aşılırsa hizmet durur, ücret çıkmaz.
- **Resend Free:** günde 100, ayda 3.000 e-posta; 1 alan adı. Doğrulanmış alan adı olmadan yalnız kendi adresine gönderim.
- **Gemini API (ücretsiz katman):** dakikalık ve günlük istek limitleri var (AI Studio'da modele göre görünür). Ücretsiz katmanda gönderilen içerik Google tarafından ürün geliştirmede kullanılabilir; müşteri kişisel verisini (ad, telefon, adres) AI'a gönderme (KVKK).

## Örnek müşteri mesajları (AI alan çıkarma testleri için)
1. **Pimapen:** "Merhaba, salon için 2 kanatlı pimapen pencere istiyorum. Ölçü 150 cm en, 120 cm boy. Biri açılır olsun, beyaz renk. Fiyat alabilir miyim?"
2. **Cam balkon:** "Balkonuma katlanır cam balkon yaptırmak istiyorum. Ön cephe 3,2 metre, yan taraf 1,1 metre, yükseklik 2 metre civarı. Antrasit profil olabilir mi?"
3. **Mobilya:** "Mutfak için ölçüye özel üst dolap lazım. Genişlik 240 cm, yükseklik 70 cm, derinlik 35 cm. 4 kapaklı, beyaz parlak kapak düşünüyorum."

## Tasarım kararı (öneri)
Renk: lacivert birincil + turuncu vurgu, nötr gri yüzeyler (açık/koyu tema); yazı tipi: Inter (400 ve 600 ağırlık), yedek sistem sans-serif.
