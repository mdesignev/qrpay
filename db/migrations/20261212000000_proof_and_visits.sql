-- Additive only: nothing here drops or rewrites existing data.

-- 1. A merchant can attach a screenshot of the transfer to an activation or add-on request.
--    The file lives in the private `proofs` bucket; staff see it through a short-lived signed link.
alter table public.payment_requests add column if not exists proof_path text;

-- 2. Staff can read page visits, so /admin can show totals per merchant and across the site.
drop policy if exists "staff: read events" on public.page_events;
create policy "staff: read events" on public.page_events for select using (public.is_staff());

-- 3. The merchant dashboard also shows all-time visits next to the last 7 days.
create or replace function public.merchant_stats(p_days int default 7)
returns jsonb language sql stable security invoker set search_path = public as $$
  with days as (
    select generate_series(current_date - (p_days - 1), current_date, interval '1 day')::date as day
  ),
  mine as (
    select * from public.page_events
    where merchant_id = auth.uid() and created_at >= current_date - (p_days - 1)
  )
  select jsonb_build_object(
    'views', (select count(*) from mine where event = 'view'),
    'viewsTotal', (select count(*) from public.page_events where merchant_id = auth.uid() and event = 'view'),
    'daily', (select jsonb_agg(jsonb_build_object('day', d.day,
                'views', (select count(*) from mine where event = 'view' and created_at::date = d.day)) order by d.day)
              from days d),
    'byMethod', coalesce((select jsonb_agg(jsonb_build_object('kind', method_kind, 'count', c) order by c desc)
                 from (select method_kind, count(*) c from mine
                       where event in ('method_select', 'copy', 'open_link') and method_kind is not null
                       group by method_kind) t), '[]'::jsonb)
  )
$$;
grant execute on function public.merchant_stats(int) to authenticated;
