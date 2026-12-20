-- Faz 3: Veritabanı ve RLS
-- Para: kuruş (bigint). Ölçü: mm (integer).
-- Durum adları src/lib/durumlar.ts ile aynı olmalı (test kontrol eder).

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- Sabit listeler -------------------------------------------------------------

create type public.teklif_durumu as enum (
  'taslak',
  'gonderildi',
  'onaylandi',
  'reddedildi',
  'suresi_doldu'
);

create type public.siparis_durumu as enum (
  'alindi',
  'uretimde',
  'hazir',
  'teslim_edildi',
  'iptal'
);

create type public.uye_rolu as enum ('sahip', 'calisan');

create type public.fiyat_hesap_turu as enum ('m2', 'metre', 'adet', 'sabit');

-- Tablolar ---------------------------------------------------------------------

create table public.atolyeler (
  id uuid primary key default gen_random_uuid(),
  ad text not null check (char_length(ad) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60),
  telefon text check (char_length(telefon) <= 20),
  eposta text check (char_length(eposta) <= 254),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.uyeler (
  atolye_id uuid not null references public.atolyeler (id) on delete cascade,
  kullanici_id uuid not null references auth.users (id) on delete cascade,
  rol public.uye_rolu not null default 'calisan',
  created_at timestamptz not null default now(),
  primary key (atolye_id, kullanici_id)
);
create index uyeler_kullanici_id_idx on public.uyeler (kullanici_id);

create table public.urun_tipleri (
  id uuid primary key default gen_random_uuid(),
  atolye_id uuid not null references public.atolyeler (id) on delete cascade,
  kod text not null check (kod ~ '^[a-z0-9_]{2,40}$'),
  ad text not null check (char_length(ad) between 2 and 80),
  aciklama text check (char_length(aciklama) <= 500),
  min_genislik_mm integer not null check (min_genislik_mm > 0),
  max_genislik_mm integer not null check (max_genislik_mm <= 20000),
  min_yukseklik_mm integer not null check (min_yukseklik_mm > 0),
  max_yukseklik_mm integer not null check (max_yukseklik_mm <= 20000),
  aktif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (atolye_id, kod),
  unique (id, atolye_id),
  check (min_genislik_mm <= max_genislik_mm),
  check (min_yukseklik_mm <= max_yukseklik_mm)
);

create table public.fiyat_kurallari (
  id uuid primary key default gen_random_uuid(),
  atolye_id uuid not null references public.atolyeler (id) on delete cascade,
  urun_tipi_id uuid not null,
  kod text not null check (kod ~ '^[a-z0-9_]{2,40}$'),
  ad text not null check (char_length(ad) between 2 and 80),
  hesap_turu public.fiyat_hesap_turu not null,
  birim_fiyat_kurus bigint not null check (birim_fiyat_kurus between 0 and 100000000000),
  zorunlu boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (urun_tipi_id, kod),
  foreign key (urun_tipi_id, atolye_id) references public.urun_tipleri (id, atolye_id) on delete cascade
);
create index fiyat_kurallari_atolye_id_idx on public.fiyat_kurallari (atolye_id);

create table public.teklifler (
  id uuid primary key default gen_random_uuid(),
  atolye_id uuid not null references public.atolyeler (id) on delete cascade,
  -- 16 bayt (128 bit) rastgele, base64url, 22 karakter
  takip_kodu text not null unique
    default translate(encode(extensions.gen_random_bytes(16), 'base64'), '+/=', '-_')
    check (takip_kodu ~ '^[A-Za-z0-9_-]{22,}$'),
  durum public.teklif_durumu not null default 'taslak',
  musteri_ad text not null check (char_length(musteri_ad) between 2 and 100),
  musteri_telefon text check (char_length(musteri_telefon) <= 20),
  musteri_eposta text check (char_length(musteri_eposta) <= 254),
  talep_metni text check (char_length(talep_metni) <= 2000),
  toplam_kurus bigint not null default 0 check (toplam_kurus between 0 and 100000000000),
  gecerlilik_tarihi date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, atolye_id)
);
create index teklifler_atolye_created_idx on public.teklifler (atolye_id, created_at desc);

