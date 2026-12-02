-- Sparksite schema. Auth is Supabase Auth (auth.users). All tables have RLS enabled.

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'builder' check (kind in ('builder', 'external')),
  name text not null check (char_length(name) between 1 and 60),
  subdomain text unique
    check (subdomain ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$')
    check (subdomain not in ('www','app','api','admin','dashboard','login','signup','mail','static','assets','s','sites','help','support','blog','docs','status','billing','cdn','test','demo','auth')),
  external_url text check (external_url ~* '^https?://[^\s]+$' and char_length(external_url) <= 300),
  draft_json jsonb,
  published_json jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sites_kind_fields check (
    (kind = 'builder' and subdomain is not null and draft_json is not null and external_url is null)
    or (kind = 'external' and external_url is not null and subdomain is null and draft_json is null and published_json is null)
  )
);
create index sites_user_idx on public.sites (user_id, updated_at desc);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  page text not null default '',
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  message text not null check (char_length(message) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index submissions_site_idx on public.submissions (site_id, created_at desc);

create table public.rate_limits (
  key text primary key,
  count integer not null,
  window_start timestamptz not null
);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger sites_touch before update on public.sites
  for each row execute function public.touch_updated_at();

-- Row level security
alter table public.sites enable row level security;
alter table public.submissions enable row level security;
alter table public.rate_limits enable row level security;

create policy sites_select_own on public.sites for select to authenticated
  using (user_id = (select auth.uid()));
create policy sites_insert_own on public.sites for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select count(*) from public.sites s where s.user_id = (select auth.uid())) < 10
  );
create policy sites_update_own on public.sites for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy sites_delete_own on public.sites for delete to authenticated
  using (user_id = (select auth.uid()));

create policy submissions_select_own on public.submissions for select to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = (select auth.uid())));
create policy submissions_delete_own on public.submissions for delete to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = (select auth.uid())));
-- rate_limits: no policies; only the security-definer functions below can touch it.

-- Internal rate limiter (not callable from the API)
create function public.rate_limit_hit(p_key text, p_limit integer, p_window_sec integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r public.rate_limits;
begin
  select * into r from public.rate_limits where key = p_key for update;
  if not found or now() - r.window_start >= make_interval(secs => p_window_sec) then
    insert into public.rate_limits (key, count, window_start) values (p_key, 1, now())
    on conflict (key) do update set count = 1, window_start = now();
    return true;
  end if;
  if r.count >= p_limit then return false; end if;
  update public.rate_limits set count = count + 1 where key = p_key;
  return true;
end $$;
revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;

-- Public read of a published site (the only way anonymous visitors can read site data)
create function public.get_published_site(p_subdomain text)
returns table (id uuid, doc jsonb) language sql stable security definer set search_path = '' as $$
  select s.id, s.published_json from public.sites s
  where s.kind = 'builder' and s.subdomain = p_subdomain and s.published_json is not null;
$$;
revoke all on function public.get_published_site(text) from public;
grant execute on function public.get_published_site(text) to anon, authenticated;

-- Public contact-form submission
create function public.submit_message(p_site_id uuid, p_page text, p_name text, p_email text, p_message text, p_client text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if char_length(coalesce(p_name,'')) not between 1 and 120
     or char_length(coalesce(p_email,'')) not between 3 and 200 or position('@' in p_email) = 0
     or char_length(coalesce(p_message,'')) not between 1 and 4000 then
    return 'invalid';
  end if;
  if not exists (select 1 from public.sites where id = p_site_id and kind = 'builder' and published_json is not null) then
    return 'not_found';
  end if;
  if not public.rate_limit_hit('site:' || p_site_id::text, 60, 600)
     or not public.rate_limit_hit('client:' || left(coalesce(p_client,'?'), 64) || ':' || p_site_id::text, 5, 600) then
    return 'rate_limited';
  end if;
  insert into public.submissions (site_id, page, name, email, message)
  values (p_site_id, left(regexp_replace(coalesce(p_page,''), '[^a-z0-9-]', '', 'g'), 40), p_name, p_email, p_message);
  return 'ok';
end $$;
revoke all on function public.submit_message(uuid, text, text, text, text, text) from public;
grant execute on function public.submit_message(uuid, text, text, text, text, text) to anon, authenticated;
