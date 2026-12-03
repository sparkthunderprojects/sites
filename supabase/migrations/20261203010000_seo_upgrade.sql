-- SEO upgrade: per-article canonical + noindex, and richer public RPCs (author bio, noindex, site published date).
alter table public.site_articles
  add column canonical_url text not null default '' check (char_length(canonical_url) <= 500 and (canonical_url = '' or canonical_url ~* '^https://[^\s]+$')),
  add column no_index boolean not null default false;

drop function public.public_site_articles(text);
create function public.public_site_articles(p_subdomain text)
returns table (category_slug text, category_name text, category_description text, slug text, title text, excerpt text,
  cover_url text, cover_alt text, author_name text, author_bio text, tags text[], read_minutes integer,
  published_at timestamptz, updated_at timestamptz, no_index boolean)
language sql stable security definer set search_path = '' as $$
  select c.slug, c.name, c.description, a.slug, a.title, a.excerpt, a.cover_url, a.cover_alt, a.author_name, a.author_bio, a.tags,
         a.read_minutes, a.published_at, a.updated_at, a.no_index
  from public.sites s
  join public.site_articles a on a.site_id = s.id and a.status = 'published' and a.published_at <= now()
  join public.site_categories c on c.id = a.category_id
  where s.kind = 'builder' and s.subdomain = p_subdomain and s.published_json is not null
  order by a.published_at desc
  limit 1000;
$$;
revoke all on function public.public_site_articles(text) from public;
grant execute on function public.public_site_articles(text) to anon, authenticated;

drop function public.public_article(text, text, text);
create function public.public_article(p_subdomain text, p_category text, p_slug text)
returns table (category_slug text, category_name text, slug text, title text, excerpt text, body text, cover_url text,
  cover_alt text, author_name text, author_bio text, tags text[], faqs jsonb, seo_title text, seo_description text,
  read_minutes integer, published_at timestamptz, updated_at timestamptz, canonical_url text, no_index boolean)
language sql stable security definer set search_path = '' as $$
  select c.slug, c.name, a.slug, a.title, a.excerpt, a.body, a.cover_url, a.cover_alt, a.author_name, a.author_bio, a.tags,
         a.faqs, a.seo_title, a.seo_description, a.read_minutes, a.published_at, a.updated_at, a.canonical_url, a.no_index
  from public.sites s
  join public.site_categories c on c.site_id = s.id and c.slug = p_category
  join public.site_articles a on a.category_id = c.id and a.slug = p_slug and a.status = 'published' and a.published_at <= now()
  where s.kind = 'builder' and s.subdomain = p_subdomain and s.published_json is not null;
$$;
revoke all on function public.public_article(text, text, text) from public;
grant execute on function public.public_article(text, text, text) to anon, authenticated;

drop function public.get_published_site(text);
create function public.get_published_site(p_subdomain text)
returns table (id uuid, doc jsonb, published_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.id, s.published_json, s.published_at from public.sites s
  where s.kind = 'builder' and s.subdomain = p_subdomain and s.published_json is not null;
$$;
revoke all on function public.get_published_site(text) from public;
grant execute on function public.get_published_site(text) to anon, authenticated;
