create function public.my_site_message_counts()
returns table (site_id uuid, n bigint) language sql stable security invoker set search_path = '' as $$
  select s.site_id, count(*) from public.submissions s group by s.site_id;
$$;
revoke all on function public.my_site_message_counts() from public, anon;
grant execute on function public.my_site_message_counts() to authenticated;