create table public.teklif_kalemleri (
  id uuid primary key default gen_random_uuid(),
  atolye_id uuid not null references public.atolyeler (id) on delete cascade,
  teklif_id uuid not null,
  urun_tipi_id uuid not null,
  sira smallint not null default 1 check (sira between 1 and 100),
  genislik_mm integer not null check (genislik_mm between 1 and 20000),
  yukseklik_mm integer not null check (yukseklik_mm between 1 and 20000),
  derinlik_mm integer check (derinlik_mm between 1 and 5000),
  adet integer not null default 1 check (adet between 1 and 1000),
  secenekler jsonb not null default '{}'::jsonb check (jsonb_typeof(secenekler) = 'object'),
  birim_fiyat_kurus bigint not null check (birim_fiyat_kurus between 0 and 100000000000),
  tutar_kurus bigint not null check (tutar_kurus between 0 and 100000000000),
  created_at timestamptz not null default now(),
  foreign key (teklif_id, atolye_id) references public.teklifler (id, atolye_id) on delete cascade,
  foreign key (urun_tipi_id, atolye_id) references public.urun_tipleri (id, atolye_id)
);
create index teklif_kalemleri_teklif_idx on public.teklif_kalemleri (teklif_id, sira);
create index teklif_kalemleri_atolye_id_idx on public.teklif_kalemleri (atolye_id);
create index teklif_kalemleri_urun_tipi_idx on public.teklif_kalemleri (urun_tipi_id);

create table public.siparisler (
  id uuid primary key default gen_random_uuid(),
  atolye_id uuid not null references public.atolyeler (id) on delete cascade,
  teklif_id uuid not null unique,
  durum public.siparis_durumu not null default 'alindi',
  teslim_tarihi date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, atolye_id),
  foreign key (teklif_id, atolye_id) references public.teklifler (id, atolye_id)
);
create index siparisler_atolye_created_idx on public.siparisler (atolye_id, created_at desc);

create table public.durum_gecmisi (
  id bigint generated always as identity primary key,
  atolye_id uuid not null references public.atolyeler (id) on delete cascade,
  teklif_id uuid,
  siparis_id uuid,
  onceki_durum text,
  yeni_durum text not null,
  degistiren_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (num_nonnulls(teklif_id, siparis_id) = 1),
  foreign key (teklif_id, atolye_id) references public.teklifler (id, atolye_id) on delete cascade,
  foreign key (siparis_id, atolye_id) references public.siparisler (id, atolye_id) on delete cascade
);
create index durum_gecmisi_atolye_created_idx on public.durum_gecmisi (atolye_id, created_at desc);
create index durum_gecmisi_teklif_idx on public.durum_gecmisi (teklif_id, created_at) where teklif_id is not null;
create index durum_gecmisi_siparis_idx on public.durum_gecmisi (siparis_id, created_at) where siparis_id is not null;

-- Tetikleyiciler -------------------------------------------------------------

create function private.updated_at_yenile() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger atolyeler_updated_at before update on public.atolyeler
  for each row execute function private.updated_at_yenile();
create trigger urun_tipleri_updated_at before update on public.urun_tipleri
  for each row execute function private.updated_at_yenile();
create trigger fiyat_kurallari_updated_at before update on public.fiyat_kurallari
  for each row execute function private.updated_at_yenile();
create trigger teklifler_updated_at before update on public.teklifler
  for each row execute function private.updated_at_yenile();
create trigger siparisler_updated_at before update on public.siparisler
  for each row execute function private.updated_at_yenile();

-- Durum geçmişi yalnız tetikleyiciyle yazılır; kullanıcı doğrudan ekleyemez.
create function private.durum_gecmisine_yaz() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.durum is not distinct from old.durum then
    return new;
  end if;

  if tg_table_name = 'teklifler' then
    insert into public.durum_gecmisi (atolye_id, teklif_id, onceki_durum, yeni_durum, degistiren_id)
    values (new.atolye_id, new.id,
            case when tg_op = 'UPDATE' then old.durum::text end,
            new.durum::text, auth.uid());
  else
    insert into public.durum_gecmisi (atolye_id, siparis_id, onceki_durum, yeni_durum, degistiren_id)
    values (new.atolye_id, new.id,
            case when tg_op = 'UPDATE' then old.durum::text end,
            new.durum::text, auth.uid());
  end if;
  return new;
