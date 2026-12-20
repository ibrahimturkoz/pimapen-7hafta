-- Faz 7: PDF teklif
-- Teklif, oluşturulduğu günden itibaren 15 gün geçerlidir (İstanbul saatiyle gün).
-- Süre src/lib/pdf/sinirlar.ts içindeki TEKLIF_GECERLILIK_GUNU ile aynı olmalı.

alter table public.teklifler
  alter column gecerlilik_tarihi set default ((now() at time zone 'Europe/Istanbul')::date + 15);

update public.teklifler
set gecerlilik_tarihi = (created_at at time zone 'Europe/Istanbul')::date + 15
where gecerlilik_tarihi is null;
