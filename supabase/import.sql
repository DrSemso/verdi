-- Jednokratni uvoz iz Shopify-a. Briše se posle uvoza (vidi kraj fajla).
insert into private.config(key, value) values ('import_secret', encode(gen_random_bytes(18), 'hex'))
  on conflict (key) do update set value = excluded.value;

create or replace function public.import_catalog(secret text, rows jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare r jsonb; pid bigint; n int := 0;
begin
  if secret is null or secret <> (select value from private.config where key = 'import_secret') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  for r in select * from jsonb_array_elements(rows) loop
    insert into public.products(slug, old_slug, shopify_id, name, category, color, group_key, price, regular_price, images, description, size_matrix, badge, featured, rank, created_at)
    values (r->>'slug', r->>'old_slug', (r->>'shopify_id')::bigint, r->>'name', r->>'category', r->>'color', r->>'group_key', (r->>'price')::int,
            nullif(r->>'regular_price', '')::int, array(select jsonb_array_elements_text(r->'images')), coalesce(r->>'description', ''), r->>'size_matrix',
            r->>'badge', coalesce((r->>'featured')::boolean, false), coalesce((r->>'rank')::int, 0), coalesce((r->>'created_at')::timestamptz, now()))
    on conflict (slug) do update set name = excluded.name, category = excluded.category, color = excluded.color, group_key = excluded.group_key,
      price = excluded.price, regular_price = excluded.regular_price, images = excluded.images, description = excluded.description,
      size_matrix = excluded.size_matrix, badge = excluded.badge, featured = excluded.featured, rank = excluded.rank, updated_at = now()
    returning id into pid;
    delete from public.variants where product_id = pid;
    insert into public.variants(product_id, size, stock, position, sku)
      select pid, v->>'size', greatest(0, (v->>'stock')::int), (v->>'position')::int, v->>'sku' from jsonb_array_elements(r->'variants') v;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.import_catalog(text, jsonb) from public;
grant execute on function public.import_catalog(text, jsonb) to anon;

-- Privremeno: anon sme da upisuje slike samo u products/shopify/*
create policy "tmp_import_upload" on storage.objects for insert to anon with check (bucket_id = 'products' and name like 'shopify/%');

-- Posle uvoza:
-- drop function public.import_catalog(text, jsonb);
-- delete from private.config where key = 'import_secret';