end;
$$;

create trigger teklifler_durum_gecmisi after insert or update of durum on public.teklifler
  for each row execute function private.durum_gecmisine_yaz();
create trigger siparisler_durum_gecmisi after insert or update of durum on public.siparisler
  for each row execute function private.durum_gecmisine_yaz();

revoke all on function private.updated_at_yenile() from public, anon, authenticated;
revoke all on function private.durum_gecmisine_yaz() from public, anon, authenticated;

-- Üyelik yardımcıları (RLS özyinelemesini önlemek için security definer) ------

create function private.atolyelerim() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select atolye_id from public.uyeler where kullanici_id = (select auth.uid());
$$;

create function private.sahibi_oldugum_atolyeler() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select atolye_id from public.uyeler
  where kullanici_id = (select auth.uid()) and rol = 'sahip';
$$;

revoke all on function private.atolyelerim() from public, anon;
revoke all on function private.sahibi_oldugum_atolyeler() from public, anon;
grant execute on function private.atolyelerim() to authenticated;
grant execute on function private.sahibi_oldugum_atolyeler() to authenticated;

-- RLS --------------------------------------------------------------------------

alter table public.atolyeler enable row level security;
alter table public.uyeler enable row level security;
alter table public.urun_tipleri enable row level security;
alter table public.fiyat_kurallari enable row level security;
alter table public.teklifler enable row level security;
alter table public.teklif_kalemleri enable row level security;
alter table public.siparisler enable row level security;
alter table public.durum_gecmisi enable row level security;

-- atolyeler: üye okur, sahip günceller. Ekleme/silme yalnız sunucu (secret key).
create policy atolyeler_select on public.atolyeler for select to authenticated
  using (id in (select private.atolyelerim()));
create policy atolyeler_update on public.atolyeler for update to authenticated
  using (id in (select private.sahibi_oldugum_atolyeler()))
  with check (id in (select private.sahibi_oldugum_atolyeler()));

-- uyeler: üye kendi atölyesinin üyelerini görür. Yazma yalnız sunucu.
create policy uyeler_select on public.uyeler for select to authenticated
  using (atolye_id in (select private.atolyelerim()));

-- urun_tipleri ve fiyat_kurallari: üye okur, sahip yazar.
create policy urun_tipleri_select on public.urun_tipleri for select to authenticated
  using (atolye_id in (select private.atolyelerim()));
create policy urun_tipleri_insert on public.urun_tipleri for insert to authenticated
  with check (atolye_id in (select private.sahibi_oldugum_atolyeler()));
create policy urun_tipleri_update on public.urun_tipleri for update to authenticated
  using (atolye_id in (select private.sahibi_oldugum_atolyeler()))
  with check (atolye_id in (select private.sahibi_oldugum_atolyeler()));
create policy urun_tipleri_delete on public.urun_tipleri for delete to authenticated
  using (atolye_id in (select private.sahibi_oldugum_atolyeler()));

create policy fiyat_kurallari_select on public.fiyat_kurallari for select to authenticated
  using (atolye_id in (select private.atolyelerim()));
create policy fiyat_kurallari_insert on public.fiyat_kurallari for insert to authenticated
  with check (atolye_id in (select private.sahibi_oldugum_atolyeler()));
create policy fiyat_kurallari_update on public.fiyat_kurallari for update to authenticated
  using (atolye_id in (select private.sahibi_oldugum_atolyeler()))
  with check (atolye_id in (select private.sahibi_oldugum_atolyeler()));
create policy fiyat_kurallari_delete on public.fiyat_kurallari for delete to authenticated
  using (atolye_id in (select private.sahibi_oldugum_atolyeler()));

-- teklifler, siparisler: üye okur, ekler, günceller. Silme yok.
create policy teklifler_select on public.teklifler for select to authenticated
  using (atolye_id in (select private.atolyelerim()));
