-- Subscriptions: no free plan, no trial. A merchant's page goes live only once a payment is confirmed,
-- and stays live for 48 hours after paid_until (grace) before it locks again.
-- QRPAY collects its own subscription fee here; merchants' customer payments still never touch QRPAY.

create type public.billing_cycle as enum ('monthly', 'annual');
create type public.billing_method as enum ('fawry', 'transfer');
create type public.request_status as enum ('pending', 'approved', 'rejected');

alter table public.merchants
  add column billing_cycle public.billing_cycle not null default 'monthly',
  add column paid_until timestamptz;

-- Prices live in a table so the admin dashboard can change them without a deploy. EGP, VAT included.
create table public.plan_prices (
  plan public.plan_id not null,
  cycle public.billing_cycle not null,
  amount int not null check (amount > 0),
  primary key (plan, cycle)
);
insert into public.plan_prices (plan, cycle, amount) values
  ('plus', 'monthly', 199), ('plus', 'annual', 1990),
  ('pro', 'monthly', 320), ('pro', 'annual', 3190),
  ('ultimate', 'monthly', 600), ('ultimate', 'annual', 5990);
alter table public.plan_prices enable row level security;
create policy "prices: anyone reads" on public.plan_prices for select using (true);

create table public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  plan public.plan_id not null,
  cycle public.billing_cycle not null,
  amount int not null,
  method public.billing_method not null,
  -- Fawry reference, or the transfer's sender number / transaction id.
  reference text not null check (char_length(reference) between 3 and 80),
  status public.request_status not null default 'pending',
  note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index payment_requests_merchant_idx on public.payment_requests (merchant_id, created_at desc);
create unique index payment_requests_one_pending on public.payment_requests (merchant_id) where status = 'pending';

-- The amount is taken from plan_prices, never from the client.
create or replace function public.fill_request_amount()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select amount into new.amount from public.plan_prices where plan = new.plan and cycle = new.cycle;
  if new.amount is null then raise exception 'UNKNOWN_PRICE'; end if;
  new.status := 'pending';
  new.reviewed_at := null;
  new.note := null;
  return new;
end $$;
create trigger payment_requests_amount before insert on public.payment_requests
  for each row execute function public.fill_request_amount();

alter table public.payment_requests enable row level security;
create policy "own requests: read" on public.payment_requests for select using (auth.uid() = merchant_id);
create policy "own requests: create" on public.payment_requests for insert with check (auth.uid() = merchant_id);
-- No update/delete for merchants: only staff review requests, through review_payment_request().

-- Merchants can't extend their own subscription. Staff functions mark their own writes with a
-- transaction-local flag (set_config is not reachable through the API), so those pass through.
create or replace function public.protect_merchant_fields()
returns trigger language plpgsql as $$
begin
  if auth.role() = 'authenticated' and coalesce(current_setting('qrpay.staff_write', true), '') <> '1' then
    new.plan := old.plan;
    new.verified := old.verified;
    new.id := old.id;
    new.billing_cycle := old.billing_cycle;
    new.paid_until := old.paid_until;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Staff only (service role / admin dashboard). Approving applies the plan and extends paid_until
-- from whichever is later: now, or the current paid_until (so early renewals are not lost).
create or replace function public.review_payment_request(p_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r public.payment_requests;
begin
  select * into r from public.payment_requests where id = p_id and status = 'pending' for update;
  if r.id is null then raise exception 'NOT_PENDING'; end if;
  update public.payment_requests
     set status = case when p_approve then 'approved'::public.request_status else 'rejected'::public.request_status end,
         note = p_note, reviewed_at = now()
   where id = p_id;
  if p_approve then
    perform set_config('qrpay.staff_write', '1', true);
    update public.merchants
       set plan = r.plan,
           billing_cycle = r.cycle,
           paid_until = greatest(now(), coalesce(paid_until, now()))
                        + case r.cycle when 'annual' then interval '1 year' else interval '1 month' end
     where id = r.merchant_id;
  end if;
end $$;
revoke all on function public.review_payment_request(uuid, boolean, text) from public, anon, authenticated;

-- A page is public only while paid, plus 48 hours of grace.
create or replace function public.is_page_live(p_paid_until timestamptz)
returns boolean language sql stable as $$
  select p_paid_until is not null and now() < p_paid_until + interval '48 hours'
$$;

-- A locked page still answers, with only the business name and colour, so a printed QR shows
-- "paused" instead of "not found". Wallet details are never returned while locked.
create or replace function public.get_public_page(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when public.is_page_live(m.paid_until) then
    jsonb_build_object(
      'locked', false,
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
  else
    jsonb_build_object(
      'locked', true,
      'merchant', jsonb_build_object('slug', m.slug, 'business_name', m.business_name, 'brand_color', m.brand_color)
    )
  end
  from public.merchants m
  where m.slug = lower(p_slug)
$$;

-- Scans of a locked page are not counted.
create or replace function public.log_page_event(p_slug text, p_event public.event_name, p_kind public.method_kind default null)
returns void language plpgsql security definer set search_path = public as $$
declare mid uuid;
begin
  select id into mid from public.merchants where slug = lower(p_slug) and public.is_page_live(paid_until);
  if mid is null then return; end if;
  insert into public.page_events (merchant_id, event, method_kind) values (mid, p_event, p_kind);
end $$;

-- New merchants start on the signboard cobalt.
alter table public.merchants alter column brand_color set default '#1D3BFF';
