-- Plans per the 2026-12 decisions: no free plan, no trial.
-- plus = 2 wallets, pro = 5 wallets, ultimate = no limit (+ bank accounts and the add-on store).
alter type public.plan_id rename value 'free' to 'plus';
alter type public.plan_id rename value 'business' to 'ultimate';

alter table public.merchants alter column plan set default 'plus';

create or replace function public.method_limit(p public.plan_id)
returns int language sql immutable as $$
  select case p when 'plus' then 2 when 'pro' then 5 else 2147483647 end
$$;

drop policy if exists "own merchant: create" on public.merchants;
create policy "own merchant: create" on public.merchants for insert
  with check (auth.uid() = id and plan = 'plus' and verified = false);
