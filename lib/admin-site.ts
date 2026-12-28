import { notFound, redirect } from 'next/navigation';
import { getUser } from './auth';
import { createClient } from './supabase/server';
import { rootDomain } from './supabase/config';
import { siteUrl } from './site-url';

/** The signed-in owner's site for an admin screen. Row level security makes sure it is theirs. */
export async function adminSite(id: string) {
  const user = await getUser();
  if (!user) redirect('/login');
  const supabase = await createClient();
  const { data: site } = await supabase
    .from('sites')
    .select('id, name, subdomain, custom_domain, draft_json, published_json, published_at')
    .eq('id', id).eq('kind', 'builder').maybeSingle();
  if (!site) notFound();
  const liveUrl = site.published_at ? (site.custom_domain ? `https://${site.custom_domain}` : siteUrl(site.subdomain, await rootDomain())) : '';
  return { user, site, supabase, liveUrl };
}
