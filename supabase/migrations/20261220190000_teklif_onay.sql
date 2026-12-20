-- Faz 8: Onay ve sipariş
-- Müşteri teklifi takip koduyla onaylar; teklif durumu ve sipariş tek işlemde yazılır.
-- Herkese açık akış sunucuda secret key (service_role) ile çalışır; anon ve authenticated çağıramaz.

-- Sonuç kodları src/lib/talep/takip.ts içindeki ONAY_SONUCLARI ile aynı olmalı:
--   onaylandi     : bu çağrı onayladı ve siparişi açtı
--   zaten_onayli  : daha önce onaylanmıştı; yeni sipariş açılmadı (çift tıklama, tekrar istek)
--   suresi_doldu  : geçerlilik tarihi geçmiş; teklif "suresi_doldu" durumuna alınır
--   onaylanamaz   : reddedilmiş ya da süresi dolmuş olarak işaretli
--   yok           : kod yok ya da teklif taslak
create function public.teklif_onayla(p_takip_kodu text)
returns text
language plpgsql set search_path = '' as $$
declare
  v_teklif public.teklifler%rowtype;
  v_bugun date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if p_takip_kodu is null or p_takip_kodu !~ '^[A-Za-z0-9_-]{22,64}$' then
    return 'yok';
  end if;

  -- Satır kilidi aynı teklifin eşzamanlı onaylarını sıraya sokar; ikinci çağrı ilkinin sonucunu görür.
  select * into v_teklif from public.teklifler
  where takip_kodu = p_takip_kodu and durum <> 'taslak'
  for update;

  if not found then
    return 'yok';
  end if;

  if v_teklif.durum = 'onaylandi' then
    return 'zaten_onayli';
  end if;

  if v_teklif.durum <> 'gonderildi' then
    return 'onaylanamaz';
  end if;

  if coalesce(v_teklif.gecerlilik_tarihi,
              (v_teklif.created_at at time zone 'Europe/Istanbul')::date + 15) < v_bugun then
    update public.teklifler set durum = 'suresi_doldu' where id = v_teklif.id;
    return 'suresi_doldu';
  end if;

  update public.teklifler set durum = 'onaylandi' where id = v_teklif.id;

  -- teklif_id benzersiz: kilit dışında da ikinci sipariş oluşamaz.
  insert into public.siparisler (atolye_id, teklif_id)
  values (v_teklif.atolye_id, v_teklif.id)
  on conflict (teklif_id) do nothing;

  return 'onaylandi';
end;
$$;

revoke all on function public.teklif_onayla(text) from public, anon, authenticated;
grant execute on function public.teklif_onayla(text) to service_role;
