alter table public.sites add column custom_domain text unique
  check (custom_domain ~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$' and char_length(custom_domain) <= 253 and custom_domain !~ '^www\.');

create function public.site_for_domain(p_host text) returns text language sql stable security definer set search_path = '' as $$
  select s.subdomain from public.sites s where s.kind = 'builder' and s.published_json is not null
    and s.custom_domain = regexp_replace(lower(p_host), '^www\.', ''); $$;
revoke all on function public.site_for_domain(text) from public;
grant execute on function public.site_for_domain(text) to anon, authenticated;
