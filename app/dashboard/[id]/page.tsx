import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Editor } from '@/components/editor/editor';
import { getUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { rootDomain } from '@/lib/supabase/config';
import { parseDoc } from '@/lib/doc';

export const metadata: Metadata = { title: 'Editor' };

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await getUser();
  const supabase = await createClient();
  const root = await rootDomain();
  const { data: site } = await supabase
    .from('sites')
    .select('id, subdomain, draft_json, published_at')
    .eq('id', id)
    .eq('kind', 'builder')
    .maybeSingle();
  const { count: inbox } = await supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('site_id', id);
  if (!site) notFound();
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
    />
  );
}
