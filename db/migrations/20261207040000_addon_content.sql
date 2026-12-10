-- Add-on content that payers create: transfer proofs, private feedback, one-off invoices.

create or replace function public.addon_live(p_merchant uuid, p_key text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.merchant_addons ma join public.merchants m on m.id = ma.merchant_id
    where ma.merchant_id = p_merchant and ma.addon_key = p_key and ma.active_until > now()
      and m.plan = 'ultimate' and public.is_page_live(m.paid_until)
  )
$$;

-- ───────────── inbox: proofs and feedback ─────────────
create table public.addon_inbox (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  kind text not null check (kind in ('proof', 'feedback')),
  payload jsonb not null default '{}'::jsonb,
  file_path text,
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
create index addon_inbox_merchant_idx on public.addon_inbox (merchant_id, created_at desc);
alter table public.addon_inbox enable row level security;
create policy "own inbox: read" on public.addon_inbox for select using (auth.uid() = merchant_id);
create policy "own inbox: mark seen" on public.addon_inbox for update using (auth.uid() = merchant_id) with check (auth.uid() = merchant_id);
create policy "own inbox: delete" on public.addon_inbox for delete using (auth.uid() = merchant_id);

-- Payers (anon) write only through these functions, and only while the add-on is live.
create or replace function public.submit_feedback(p_slug text, p_rating int, p_text text, p_contact text)
returns void language plpgsql security definer set search_path = public as $$
declare mid uuid;
begin
  select id into mid from public.merchants where slug = lower(p_slug);
  if mid is null or not public.addon_live(mid, 'reviews') then raise exception 'UNAVAILABLE'; end if;
  if p_rating not between 1 and 5 or char_length(coalesce(p_text, '')) > 1000 or char_length(coalesce(p_contact, '')) > 80 then
    raise exception 'INVALID';
  end if;
  -- Crude flood guard: at most 30 feedback items per merchant per hour.
  if (select count(*) from public.addon_inbox where merchant_id = mid and kind = 'feedback' and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into public.addon_inbox (merchant_id, kind, payload)
  values (mid, 'feedback', jsonb_build_object('rating', p_rating, 'text', p_text, 'contact', p_contact));
end $$;

create or replace function public.submit_proof(p_slug text, p_path text, p_payer text, p_amount text)
returns void language plpgsql security definer set search_path = public as $$
declare mid uuid;
begin
  select id into mid from public.merchants where slug = lower(p_slug);
  if mid is null or not public.addon_live(mid, 'proof') then raise exception 'UNAVAILABLE'; end if;
  if p_path !~ ('^' || mid::text || '/[a-z0-9-]+\.(png|jpe?g|webp)$') then raise exception 'INVALID'; end if;
  if (select count(*) from public.addon_inbox where merchant_id = mid and kind = 'proof' and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into public.addon_inbox (merchant_id, kind, payload, file_path)
  values (mid, 'proof', jsonb_build_object('payer', left(p_payer, 80), 'amount', left(p_amount, 20)), p_path);
end $$;
revoke all on function public.submit_feedback(text, int, text, text) from public;
revoke all on function public.submit_proof(text, text, text, text) from public;
grant execute on function public.submit_feedback(text, int, text, text) to anon, authenticated;
grant execute on function public.submit_proof(text, text, text, text) to anon, authenticated;

-- Proof screenshots: private bucket. Payers upload into the merchant's folder while the add-on is live;
-- only the merchant reads them.
insert into storage.buckets (id, name, public) values ('proofs', 'proofs', false) on conflict (id) do nothing;
create policy "proofs: payer upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'proofs' and public.addon_live(((storage.foldername(name))[1])::uuid, 'proof'));
create policy "proofs: merchant reads" on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "proofs: merchant deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);

-- ───────────── invoices («فاتورة QR بمبلغ») ─────────────
create table public.invoices (
  id text primary key default substr(md5(gen_random_uuid()::text), 1, 8),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0 and amount < 10000000),
  ref text not null default '' check (char_length(ref) <= 40),
  note text not null default '' check (char_length(note) <= 200),
  paid boolean not null default false,
  created_at timestamptz not null default now()
);
create index invoices_merchant_idx on public.invoices (merchant_id, created_at desc);
alter table public.invoices enable row level security;
create policy "own invoices: all" on public.invoices for all using (auth.uid() = merchant_id) with check (auth.uid() = merchant_id);

create or replace function public.get_invoice(p_slug text, p_id text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', i.id, 'amount', i.amount, 'ref', i.ref, 'note', i.note, 'paid', i.paid, 'created_at', i.created_at)
  from public.invoices i join public.merchants m on m.id = i.merchant_id
  where m.slug = lower(p_slug) and i.id = p_id and public.addon_live(m.id, 'invoice')
$$;
revoke all on function public.get_invoice(text, text) from public;
grant execute on function public.get_invoice(text, text) to anon, authenticated;

-- Folder for a payer's proof upload: the merchant id, only while the proof add-on is live.
create or replace function public.proof_folder(p_slug text)
returns uuid language sql stable security definer set search_path = public as $$
  select m.id from public.merchants m where m.slug = lower(p_slug) and public.addon_live(m.id, 'proof')
$$;
revoke all on function public.proof_folder(text) from public;
grant execute on function public.proof_folder(text) to anon, authenticated;
