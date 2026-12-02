import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Editor } from '@/components/editor/editor';
import { getUser } from '@/lib/auth';
import { getDb, getEnv } from '@/lib/db';
import { parseDoc } from '@/lib/doc';

export const metadata: Metadata = { title: 'Editor' };

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = (await getUser())!;
  const db = await getDb();
  const env = await getEnv();
  const site = await db
    .prepare(
      `SELECT id, subdomain, draft_json, published_at,
              (SELECT COUNT(*) FROM submissions WHERE site_id = sites.id) AS inbox
       FROM sites WHERE id = ? AND user_id = ?`,
    )
    .bind(id, user.id)
    .first<{ id: string; subdomain: string; draft_json: string; published_at: number | null; inbox: number }>();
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
      publishedAt={site.published_at}
      rootDomain={env.ROOT_DOMAIN ?? ''}
      inbox={site.inbox}
    />
  );
}
