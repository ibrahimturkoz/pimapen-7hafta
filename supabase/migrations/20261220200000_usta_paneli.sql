-- Faz 9: Usta girişi ve panel
-- Sipariş durumu yalnız izinli yönde ilerler; kural arayüzde değil veritabanında uygulanır.
-- İzinli geçişler src/lib/durumlar.ts içindeki SIPARIS_GECISLERI ile aynı olmalı (DB testi kontrol eder).

create function private.siparis_durum_gecisini_denetle() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.durum is not distinct from old.durum then
    return new;
  end if;

  if not (
    (old.durum = 'alindi' and new.durum in ('uretimde', 'iptal')) or
    (old.durum = 'uretimde' and new.durum in ('hazir', 'iptal')) or
    (old.durum = 'hazir' and new.durum in ('teslim_edildi', 'iptal'))
  ) then
    raise exception 'gecersiz_durum_gecisi'
      using errcode = '23514', detail = old.durum::text || ' > ' || new.durum::text;
  end if;

  return new;
end;
$$;

revoke all on function private.siparis_durum_gecisini_denetle() from public, anon, authenticated;

create trigger siparisler_durum_gecisi before update of durum on public.siparisler
  for each row execute function private.siparis_durum_gecisini_denetle();

-- Panel listeleri atölyeye göre, isteğe bağlı durum filtresiyle, yeniden eskiye sıralanır.
create index teklifler_atolye_durum_created_idx
  on public.teklifler (atolye_id, durum, created_at desc);
create index siparisler_atolye_durum_created_idx
  on public.siparisler (atolye_id, durum, created_at desc);