create policy teklifler_insert on public.teklifler for insert to authenticated
  with check (atolye_id in (select private.atolyelerim()));
create policy teklifler_update on public.teklifler for update to authenticated
  using (atolye_id in (select private.atolyelerim()))
  with check (atolye_id in (select private.atolyelerim()));

create policy siparisler_select on public.siparisler for select to authenticated
  using (atolye_id in (select private.atolyelerim()));
create policy siparisler_insert on public.siparisler for insert to authenticated
  with check (atolye_id in (select private.atolyelerim()));
create policy siparisler_update on public.siparisler for update to authenticated
  using (atolye_id in (select private.atolyelerim()))
  with check (atolye_id in (select private.atolyelerim()));

-- teklif_kalemleri: üye tam yönetir.
create policy teklif_kalemleri_select on public.teklif_kalemleri for select to authenticated
  using (atolye_id in (select private.atolyelerim()));
create policy teklif_kalemleri_insert on public.teklif_kalemleri for insert to authenticated
  with check (atolye_id in (select private.atolyelerim()));
create policy teklif_kalemleri_update on public.teklif_kalemleri for update to authenticated
  using (atolye_id in (select private.atolyelerim()))
  with check (atolye_id in (select private.atolyelerim()));
create policy teklif_kalemleri_delete on public.teklif_kalemleri for delete to authenticated
  using (atolye_id in (select private.atolyelerim()));

-- durum_gecmisi: yalnız okuma.
create policy durum_gecmisi_select on public.durum_gecmisi for select to authenticated
  using (atolye_id in (select private.atolyelerim()));

-- Yetkiler ---------------------------------------------------------------------
-- Anonim rol hiçbir tabloya erişemez. Herkese açık akış sunucuda secret key ile çalışır.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select on public.atolyeler to authenticated;
grant update (ad, telefon, eposta) on public.atolyeler to authenticated;

grant select on public.uyeler to authenticated;

grant select, delete on public.urun_tipleri to authenticated;
grant insert (atolye_id, kod, ad, aciklama, min_genislik_mm, max_genislik_mm,
              min_yukseklik_mm, max_yukseklik_mm, aktif) on public.urun_tipleri to authenticated;
grant update (kod, ad, aciklama, min_genislik_mm, max_genislik_mm,
              min_yukseklik_mm, max_yukseklik_mm, aktif) on public.urun_tipleri to authenticated;

grant select, delete on public.fiyat_kurallari to authenticated;
grant insert (atolye_id, urun_tipi_id, kod, ad, hesap_turu, birim_fiyat_kurus, zorunlu)
  on public.fiyat_kurallari to authenticated;
grant update (ad, hesap_turu, birim_fiyat_kurus, zorunlu) on public.fiyat_kurallari to authenticated;

-- takip_kodu yalnız veritabanında üretilir; istemci belirleyemez ve değiştiremez.
grant select on public.teklifler to authenticated;
grant insert (atolye_id, durum, musteri_ad, musteri_telefon, musteri_eposta, talep_metni,
              toplam_kurus, gecerlilik_tarihi) on public.teklifler to authenticated;
grant update (durum, musteri_ad, musteri_telefon, musteri_eposta, toplam_kurus, gecerlilik_tarihi)
  on public.teklifler to authenticated;

grant select, delete on public.teklif_kalemleri to authenticated;
grant insert (atolye_id, teklif_id, urun_tipi_id, sira, genislik_mm, yukseklik_mm, derinlik_mm,
              adet, secenekler, birim_fiyat_kurus, tutar_kurus) on public.teklif_kalemleri to authenticated;
grant update (sira, genislik_mm, yukseklik_mm, derinlik_mm, adet, secenekler,
              birim_fiyat_kurus, tutar_kurus) on public.teklif_kalemleri to authenticated;

grant select on public.siparisler to authenticated;
grant insert (atolye_id, teklif_id, durum, teslim_tarihi) on public.siparisler to authenticated;
grant update (durum, teslim_tarihi) on public.siparisler to authenticated;

grant select on public.durum_gecmisi to authenticated;

-- İleride eklenecek tablolar anon'a otomatik açılmasın.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke all on functions from anon;
