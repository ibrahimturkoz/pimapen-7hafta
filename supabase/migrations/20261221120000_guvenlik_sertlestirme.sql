-- Güvenlik taraması ve sertleştirme (docs/GUVENLIK_TARAMASI.md)

-- Teklif durumu --------------------------------------------------------------------
-- Durum yalnız ileri gider; gönderilmiş teklif taslağa dönüp fiyatı değiştirilemez (secret key dahil).
-- "onaylandi" yalnız müşteri onayından gelir (public.teklif_onayla, service_role).
-- Kullanıcı oturumuyla yeni teklif yalnız taslak olarak eklenir.

create function private.teklif_durumunu_denetle() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if current_user = 'authenticated' and new.durum <> 'taslak' then
      raise exception 'teklif_taslak_olmali' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.durum is not distinct from old.durum then
    return new;
  end if;

  if not (
    (old.durum = 'taslak' and new.durum = 'gonderildi') or
    (old.durum = 'gonderildi' and new.durum in ('onaylandi', 'reddedildi', 'suresi_doldu'))
  ) then
    raise exception 'gecersiz_durum_gecisi'
      using errcode = '23514', detail = old.durum::text || ' > ' || new.durum::text;
  end if;

  if new.durum = 'onaylandi' and current_user = 'authenticated' then
    raise exception 'onay_yalniz_musteriden' using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function private.teklif_durumunu_denetle() from public, anon, authenticated;

create trigger teklifler_durum_denetimi before insert or update of durum on public.teklifler
  for each row execute function private.teklif_durumunu_denetle();

-- Gönderilmiş teklife kalem eklenmez ------------------------------------------------
-- Herkese açık kayıt (service_role) teklifi "gonderildi" olarak açıp kalemini aynı işlemde ekler.

create function private.teklif_kalemi_ekleme_kilidi() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and exists (
    select 1 from public.teklifler where id = new.teklif_id and durum <> 'taslak'
  ) then
    raise exception 'teklif_kilitli'
      using errcode = '23514', detail = 'Gönderilmiş teklife kalem eklenemez.';
  end if;
  return new;
end;
$$;

revoke all on function private.teklif_kalemi_ekleme_kilidi() from public, anon, authenticated;

create trigger teklif_kalemleri_ekleme_kilidi before insert on public.teklif_kalemleri
  for each row execute function private.teklif_kalemi_ekleme_kilidi();

-- Sipariş yalnız müşteri onayıyla açılır ---------------------------------------------

drop policy siparisler_insert on public.siparisler;
revoke insert on public.siparisler from authenticated;

-- Varsayılan fonksiyon yetkileri -------------------------------------------------------
-- Yeni fonksiyon kendiliğinden kimseye açılmaz; gereken rol için ayrıca grant yazılır.

alter default privileges in schema public revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from authenticated;
