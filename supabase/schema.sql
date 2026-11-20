-- Verdi: katalog (proizvod = jedna boja, varijante = veličine sa zalihom),
-- porudžbine pouzećem, newsletter, admini i slike.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.config (key text primary key, value text not null);
-- insert into private.config(key, value) values ('server_secret', '<SERVER_SECRET>');
create table if not exists private.admins (email text primary key);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins a where a.email = lower(coalesce(auth.jwt()->>'email', '')));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ============ PROIZVODI ============
create sequence if not exists public.products_id_seq start 100000;
create table if not exists public.products (
  id bigint primary key default nextval('public.products_id_seq'),
  slug text not null unique,
  name text not null,
  category text not null,
  color text,                       -- npr. "Maslinasta"
  group_key text,                   -- isti model u drugim bojama ima isti ključ
  price integer not null check (price > 0),
  regular_price integer,            -- stara cena (akcija)
  images text[] not null default '{}',
  description text not null default '',
  size_matrix text,                 -- tabela veličina: 7 redova (visina) x 6 kolona (kilaža)
  badge text check (badge in ('bestseller', 'novo')),
  active boolean not null default true,
  featured boolean not null default false, -- "Izdvajamo"
  rank integer not null default 0,
  shopify_id bigint,
  old_slug text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter sequence public.products_id_seq owned by public.products.id;
create index if not exists products_rank_idx on public.products(rank);
create index if not exists products_group_idx on public.products(group_key);
alter table public.products enable row level security;

create table if not exists public.variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  size text not null,
  stock integer not null default 0 check (stock >= 0),
  position integer not null default 0,
  sku text,
  unique (product_id, size)
);
create index if not exists variants_product_idx on public.variants(product_id);
alter table public.variants enable row level security;

create policy "products_public_read" on public.products for select to anon, authenticated
  using (active or (select public.is_admin()));
create policy "products_admin_insert" on public.products for insert to authenticated with check ((select public.is_admin()));
create policy "products_admin_update" on public.products for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "products_admin_delete" on public.products for delete to authenticated using ((select public.is_admin()));

create policy "variants_public_read" on public.variants for select to anon, authenticated using (true);
create policy "variants_admin_insert" on public.variants for insert to authenticated with check ((select public.is_admin()));
create policy "variants_admin_update" on public.variants for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "variants_admin_delete" on public.variants for delete to authenticated using ((select public.is_admin()));

-- ============ PORUDŽBINE ============
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  number text not null unique,
  created_at timestamptz not null default now(),
  status text not null default 'nova',
  customer jsonb not null,
  items jsonb not null,             -- [{slug, name, size, price, qty, total}]
  subtotal integer not null,
  shipping integer not null,
  total integer not null,
  admin_note text not null default ''
);
alter table public.orders enable row level security;
create policy "orders_admin_read" on public.orders for select to authenticated using ((select public.is_admin()));
create policy "orders_admin_update" on public.orders for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create table if not exists public.subscribers (email text primary key, created_at timestamptz not null default now());
alter table public.subscribers enable row level security;
create policy "subscribers_admin_read" on public.subscribers for select to authenticated using ((select public.is_admin()));

-- Porudžbina: proverava tajni ključ servera i atomski umanjuje zalihu po veličini.
create or replace function public.place_order(secret text, o jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare it jsonb; left_ int; pname text;
begin
  if secret is null or secret <> (select value from private.config where key = 'server_secret') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  for it in select * from jsonb_array_elements(o->'items') loop
    update public.variants v set stock = v.stock - (it->>'qty')::int
      from public.products p
      where v.product_id = p.id and p.slug = it->>'slug' and v.size = it->>'size' and v.stock >= (it->>'qty')::int;
    if not found then
      select p.name || ' (' || (it->>'size') || ')', coalesce(v.stock, 0) into pname, left_
        from public.products p left join public.variants v on v.product_id = p.id and v.size = it->>'size'
        where p.slug = it->>'slug';
      raise exception 'out_of_stock:%:%', coalesce(pname, it->>'slug'), coalesce(left_, 0) using errcode = 'P0001';
    end if;
  end loop;
  insert into public.orders(number, customer, items, subtotal, shipping, total, status)
  values (o->>'number', o->'customer', o->'items', (o->>'subtotal')::int, (o->>'shipping')::int, (o->>'total')::int, 'nova');
end $$;

create or replace function public.subscribe(secret text, email text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if secret is null or secret <> (select value from private.config where key = 'server_secret') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.subscribers(email) values (lower(trim(email))) on conflict do nothing;
end $$;

revoke all on function public.place_order(text, jsonb) from public;
revoke all on function public.subscribe(text, text) from public;
grant execute on function public.place_order(text, jsonb) to anon;
grant execute on function public.subscribe(text, text) to anon;

-- Ručni raspored: dati proizvodi dobijaju svoje postojeće pozicije u novom redosledu
create or replace function public.reorder_products(ids bigint[])
returns void language plpgsql security invoker set search_path = '' as $$
declare rs int[];
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select array_agg(rank order by rank) into rs from public.products where id = any(ids);
  update public.products p set rank = rs[t.ord], updated_at = now()
    from unnest(ids) with ordinality as t(id, ord) where p.id = t.id;
end $$;
revoke all on function public.reorder_products(bigint[]) from public, anon;
grant execute on function public.reorder_products(bigint[]) to authenticated;

-- ============ SLIKE ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 15728640, array['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
on conflict (id) do nothing;
create policy "product_images_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and (select public.is_admin()));
create policy "product_images_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'products' and (select public.is_admin()));
create policy "product_images_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and (select public.is_admin()));
