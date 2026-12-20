-- Faz 11: Yönetim: ürün ve fiyat
-- Atölye sahibi ürün tipi ve fiyat kuralı ekler, düzenler, pasifleştirir. Silme yok:
-- eski teklifler ürün adını ve seçenek adlarını bu satırlardan okur.

-- Fiyat kuralı pasifleştirme ---------------------------------------------------

alter table public.fiyat_kurallari add column aktif boolean not null default true;

grant insert (aktif) on public.fiyat_kurallari to authenticated;
grant update (aktif) on public.fiyat_kurallari to authenticated;

-- Ürün tipi ve fiyat kuralı silinmez; teklif kalemi kullanıcı tarafından silinmez.
drop policy urun_tipleri_delete on public.urun_tipleri;
drop policy fiyat_kurallari_delete on public.fiyat_kurallari;
drop policy teklif_kalemleri_delete on public.teklif_kalemleri;
revoke delete on public.urun_tipleri, public.fiyat_kurallari, public.teklif_kalemleri
  from authenticated;

-- Gönderilmiş teklifin fiyatı donar -------------------------------------------
-- Fiyat kuralı değişse de eski teklifin kalemleri ve toplamı değişmez. Secret key dahil.

create function private.teklif_kalemi_kilidi() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new is distinct from old and exists (
    select 1 from public.teklifler where id = old.teklif_id and durum <> 'taslak'
  ) then
    raise exception 'teklif_kilitli'
      using errcode = '23514', detail = 'Gönderilmiş teklifin kalemi değiştirilemez.';
  end if;
  return new;
end;
$$;

create function private.teklif_tutari_kilidi() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.durum <> 'taslak' and new.toplam_kurus is distinct from old.toplam_kurus then
    raise exception 'teklif_kilitli'
      using errcode = '23514', detail = 'Gönderilmiş teklifin toplamı değiştirilemez.';
  end if;
  return new;
end;
$$;

revoke all on function private.teklif_kalemi_kilidi() from public, anon, authenticated;
revoke all on function private.teklif_tutari_kilidi() from public, anon, authenticated;

create trigger teklif_kalemleri_kilit before update on public.teklif_kalemleri
  for each row execute function private.teklif_kalemi_kilidi();
create trigger teklifler_tutar_kilidi before update of toplam_kurus on public.teklifler
  for each row execute function private.teklif_tutari_kilidi();

-- Panel özeti ------------------------------------------------------------------
-- Tek çağrı: onay bekleyen (süresi geçmemiş) teklifler ve kapanmamış siparişler.
-- security invoker: RLS geçerli; başka atölyenin kimliği verilirse sıfır döner.

create function public.panel_ozeti(p_atolye_id uuid)
returns table (
  bekleyen_teklif bigint,
  bekleyen_tutar_kurus bigint,
  siparis_alindi bigint,
  siparis_uretimde bigint,
  siparis_hazir bigint
)
language sql stable security invoker set search_path = '' as $$
  select t.adet, t.tutar, s.alindi, s.uretimde, s.hazir
  from (
    select count(*) as adet, coalesce(sum(toplam_kurus), 0)::bigint as tutar
    from public.teklifler
    where atolye_id = p_atolye_id
      and durum = 'gonderildi'
      and coalesce(gecerlilik_tarihi, (created_at at time zone 'Europe/Istanbul')::date + 15)
          >= (now() at time zone 'Europe/Istanbul')::date
  ) t,
  (
    select
      count(*) filter (where durum = 'alindi') as alindi,
      count(*) filter (where durum = 'uretimde') as uretimde,
      count(*) filter (where durum = 'hazir') as hazir
    from public.siparisler
    where atolye_id = p_atolye_id and durum in ('alindi', 'uretimde', 'hazir')
  ) s;
$$;

revoke all on function public.panel_ozeti(uuid) from public, anon;
grant execute on function public.panel_ozeti(uuid) to authenticated;
