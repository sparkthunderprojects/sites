create table public.site_categories (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  name text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 400),
  sort integer not null default 0,
  unique (site_id, slug)
);

create table public.site_articles (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  category_id uuid not null references public.site_categories (id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  title text not null check (char_length(title) between 1 and 160),
  excerpt text not null default '' check (char_length(excerpt) <= 400),
  body text not null default '' check (char_length(body) <= 200000),
  cover_url text not null default '' check (char_length(cover_url) <= 500),
  cover_alt text not null default '' check (char_length(cover_alt) <= 200),
  author_name text not null default '' check (char_length(author_name) <= 80),
  author_bio text not null default '' check (char_length(author_bio) <= 400),
  tags text[] not null default '{}' check (cardinality(tags) <= 12),
  faqs jsonb not null default '[]' check (jsonb_typeof(faqs) = 'array' and jsonb_array_length(faqs) <= 20),
  seo_title text not null default '' check (char_length(seo_title) <= 120),
  seo_description text not null default '' check (char_length(seo_description) <= 200),
  read_minutes integer not null default 1 check (read_minutes between 1 and 120),
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site_id, category_id, slug)
);
create index site_articles_site_idx on public.site_articles (site_id, status, published_at desc);

create table public.site_redirects (
  site_id uuid not null references public.sites (id) on delete cascade,
  from_path text not null check (from_path ~ '^/[a-z0-9/-]+$' and char_length(from_path) <= 200),
  to_path text not null check (to_path ~ '^/[a-z0-9/-]*$' and char_length(to_path) <= 200),
  primary key (site_id, from_path)
);

create trigger site_articles_touch before update on public.site_articles
  for each row execute function public.touch_updated_at();

-- Keep old URLs alive when an article moves (slug or category change).
create function public.article_redirect_on_move() returns trigger
language plpgsql security definer set search_path = '' as $$
declare old_cat text; new_cat text; old_p text; new_p text;
begin
  if new.status = 'published' and old.status = 'published' and (new.slug <> old.slug or new.category_id <> old.category_id) then
    select slug into old_cat from public.site_categories where id = old.category_id;
    select slug into new_cat from public.site_categories where id = new.category_id;
    old_p := '/' || old_cat || '/' || old.slug;
    new_p := '/' || new_cat || '/' || new.slug;
    insert into public.site_redirects (site_id, from_path, to_path) values (new.site_id, old_p, new_p)
      on conflict (site_id, from_path) do update set to_path = excluded.to_path;
    delete from public.site_redirects where site_id = new.site_id and from_path = new_p;
  end if;
  return new;
end $$;
revoke all on function public.article_redirect_on_move() from public, anon, authenticated;
create trigger site_articles_move after update on public.site_articles
  for each row execute function public.article_redirect_on_move();

alter table public.site_categories enable row level security;
alter table public.site_articles enable row level security;
alter table public.site_redirects enable row level security;

create policy cats_all_own on public.site_categories for all to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = (select auth.uid())))
  with check (exists (select 1 from public.sites s where s.id = site_id and s.user_id = (select auth.uid())));
create policy articles_all_own on public.site_articles for all to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = (select auth.uid())))
  with check (exists (select 1 from public.sites s where s.id = site_id and s.user_id = (select auth.uid())));
create policy redirects_select_own on public.site_redirects for select to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = (select auth.uid())));

create function public.public_site_articles(p_subdomain text)
returns table (category_slug text, category_name text, category_description text, slug text, title text, excerpt text,
  cover_url text, cover_alt text, author_name text, tags text[], read_minutes integer, published_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.slug, c.name, c.description, a.slug, a.title, a.excerpt, a.cover_url, a.cover_alt, a.author_name, a.tags,
         a.read_minutes, a.published_at, a.updated_at
  from public.sites s
  join public.site_articles a on a.site_id = s.id and a.status = 'published' and a.published_at <= now()
  join public.site_categories c on c.id = a.category_id
  where s.kind = 'builder' and s.subdomain = p_subdomain and s.published_json is not null
  order by a.published_at desc
  limit 1000;
$$;
revoke all on function public.public_site_articles(text) from public;
grant execute on function public.public_site_articles(text) to anon, authenticated;

create function public.public_article(p_subdomain text, p_category text, p_slug text)
returns table (category_slug text, category_name text, slug text, title text, excerpt text, body text, cover_url text,
  cover_alt text, author_name text, author_bio text, tags text[], faqs jsonb, seo_title text, seo_description text,
  read_minutes integer, published_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.slug, c.name, a.slug, a.title, a.excerpt, a.body, a.cover_url, a.cover_alt, a.author_name, a.author_bio, a.tags,
         a.faqs, a.seo_title, a.seo_description, a.read_minutes, a.published_at, a.updated_at
  from public.sites s
  join public.site_categories c on c.site_id = s.id and c.slug = p_category
  join public.site_articles a on a.category_id = c.id and a.slug = p_slug and a.status = 'published' and a.published_at <= now()
  where s.kind = 'builder' and s.subdomain = p_subdomain and s.published_json is not null;
$$;
revoke all on function public.public_article(text, text, text) from public;
grant execute on function public.public_article(text, text, text) to anon, authenticated;

create function public.public_redirect(p_subdomain text, p_path text)
returns text language sql stable security definer set search_path = '' as $$
  select r.to_path from public.sites s join public.site_redirects r on r.site_id = s.id
  where s.subdomain = p_subdomain and s.published_json is not null and r.from_path = p_path;
$$;
revoke all on function public.public_redirect(text, text) from public;
grant execute on function public.public_redirect(text, text) to anon, authenticated;
