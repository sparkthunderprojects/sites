import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Editor } from '@/components/editor/editor';
import { getUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { rootDomain } from '@/lib/supabase/config';
import type { ArticleCard } from '@/lib/articles';
import { parseDoc } from '@/lib/doc';

export const metadata: Metadata = { title: 'Editor' };

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await getUser();
  const supabase = await createClient();
  const root = await rootDomain();
  const { data: site } = await supabase
    .from('sites')
    .select('id, subdomain, draft_json, published_at, custom_domain')
    .eq('id', id)
    .eq('kind', 'builder')
    .maybeSingle();
  const { count: inbox } = await supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('site_id', id);
  if (!site) notFound();
  const { data: arts } = await supabase
    .from('site_articles')
    .select('slug, title, excerpt, cover_url, cover_alt, author_name, tags, read_minutes, published_at, updated_at, site_categories(slug, name, description)')
    .eq('site_id', id)
    .order('updated_at', { ascending: false })
    .limit(30);
  const articles = ((arts ?? []) as unknown as (Record<string, unknown> & { site_categories: { slug: string; name: string; description: string } | null; published_at: string | null; updated_at: string })[]).map((a) => ({
    ...a,
    category_slug: a.site_categories?.slug ?? '',
    category_name: a.site_categories?.name ?? '',
    published_at: a.published_at ?? a.updated_at,
  })) as unknown as ArticleCard[];
  const doc = parseDoc(site.draft_json);
  if (!doc) {
    return (
      <main className="grid min-h-screen place-items-center p-8 text-center">
        <p>This site&apos;s data could not be read. Please contact support.</p>
      </main>
    );
  }
  return (
    <Editor
      siteId={site.id}
      initialDoc={doc}
      subdomain={site.subdomain}
      publishedAt={site.published_at ? new Date(site.published_at).getTime() : null}
      rootDomain={root}
      inbox={inbox ?? 0}
      articles={articles}
      customDomain={site.custom_domain ?? ''}
    />
  );
}
