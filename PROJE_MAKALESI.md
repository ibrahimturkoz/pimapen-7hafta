# Ölçüye Göre Üretim Atölyeleri İçin AI Destekli Teklif ve Sipariş Otomasyonu

> Proje makalesi — Bartın MYO, Yapay Zekâ Destekli Yazılım Geliştirme Süreçleri, 2026–2027

## 1. Özet
Pimapen, cam balkon ve mobilya gibi ölçüye göre üretim yapan küçük atölyeler, teklifleri hâlâ telefon, WhatsApp ve elle hesapla hazırlıyor. Bu proje, müşterinin serbest metinle yazdığı talebi yapay zekâ ile anlayan, fiyatı **yapay zekâ yerine kodla** hesaplayan, PDF teklif üreten, onaylanan teklifi siparişe çeviren ve durumu e-postayla bildiren bir web uygulamasıdır.

## 2. Problem Tanımı
- Her müşteri için ölçü, ürün ve seçenekler tek tek sorulup elle fiyat hesaplanıyor; bu zaman alıyor ve hata üretiyor.
- Teklifler yazılı/standart olmadığından müşteri güveni ve takip zayıf kalıyor.
- Sipariş durumunu müşteriler telefonla soruyor; usta işine odaklanamıyor.
- Hazır ERP/teklif yazılımları küçük işletme için pahalı ve karmaşık. *(Bu tespit ön bilgiye dayanır; pazar araştırması yapılmamıştır.)*

## 3. Çözüm ve Mimari
**Akış:** Müşteri yazar → AI ürün tipi, ölçü, adet ve seçenekleri çıkarır (eksikse soru sorar) → `lib/pricing` fiyatı hesaplar → PDF teklif → müşteri onaylar → sipariş → usta durumu günceller → otomatik e-posta → yönetim paneli.

**Temel tasarım kararları**
| Karar | Gerekçe |
|---|---|
| Fiyatı saf kod hesaplar, AI hesaplamaz | Aynı girdi = aynı fiyat; AI hatası/prompt injection fiyatı etkileyemez |
| AI çıktısı zod ile doğrulanır, hata olursa form yedeği | Güvenilirlik |
| Supabase + RLS | Veri erişimi veritabanı düzeyinde korunur |
| Tahmin edilemez takip kodu | Anonim müşteri yalnızca kendi teklifini görür |
| Ürün tipleri veritabanında | Yeni sektör koda dokunmadan eklenir |

**Katmanlar:** Next.js arayüz ve API route'ları · `lib/ai` · `lib/pricing` · `lib/pdf` · `lib/email` · Supabase (DB, Auth, RLS) · Vercel.

## 4. Hedef Kitle
- **Birincil:** 1–10 çalışanlı pimapen, cam balkon ve mobilya atölyeleri (usta/işletme sahibi).
- **İkincil:** Bu atölyelerden ölçüye göre ürün isteyen bireysel müşteriler.

## 5. Kazanımlar
- Teklif süresi dakikalardan saniyelere iner; fiyatlar tutarlı ve kalem kalem şeffaftır.
- Müşteri sipariş durumunu takip koduyla kendisi izler, telefon trafiği azalır.
- Düşük maliyetli (ücretsiz katmanlı) altyapıyla küçük işletmeye uygundur.
- Öğrenci açısından: yapay zekâ destekli, fazlara bölünmüş, güvenlik ve performans odaklı uçtan uca yazılım geliştirme deneyimi.

## 6. Kullanılan Yapay Zekâ Destekli Geliştirme Süreci
Proje 6 faza bölünmüştür (`ROADMAP.md`, `fazlar/faz-0…6.md`). Her faz Cursor'da ayrı sohbette, kural dosyaları (`.cursor/rules`) eşliğinde çalıştırılmış; her fazın sonunda `npm run check` ile doğrulama yapılmıştır.

## 7. Sınırlar
- WhatsApp entegrasyonu sonraki aşamadır.
- İlk sürümde 2–3 ürün tipi ve basit fiyat formülleri vardır.
- Gerçek işletmelerde uzun süreli test yapılmamıştır.
- Pazar araştırması kapsam dışıdır.

## 8. Sonuç
Proje, "AI anlar, kod hesaplar" ilkesiyle küçük atölyeler için güvenli, hızlı ve uygulanabilir bir teklif-sipariş akışı sunar.
