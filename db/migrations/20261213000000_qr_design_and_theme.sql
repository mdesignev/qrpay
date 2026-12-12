-- QR designer, payment-page look, and Vodafone Cash app links. Additive: new nullable columns,
-- a wider check on payment links, and get_public_page returning the page look.

-- 1) The merchant's QR design (dot/eye shapes, colours, print sticker) and payment-page look.
--    Shape and colours are checked in the app; null means "use the defaults".
alter table public.merchants add column if not exists qr_style jsonb;
alter table public.merchants add column if not exists page_theme jsonb;

-- 2) Payment links: besides InstaPay's ipn.eg, accept Vodafone Cash's official vf.eg app link.
alter table public.payment_methods drop constraint if exists payment_methods_link_check;
alter table public.payment_methods add constraint payment_methods_link_check check (
  link is null
  or link ~ '^https://(www\.)?(ipn|instapay)\.eg/'
  or link ~ '^https?://(www\.)?vf\.eg/'
);

-- 3) The public page also returns how it should look.
create or replace function public.get_public_page(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when public.is_page_live(m.paid_until) then
    jsonb_build_object(
      'locked', false,
      'merchant', jsonb_build_object(
        'slug', m.slug, 'business_name', m.business_name, 'account_holder_name', m.account_holder_name,
        'category', m.category, 'city', m.city, 'logo_url', m.logo_url, 'brand_color', m.brand_color,
        'cta_text', m.cta_text, 'plan', m.plan, 'verified', m.verified, 'page_theme', m.page_theme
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
