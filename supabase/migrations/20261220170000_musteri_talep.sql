-- Faz 6: Müşteri talep ekranı
-- Herkese açık akış sunucuda secret key (service_role) ile çalışır; anon ve authenticated çağıramaz.

-- Hız sınırı -------------------------------------------------------------------
-- Sabit pencereli sayaç. Anahtar, IP'nin kendisi değil sunucuda üretilen HMAC özetidir (KVKK).

create table private.hiz_sayaclari (
  anahtar text not null check (char_length(anahtar) between 1 and 100),
  pencere_baslangic timestamptz not null,
  sayi integer not null default 1 check (sayi >= 1),
  primary key (anahtar, pencere_baslangic)
);
create index hiz_sayaclari_pencere_idx on private.hiz_sayaclari (pencere_baslangic);

alter table private.hiz_sayaclari enable row level security;
revoke all on private.hiz_sayaclari from public, anon, authenticated;
grant select, insert, update, delete on private.hiz_sayaclari to service_role;

-- true: istek sınır içinde. Her çağrı sayacı bir artırır.
create function public.hiz_siniri_tuket(p_anahtar text, p_limit integer, p_pencere_sn integer)
returns boolean
language plpgsql set search_path = '' as $$
declare
  v_pencere timestamptz;
  v_sayi integer;
begin
  if p_anahtar is null or char_length(p_anahtar) not between 1 and 100
     or p_limit not between 1 and 10000 or p_pencere_sn not between 1 and 86400 then
    raise exception 'gecersiz_parametre' using errcode = '22023';
  end if;

  v_pencere := to_timestamp(floor(extract(epoch from now()) / p_pencere_sn) * p_pencere_sn);

  insert into private.hiz_sayaclari as h (anahtar, pencere_baslangic)
  values (p_anahtar, v_pencere)
  on conflict (anahtar, pencere_baslangic) do update set sayi = h.sayi + 1
  returning h.sayi into v_sayi;

  -- Eski pencereleri ara sıra temizle; ayrı bir zamanlanmış iş gerekmez.
  if random() < 0.01 then
    delete from private.hiz_sayaclari where pencere_baslangic < now() - interval '1 day';
  end if;

  return v_sayi <= p_limit;
end;
$$;

revoke all on function public.hiz_siniri_tuket(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hiz_siniri_tuket(text, integer, integer) to service_role;

-- Herkese açık teklif kaydı ----------------------------------------------------
-- Teklif ve kalemi tek işlemde yazılır. Fiyat sunucuda lib/pricing ile hesaplanmış gelir.
-- Ürünün atölyeye ait ve aktif olduğu burada da denetlenir.

create function public.herkese_acik_teklif_olustur(
  p_atolye_id uuid,
  p_urun_tipi_id uuid,
  p_musteri_ad text,
  p_musteri_telefon text,
  p_musteri_eposta text,
  p_talep_metni text,
  p_genislik_mm integer,
  p_yukseklik_mm integer,
  p_adet integer,
  p_secenekler jsonb,
  p_birim_fiyat_kurus bigint,
  p_toplam_kurus bigint
)
returns text
language plpgsql set search_path = '' as $$
declare
  v_teklif_id uuid;
  v_takip_kodu text;
begin
  if not exists (
    select 1 from public.urun_tipleri
    where id = p_urun_tipi_id and atolye_id = p_atolye_id and aktif
  ) then
    raise exception 'urun_bulunamadi' using errcode = 'P0002';
  end if;

  insert into public.teklifler
    (atolye_id, durum, musteri_ad, musteri_telefon, musteri_eposta, talep_metni, toplam_kurus)
  values
    (p_atolye_id, 'gonderildi', p_musteri_ad, p_musteri_telefon, p_musteri_eposta,
     p_talep_metni, p_toplam_kurus)
  returning id, takip_kodu into v_teklif_id, v_takip_kodu;

  insert into public.teklif_kalemleri
    (atolye_id, teklif_id, urun_tipi_id, sira, genislik_mm, yukseklik_mm, adet, secenekler,
     birim_fiyat_kurus, tutar_kurus)
  values
    (p_atolye_id, v_teklif_id, p_urun_tipi_id, 1, p_genislik_mm, p_yukseklik_mm, p_adet,
     coalesce(p_secenekler, '{}'::jsonb), p_birim_fiyat_kurus, p_toplam_kurus);

  return v_takip_kodu;
end;
$$;

revoke all on function public.herkese_acik_teklif_olustur(
  uuid, uuid, text, text, text, text, integer, integer, integer, jsonb, bigint, bigint
) from public, anon, authenticated;
grant execute on function public.herkese_acik_teklif_olustur(
  uuid, uuid, text, text, text, text, integer, integer, integer, jsonb, bigint, bigint
) to service_role;
