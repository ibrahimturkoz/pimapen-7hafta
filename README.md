# Ölçüye Göre Üretim Atölyeleri İçin AI Destekli Teklif ve Sipariş Otomasyonu

> Bu bölüm, Final Proje Dosyası kapak sayfasıyla **birebir** aynıdır.

| Proje Künye Alanı | Proje Bilgileri |
|---|---|
| Projenin Adı | Ölçüye Göre Üretim Atölyeleri İçin AI Destekli Teklif ve Sipariş Otomasyonu |
| Projenin Konusu ve Amacı | Ölçüye göre üretim yapan küçük işletmeler için müşteri talebini AI ile anlayan, fiyatı kodla hesaplayan, PDF teklif, sipariş ve durum takibi sunan sistem |
| Kullanılan Temel Teknolojiler | Next.js, TypeScript, Tailwind, shadcn/ui, Supabase, Vercel, Resend, @react-pdf/renderer, Claude API, zod, Vitest |
| Canlı Sunucu (Demo) URL | https:// |
| GitHub Kaynak Kod Linki | https://github.com/ibrahimturkoz/pimapen-7hafta |
| Öğrencinin Adı Soyadı | İbrahim Türköz |
| Öğrenci Numarası / Program | 25019921056 / Yapay Zekâ Operatörlüğü Programı |
| Dersin Adı ve Kodu | Yapay Zeka ve Bulut Teknolojileri / YZP203 |
| Danışman Öğretim Elemanı | Öğr. Gör. Celal DEMİR |
| Teslim Tarihi | GG.AA.2026 |

## Dokümantasyon
- `PROJE_MAKALESI.md` — problem, çözüm, hedef kitle, kazanımlar
- `ROADMAP.md`, `fazlar/` — faz faz yol haritası
- `TEKNOLOJILER.md` — teknolojiler ve sürümler
- `PROJECT.md`, `PROGRESS.md`, `docs/DEMO.md`, `docs/RAPOR.md`

## Kurulum
```bash
git clone <repo-adresi> && cd pimapen-7hafta
npm install
cp .env.example .env.local   # değerleri doldur (bkz. fazlar/faz-0.md)
npm run dev
```

## Komutlar
`npm run dev` · `npm run check` (lint + typecheck + test) · `npm run build`

## Klasör Yapısı
```
app/        (musteri)/sohbet, takip/[kod] · (panel)/panel/... · api/{chat,quote,order,notify}
components/ {ui,features}
lib/        {pricing,ai,db,pdf,email,security}
supabase/   {migrations,seed.sql}
fazlar/     faz-0.md … faz-6.md
.cursor/rules/
```
