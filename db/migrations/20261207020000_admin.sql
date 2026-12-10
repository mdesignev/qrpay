-- Admin dashboard: staff, editable plans, editable billing settings.
-- Every staff write goes through a security-definer function that checks is_staff() first.

create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.staff enable row level security;
-- No policies: only the service role (or the functions below) can see who is staff.

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid())
$$;
grant execute on function public.is_staff() to authenticated;

-- ───────────── plans become data ─────────────
create table public.plans (
  id public.plan_id primary key,
  name text not null check (char_length(name) between 2 and 30),
  tagline text not null default '',
  features text[] not null default '{}',
  method_limit int check (method_limit is null or method_limit > 0), -- null = no limit
  branding boolean not null default false,
  addons boolean not null default false,
  sort int not null default 0
);
insert into public.plans (id, name, tagline, features, method_limit, branding, addons, sort) values
  ('plus', 'بلس', 'محفظتين وكود واحد',
   array['محفظتين للاستلام','رابط مكانك على جوجل ماب','تصميم الكود: الشكل والألوان واللوجو','ملفات طباعة جاهزة PDF وPNG'], 2, true, false, 1),
  ('pro', 'برو', 'صفحة باسمك من غير علامتنا',
   array['لحد 5 محافظ','رابط مكانك على جوجل ماب','رابط خاص باسم محلك','من غير علامة QRPAY','كل ملفات الطباعة'], 5, false, false, 2),
  ('ultimate', 'التيميت', 'للبيزنس اللي عنده فروع ومنتجات',
   array['محافظ من غير حد','أرقام حسابات البنوك','كل مميزات برو','متجر الإضافات: المنيو والكتالوج والسوشيال وغيرهم'], null, false, true, 3);
alter table public.plans enable row level security;
create policy "plans: anyone reads" on public.plans for select using (true);

-- Wallet limits now follow the plans table.
create or replace function public.method_limit(p public.plan_id)
returns int language sql stable security definer set search_path = public as $$
  select coalesce((select method_limit from public.plans where id = p), 2147483647)
$$;

-- ───────────── settings (where merchants pay QRPAY) ─────────────
create table public.app_settings (
  key text primary key check (key in ('billing_instapay', 'billing_wallet', 'billing_holder', 'fawry_enabled')),
  value text not null default ''
);
alter table public.app_settings enable row level security;
create policy "settings: signed-in reads" on public.app_settings for select to authenticated using (true);

-- ───────────── staff reads everything they review ─────────────
create policy "staff: read merchants" on public.merchants for select using (public.is_staff());
create policy "staff: read requests" on public.payment_requests for select using (public.is_staff());
create policy "staff: read methods" on public.payment_methods for select using (public.is_staff());

-- ───────────── staff writes ─────────────
create or replace function public.require_staff()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if auth.role() <> 'service_role' and not public.is_staff() then raise exception 'NOT_STAFF'; end if;
end $$;

-- Review now callable by signed-in staff (the function checks).
create or replace function public.staff_review_payment(p_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_staff();
  perform public.review_payment_request(p_id, p_approve, p_note);
end $$;

create or replace function public.staff_set_verified(p_merchant uuid, p_verified boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_staff();
  perform set_config('qrpay.staff_write', '1', true);
  update public.merchants set verified = p_verified where id = p_merchant;
end $$;

create or replace function public.staff_update_plan(
  p_id public.plan_id, p_name text, p_tagline text, p_features text[], p_method_limit int,
  p_branding boolean, p_addons boolean, p_monthly int, p_annual int
) returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_staff();
  update public.plans
     set name = p_name, tagline = p_tagline, features = p_features, method_limit = p_method_limit,
         branding = p_branding, addons = p_addons
   where id = p_id;
  update public.plan_prices set amount = p_monthly where plan = p_id and cycle = 'monthly';
  update public.plan_prices set amount = p_annual where plan = p_id and cycle = 'annual';
end $$;

create or replace function public.staff_set_setting(p_key text, p_value text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_staff();
  insert into public.app_settings (key, value) values (p_key, coalesce(p_value, ''))
  on conflict (key) do update set value = excluded.value;
end $$;

revoke all on function public.staff_review_payment(uuid, boolean, text) from public, anon;
revoke all on function public.staff_set_verified(uuid, boolean) from public, anon;
revoke all on function public.staff_update_plan(public.plan_id, text, text, text[], int, boolean, boolean, int, int) from public, anon;
revoke all on function public.staff_set_setting(text, text) from public, anon;
grant execute on function public.staff_review_payment(uuid, boolean, text) to authenticated;
grant execute on function public.staff_set_verified(uuid, boolean) to authenticated;
grant execute on function public.staff_update_plan(public.plan_id, text, text, text[], int, boolean, boolean, int, int) to authenticated;
grant execute on function public.staff_set_setting(text, text) to authenticated;

-- First admin: run once with the service role, e.g.
--   insert into public.staff (user_id) select id from auth.users where email = 'you@example.com';
