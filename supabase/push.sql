-- Push notifikacije za admin (PWA): pretplate uređaja.
create table if not exists public.push_subs (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  email text,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
create policy "push_admin_insert" on public.push_subs for insert to authenticated with check ((select public.is_admin()));
create policy "push_admin_update" on public.push_subs for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "push_admin_read" on public.push_subs for select to authenticated using ((select public.is_admin()));
create policy "push_admin_delete" on public.push_subs for delete to authenticated using ((select public.is_admin()));

-- Server (sa tajnim ključem) čita pretplate i briše istekle.
create or replace function public.push_list(secret text)
returns table(endpoint text, p256dh text, auth text) language plpgsql security definer set search_path = '' as $$
begin
  if secret is null or secret <> (select value from private.config where key = 'server_secret') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query select s.endpoint, s.p256dh, s.auth from public.push_subs s;
end $$;

create or replace function public.push_remove(secret text, endpoints text[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  if secret is null or secret <> (select value from private.config where key = 'server_secret') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.push_subs where endpoint = any(endpoints);
end $$;
revoke all on function public.push_list(text) from public;
revoke all on function public.push_remove(text, text[]) from public;
grant execute on function public.push_list(text) to anon, authenticated;
grant execute on function public.push_remove(text, text[]) to anon, authenticated;
