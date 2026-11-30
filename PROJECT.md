# PROJECT.md — Ölçüye Göre Üretim Atölyeleri İçin AI Destekli Teklif ve Sipariş Otomasyonu

> Cursor bu dosyayı bağlam olarak kullanır. Kısa tutulur; ayrıntı eklemek gerekirse buraya değil ilgili rule dosyasına yaz.

## Amaç
Pimapen, cam balkon, mobilya gibi ölçüye göre üretim yapan küçük işletmeler için: müşteri serbest yazar → AI ölçü/ürünü çıkarır → kod fiyatı hesaplar → PDF teklif → onayla sipariş → durum takibi + otomatik e-posta → yönetim paneli.

## Roller
- **Müşteri** (anonim): sohbet eder, teklif görür, onaylar, takip koduyla durumu izler.
- **Usta/İşletme sahibi** (giriş yapmış): fiyat tablosunu girer, teklif/sipariş görür, durum günceller.

## Akış
1. Usta ürün tiplerini ve birim fiyatlarını tabloya girer (bir kerelik).
2. Müşteri sohbet ekranına yazar: "Salon için 300x240 katlanır cam balkon, temperli cam".
3. AI ürün tipi, ölçü, adet, seçenekleri çıkarır; eksik varsa soru sorar.
4. `lib/pricing` fiyatı hesaplar (AI hesaplamaz).
5. PDF teklif üretilir; ekranda gösterilir veya e-postayla gider.
6. Müşteri onaylarsa teklif siparişe dönüşür.
7. Usta durumu günceller → müşteriye otomatik e-posta.
8. Yönetim paneli tüm teklif ve siparişleri gösterir.

## Teknoloji
Next.js (App Router, TS) · Tailwind + shadcn/ui · Supabase (DB, Auth, RLS) · Vercel · Resend · @react-pdf/renderer · Claude API · zod · Vitest.

## Klasör yapısı
```
app/
  (musteri)/sohbet, takip/[kod]
  (panel)/panel/{teklifler,siparisler,fiyatlar}
  api/{chat,quote,order,notify}
components/{ui,features}
lib/{pricing,ai,db,pdf,email,security}
supabase/{migrations,seed.sql}
```

## Veri modeli (özet)
urun_tipleri · fiyat_kurallari (ürün tipi, birim m2/adet, birim fiyat kuruş, seçenek farkları) · musteriler · teklifler (müşteri, ürün, ölçü, hesaplanan fiyat, takip_kodu) · siparisler (teklif, durum) · siparis_durum_gecmisi · bildirim_log · atolyeler/atolye_uyeleri · rate_limits.

## Sınırlar (sunumda dürüstçe belirtilecek)
- WhatsApp entegrasyonu sonraki aşama.
- İlk sürümde 2–3 ürün tipi ve basit fiyat formülleri.
- Gerçek işletmelerde uzun süreli test yapılmamıştır.
- Pazar araştırması kapsam dışı; "küçük işletmeler için ucuz çözüm eksik" ön bilgiye dayanır.

## Komutlar
`npm run dev` · `npm run check` (lint + typecheck + test) · `npm run build`
