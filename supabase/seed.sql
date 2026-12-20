-- Örnek veri: 1 atölye, 3 ürün tipi ve temel fiyat kuralları.
-- Tekrar çalıştırılabilir. Tutarlar kuruş, ölçüler mm.

insert into public.atolyeler (id, ad, slug, telefon, eposta)
values (
  '00000000-0000-4000-8000-000000000001',
  'Yıldız PVC ve Cam Balkon',
  'yildiz-pvc',
  '0352 222 41 41',
  'teklif@yildizpvc.com.tr'
)
on conflict (id) do nothing;

insert into public.urun_tipleri
  (id, atolye_id, kod, ad, aciklama, min_genislik_mm, max_genislik_mm, min_yukseklik_mm, max_yukseklik_mm)
values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001',
   'pvc_pencere', 'PVC pencere (pimapen)',
   'Isıcam dahil, 70 mm profil. Kanat sayısı ve açılım seçilebilir.',
   400, 3000, 400, 2400),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001',
   'cam_balkon', 'Katlanır cam balkon',
   '8 mm temperli cam, alüminyum profil. Ölçü cephe başına alınır.',
   600, 12000, 1000, 2800),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000001',
   'mutfak_ust_dolap', 'Mutfak üst dolabı',
   '18 mm suntalam gövde. Fiyat genişliğe göre metre üzerinden hesaplanır.',
   300, 6000, 300, 1200)
on conflict (id) do nothing;

insert into public.fiyat_kurallari
  (atolye_id, urun_tipi_id, kod, ad, hesap_turu, birim_fiyat_kurus, zorunlu)
values
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101',
   'temel', 'Pencere m² fiyatı', 'm2', 520000, true),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101',
   'acilir_kanat', 'Açılır kanat (adet başı)', 'adet', 180000, false),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101',
   'renk_antrasit', 'Antrasit renk farkı (m²)', 'm2', 95000, false),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102',
   'temel', 'Cam balkon m² fiyatı', 'm2', 680000, true),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102',
   'montaj', 'Montaj ve nakliye', 'sabit', 250000, true),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000102',
   'renk_antrasit', 'Antrasit profil farkı (m²)', 'm2', 70000, false),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103',
   'temel', 'Üst dolap metre fiyatı', 'metre', 900000, true),
  ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000103',
   'parlak_kapak', 'Parlak kapak farkı (adet başı)', 'adet', 60000, false)
on conflict (urun_tipi_id, kod) do nothing;
