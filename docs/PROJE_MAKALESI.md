# TeklifUsta — Ölçüye Göre Üretim Atölyeleri İçin AI Destekli Teklif ve Sipariş Otomasyonu

> Proje makalesi — Bartın MYO, Elektronik ve Otomasyon Bölümü, Yapay Zekâ Destekli Yazılım Geliştirme Süreçleri, 2026–2027
> Öğrenci: İbrahim Türköz · Danışman: Öğr. Gör. Celal DEMİR

## 1. Özet
Pimapen, cam balkon ve mobilya gibi ölçüye göre üretim yapan küçük atölyeler teklifleri hâlâ telefon, WhatsApp ve elle hesapla hazırlıyor. Bu proje, müşterinin serbest metinle yazdığı talebi yapay zekâ ile anlayan, fiyatı **yapay zekâ yerine kodla** hesaplayan, PDF teklif üreten, onaylanan teklifi siparişe çeviren ve durumu e-postayla bildiren bir web uygulamasıdır. Aynı zamanda proje, yapay zekâ destekli yazılım geliştirmenin disiplinli bir örneğidir: faz faz plan, kural dosyaları, test ve güvenlik önceliği.

## 2. Problem Tanımı
- Her müşteri için ölçü, ürün ve seçenekler tek tek sorulup elle fiyat hesaplanıyor; bu zaman alıyor ve hata üretiyor.
- Teklifler yazılı ve standart olmadığından müşteri güveni ve takip zayıf kalıyor.
- Sipariş durumunu müşteriler telefonla soruyor; usta üretime odaklanamıyor.
- Hazır teklif/ERP yazılımları küçük işletme için pahalı ve karmaşık görünüyor. *(Bu tespit ön bilgiye dayanır; pazar araştırması yapılmamıştır.)*

## 3. Çözüm ve Mimari
**Akış:** Müşteri yazar → AI ürün tipi, ölçü, adet ve seçenekleri çıkarır (eksikse soru sorar) → `lib/pricing` fiyatı hesaplar → PDF teklif → müşteri onaylar → sipariş → usta durumu günceller → otomatik e-posta → yönetim paneli.

**Temel tasarım kararları**
| Karar | Gerekçe |
|---|---|
| Fiyatı saf kod hesaplar, AI hesaplamaz | Aynı girdi = aynı fiyat; AI hatası veya prompt injection fiyatı etkileyemez |
| AI çıktısı zod ile doğrulanır, hata olursa form yedeği | Güvenilirlik ve kesintisiz hizmet |
| Supabase + RLS, her tabloda `atolye_id` | Veri erişimi veritabanı düzeyinde korunur, çok atölyeli yapı |
| Tahmin edilemez takip kodu | Anonim müşteri yalnızca kendi teklifini görür |
| Ürün tipleri ve fiyat kuralları veritabanında | Yeni sektör koda dokunmadan eklenir |
| Para kuruş tamsayısı | Yuvarlama hatası olmaz |

**Katmanlar:** Next.js arayüz ve API route'ları · `lib/ai` (alan çıkarma) · `lib/pricing` (fiyat) · `lib/pdf` · `lib/email` · Supabase (DB, Auth, RLS) · Vercel (yayın, SSL).

## 4. Hedef Kitle
- **Birincil:** 1–10 çalışanlı pimapen, cam balkon ve mobilya atölyeleri (usta/işletme sahibi).
- **İkincil:** Bu atölyelerden ölçüye göre ürün isteyen bireysel müşteriler.

## 5. Dört Temel İlke
1. **Güvenlik:** RLS, zod doğrulama, hız sınırı, sunucu tarafı sırlar, AI girdisine güvensizlik, güvenlik başlıkları, `npm audit`.
2. **Performans ve hız:** Lighthouse mobil ≥ 90, sayfalama, önbellekleme, streaming, bloklamayan e-posta/PDF.
3. **Kullanıcı deneyimi:** Mobil öncelikli, her ekranda yükleniyor/boş/hata durumu, sade Türkçe, erişilebilirlik.
4. **Front-end tasarım kalitesi:** Token'lı açık/koyu tema, kontrast, tipografi hiyerarşisi, tutarlı bileşenler.

Bu ilkeler `.cursor/rules/` altında ayrı kural dosyalarına yazılmış ve her faz dosyasında ilgili kurallar okutulmuştur.

## 6. Geliştirme Yöntemi
Proje, toplam 4 saatlik Cursor Pro geliştirme süresine göre planlanmış, her biri tek sohbette tamamlanan 14 faza (Faz 0 hazırlık + 14 geliştirme fazı, her fazın süresi `ROADMAP.md`'de) bölünmüştür (`fazlar/faz-0…14.md`); her faz ayrı bir yapay zekâ sohbetinde (Cursor) çalıştırılır, böylece bağlam küçük kalır (token dostu). Her fazın sonunda `npm run check` (lint + tip kontrolü + test) çalıştırılır, sonuçlar `docs/TEST_KAYDI.md`'ye yazılır ve çalışma GitHub'a commit edilir. Teknolojiler ve sürümleri `TEKNOLOJILER.md`'dedir.

## 7. Kazanımlar
- Teklif süresi dakikalardan saniyelere iner; fiyatlar tutarlı ve kalem kalem şeffaftır.
- Müşteri sipariş durumunu takip koduyla kendisi izler, telefon trafiği azalır.
- Düşük maliyetli (ücretsiz katmanlı) altyapıyla küçük işletmeye uygundur.
- Öğrenci açısından: AI destekli, fazlara bölünmüş, güvenlik ve performans odaklı uçtan uca yazılım geliştirme deneyimi.

## 8. Sınırlar
- WhatsApp entegrasyonu sonraki aşamadır.
- İlk sürümde 3 ürün tipi ve basit fiyat formülleri vardır.
- Geliştirme 4 saatlik sınırlı sürede yapılmıştır; kapsam bu süreye göre daraltılmıştır.
- Gerçek işletmelerde uzun süreli test yapılmamıştır.
- Pazar araştırması kapsam dışıdır.

## 9. Sonuç
Proje, "AI anlar, kod hesaplar" ilkesiyle küçük atölyeler için güvenli, hızlı ve uygulanabilir bir teklif-sipariş akışı sunar ve yapay zekâ destekli yazılım geliştirme sürecinin planlı, test edilebilir ve izlenebilir yürütülebileceğini gösterir.
