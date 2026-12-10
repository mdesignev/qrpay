-- QRPAY initial schema
-- Principle: QRPAY stores and DISPLAYS a merchant's own receiving details.
-- No table here ever records balances, transfers or money movement.


-- ───────────────────────── enums ─────────────────────────
create type public.plan_id as enum ('free', 'pro', 'business');
create type public.method_kind as enum ('instapay', 'vodafone_cash', 'orange_cash', 'etisalat_cash');
create type public.event_name as enum ('view', 'method_select', 'copy', 'open_link');

-- ───────────────────────── merchants ─────────────────────────
create table public.merchants (
  id uuid primary key references auth.users (id) on delete cascade,
  slug text not null unique
    check (slug ~ '^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$' and char_length(slug) between 3 and 30),
  business_name text not null check (char_length(business_name) between 2 and 80),
  account_holder_name text not null check (char_length(account_holder_name) between 2 and 80),
  category text,
  city text,
  logo_url text,
  brand_color text not null default '#0B1230' check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  cta_text text not null default 'ادفع بمحفظتك' check (char_length(cta_text) between 2 and 40),
  plan public.plan_id not null default 'free',
  -- Only staff flip this, after a manual review of the business.
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── payment methods ─────────────────────────
create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  kind public.method_kind not null,
  handle text not null check (char_length(handle) between 3 and 60),
  link text check (link is null or link ~ '^https://(www\.)?(ipn|instapay)\.eg/'),
  position int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index payment_methods_merchant_idx on public.payment_methods (merchant_id, position);

-- ───────────────────────── analytics events ─────────────────────────
create table public.page_events (
  id bigint generated always as identity primary key,
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  event public.event_name not null,
  method_kind public.method_kind,
  created_at timestamptz not null default now()
);
create index page_events_merchant_time_idx on public.page_events (merchant_id, created_at desc);

-- ───────────────────────── plan limit (free = 2 wallets) ─────────────────────────
create or replace function public.method_limit(p public.plan_id)
returns int language sql immutable as $$
  select case p when 'free' then 2 else 50 end
$$;

create or replace function public.enforce_method_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  current_count int;
  merchant_plan public.plan_id;
begin
  select plan into merchant_plan from public.merchants where id = new.merchant_id;
  select count(*) into current_count from public.payment_methods where merchant_id = new.merchant_id;
  if current_count >= public.method_limit(merchant_plan) then
    raise exception 'METHOD_LIMIT_REACHED' using hint = 'Upgrade the plan to add more wallets';
  end if;
  return new;
end $$;

create trigger payment_methods_limit
  before insert on public.payment_methods
  for each row execute function public.enforce_method_limit();

-- Merchants can't grant themselves a plan or a verified badge.
create or replace function public.protect_merchant_fields()
returns trigger language plpgsql as $$
begin
  if auth.role() = 'authenticated' then
    new.plan := old.plan;
    new.verified := old.verified;
    new.id := old.id;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger merchants_protect
  before update on public.merchants
  for each row execute function public.protect_merchant_fields();

-- ───────────────────────── row level security ─────────────────────────
alter table public.merchants enable row level security;
alter table public.payment_methods enable row level security;
alter table public.page_events enable row level security;

create policy "own merchant: read" on public.merchants for select using (auth.uid() = id);
create policy "own merchant: create" on public.merchants for insert
  with check (auth.uid() = id and plan = 'free' and verified = false);
create policy "own merchant: update" on public.merchants for update using (auth.uid() = id);

create policy "own methods: read" on public.payment_methods for select using (auth.uid() = merchant_id);
create policy "own methods: create" on public.payment_methods for insert with check (auth.uid() = merchant_id);
create policy "own methods: update" on public.payment_methods for update using (auth.uid() = merchant_id);
create policy "own methods: delete" on public.payment_methods for delete using (auth.uid() = merchant_id);

create policy "own events: read" on public.page_events for select using (auth.uid() = merchant_id);
-- No insert policy: anonymous events go through log_page_event() only.

-- ───────────────────────── public RPCs (anon) ─────────────────────────
-- Returns only the fields a payer needs. Nothing else about the merchant leaks.
create or replace function public.get_public_page(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'merchant', jsonb_build_object(
      'slug', m.slug, 'business_name', m.business_name, 'account_holder_name', m.account_holder_name,
      'category', m.category, 'city', m.city, 'logo_url', m.logo_url, 'brand_color', m.brand_color,
      'cta_text', m.cta_text, 'plan', m.plan, 'verified', m.verified
    ),
    'methods', coalesce((
      select jsonb_agg(jsonb_build_object('id', pm.id, 'kind', pm.kind, 'handle', pm.handle, 'link', pm.link)
                       order by pm.position, pm.created_at)
      from public.payment_methods pm
      where pm.merchant_id = m.id and pm.is_active
    ), '[]'::jsonb)
  )
  from public.merchants m
  where m.slug = lower(p_slug)
$$;

create or replace function public.log_page_event(p_slug text, p_event public.event_name, p_kind public.method_kind default null)
returns void language plpgsql security definer set search_path = public as $$
declare mid uuid;
begin
  select id into mid from public.merchants where slug = lower(p_slug);
  if mid is null then return; end if;
  insert into public.page_events (merchant_id, event, method_kind) values (mid, p_event, p_kind);
end $$;

create or replace function public.is_slug_available(p_slug text)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.merchants where slug = lower(p_slug))
$$;

revoke all on function public.get_public_page(text) from public;
revoke all on function public.log_page_event(text, public.event_name, public.method_kind) from public;
revoke all on function public.is_slug_available(text) from public;
grant execute on function public.get_public_page(text) to anon, authenticated;
grant execute on function public.log_page_event(text, public.event_name, public.method_kind) to anon, authenticated;
grant execute on function public.is_slug_available(text) to authenticated;

-- ───────────────────────── stats for the dashboard ─────────────────────────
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

-- ───────────────────────── logo storage ─────────────────────────
insert into storage.buckets (id, name, public) values ('logos', 'logos', true)
on conflict (id) do nothing;

create policy "logos: owner upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "logos: owner update" on storage.objects for update to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "logos: owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = auth.uid()::text);
