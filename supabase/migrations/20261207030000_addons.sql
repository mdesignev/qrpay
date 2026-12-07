-- Add-on store: Ultimate plan only, one flat yearly price per add-on (79 EGP by default, editable in /admin).
-- An add-on is bought with the same payment-request flow as the subscription.

create table public.addons (
  key text primary key check (key ~ '^[a-z_]{3,30}$'),
  name text not null,
  description text not null default '',
  sort int not null default 0,
  available boolean not null default true
);
insert into public.addons (key, name, description, sort) values
  ('social',   'السوشيال والتواصل', 'واتساب واتصال وإنستجرام وفيسبوك وتيك توك على صفحة الدفع.', 1),
  ('menu',     'المنيو', 'أقسام وأسعار تتعدّل لحظيًا، وإخفاء صنف خلص.', 2),
  ('catalog',  'الكتالوج', 'منتجات بصور ومواصفات، وزرار استفسار على واتساب.', 3),
  ('proof',    'إثبات التحويل', 'الزبون يرفع صورة التحويل، ويوصلك إشعار.', 4),
  ('invoice',  'فاتورة QR بمبلغ', 'كود لطلب واحد، فيه المبلغ ورقم الطلب.', 5),
  ('tips',     'بقشيش الفريق', 'زرار بقشيش بمبالغ جاهزة يروح لمحفظة الفريق.', 6),
  ('card_links','روابط دفع بالكارت', 'روابط Paymob أو Fawry أو غيرهم للي عايز يدفع بالفيزا.', 7),
  ('hours',    'مواعيد العمل', 'ساعات الشغل، وحالة «مفتوح دلوقتي».', 8),
  ('offers',   'العروض والكوبونات', 'عرض أو كود خصم بيظهر فوق المحافظ لمدة محددة.', 9),
  ('vcard',    'كارت بزنس رقمي', 'الزبون يحفظ رقمك وبياناتك على موبايله بضغطة.', 10),
  ('wifi',     'Wi-Fi QR', 'الزبون يدخل على الشبكة من غير ما يسأل.', 11),
  ('whatsapp_order', 'الطلب على واتساب', 'الزبون يختار من المنيو، والطلب يوصلك رسالة جاهزة.', 12),
  ('reviews',  'تقييمات وفيدباك', 'التقييم الحلو يروح لجوجل، والملاحظات توصلك إنت.', 13),
  ('booking',  'حجز طاولة أو موعد', 'الزبون يختار يوم وساعة ويبعتلك الحجز.', 14),
  ('bilingual','عربي + إنجليزي', 'صفحتك بلغتين، والزبون يختار.', 15);
alter table public.addons enable row level security;
create policy "addons: anyone reads" on public.addons for select using (true);

alter table public.app_settings drop constraint app_settings_key_check;
alter table public.app_settings add constraint app_settings_key_check
  check (key in ('billing_instapay', 'billing_wallet', 'billing_holder', 'fawry_enabled', 'addon_price'));
insert into public.app_settings (key, value) values ('addon_price', '79') on conflict (key) do nothing;

-- What a merchant has bought, and until when. Settings hold the add-on's own content (e.g. social links).
create table public.merchant_addons (
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  addon_key text not null references public.addons (key),
  active_until timestamptz,
  settings jsonb not null default '{}'::jsonb,
  primary key (merchant_id, addon_key)
);
alter table public.merchant_addons enable row level security;
create policy "own addons: read" on public.merchant_addons for select using (auth.uid() = merchant_id or public.is_staff());
-- Merchants edit only settings, and only for an add-on they own; active_until is staff-only (see trigger).
create policy "own addons: edit settings" on public.merchant_addons for update
  using (auth.uid() = merchant_id) with check (auth.uid() = merchant_id);
create or replace function public.protect_addon_fields()
returns trigger language plpgsql as $$
begin
  if auth.role() = 'authenticated' and coalesce(current_setting('qrpay.staff_write', true), '') <> '1' then
    new.active_until := old.active_until;
    new.merchant_id := old.merchant_id;
    new.addon_key := old.addon_key;
  end if;
  return new;
end $$;
create trigger merchant_addons_protect before update on public.merchant_addons
  for each row execute function public.protect_addon_fields();

-- Payment requests now cover subscriptions and add-ons.
create type public.request_kind as enum ('subscription', 'addon');
alter table public.payment_requests
  add column kind public.request_kind not null default 'subscription',
  add column addon_key text references public.addons (key),
  alter column plan drop not null,
  alter column cycle drop not null,
  add constraint payment_requests_shape check (
    (kind = 'subscription' and plan is not null and cycle is not null and addon_key is null)
    or (kind = 'addon' and addon_key is not null)
  );
drop index public.payment_requests_one_pending;
create unique index payment_requests_one_pending on public.payment_requests (merchant_id, kind, coalesce(addon_key, ''))
  where status = 'pending';

create or replace function public.fill_request_amount()
returns trigger language plpgsql security definer set search_path = public as $$
declare m public.merchants;
begin
  if new.kind = 'addon' then
    select * into m from public.merchants where id = new.merchant_id;
    if m.plan <> 'ultimate' then raise exception 'ADDONS_ULTIMATE_ONLY'; end if;
    if not exists (select 1 from public.addons where key = new.addon_key and available) then raise exception 'UNKNOWN_ADDON'; end if;
    new.plan := null;
    new.cycle := null;
    new.amount := coalesce((select nullif(value, '')::int from public.app_settings where key = 'addon_price'), 79);
  else
    select amount into new.amount from public.plan_prices where plan = new.plan and cycle = new.cycle;
    if new.amount is null then raise exception 'UNKNOWN_PRICE'; end if;
  end if;
  new.status := 'pending';
  new.reviewed_at := null;
  new.note := null;
  return new;
end $$;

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
  if not p_approve then return; end if;
  perform set_config('qrpay.staff_write', '1', true);
  if r.kind = 'addon' then
    insert into public.merchant_addons (merchant_id, addon_key, active_until)
    values (r.merchant_id, r.addon_key, now() + interval '1 year')
    on conflict (merchant_id, addon_key) do update
      set active_until = greatest(now(), coalesce(public.merchant_addons.active_until, now())) + interval '1 year';
  else
    update public.merchants
       set plan = r.plan,
           billing_cycle = r.cycle,
           paid_until = greatest(now(), coalesce(paid_until, now()))
                        + case r.cycle when 'annual' then interval '1 year' else interval '1 month' end
     where id = r.merchant_id;
  end if;
end $$;
revoke all on function public.review_payment_request(uuid, boolean, text) from public, anon, authenticated;

-- An add-on shows on the pay page while it is paid and the merchant is still on Ultimate.
create or replace function public.public_addons(p_merchant uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(ma.addon_key, ma.settings), '{}'::jsonb)
  from public.merchant_addons ma
  join public.merchants m on m.id = ma.merchant_id
  where ma.merchant_id = p_merchant and m.plan = 'ultimate' and ma.active_until > now()
$$;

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
      ), '[]'::jsonb),
      'addons', public.public_addons(m.id)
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

-- Staff can hide an add-on from the store (existing buyers keep it until it expires).
create or replace function public.staff_set_addon_available(p_key text, p_available boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_staff();
  update public.addons set available = p_available where key = p_key;
end $$;
revoke all on function public.staff_set_addon_available(text, boolean) from public, anon;
grant execute on function public.staff_set_addon_available(text, boolean) to authenticated;
