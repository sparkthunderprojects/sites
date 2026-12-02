import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { SiteView } from '@/components/site/site-view';
import { getDb } from '@/lib/db';
import { findPage, parseDoc, type SiteDoc } from '@/lib/doc';
import { googleFontsHref } from '@/lib/themes';

export const dynamic = 'force-dynamic';

type Params = Promise<{ subdomain: string; slug?: string[] }>;

async function load(subdomain: string): Promise<{ id: string; doc: SiteDoc } | null> {
  const db = await getDb();
  const row = await db
    .prepare('SELECT id, published_json FROM sites WHERE subdomain = ? AND published_json IS NOT NULL')
    .bind(subdomain)
    .first<{ id: string; published_json: string }>();
  if (!row) return null;
  const doc = parseDoc(row.published_json);
  return doc ? { id: row.id, doc } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { subdomain, slug } = await params;
  const site = await load(subdomain);
  const page = site && slug && slug.length <= 1 ? findPage(site.doc, slug[0] ?? '') : undefined;
  if (!site || !page) return { title: 'Not found', robots: { index: false } };
  const title = page.slug === '' ? site.doc.brand.name : `${page.title} · ${site.doc.brand.name}`;
  const description = page.description || undefined;
  return { title, description, openGraph: { title, description, siteName: site.doc.brand.name, type: 'website' } };
}

export default async function PublishedPage({ params }: { params: Params }) {
  const { subdomain, slug } = await params;
  if (slug && slug.length > 1) notFound();
  const site = await load(subdomain);
  if (!site) notFound();
  const page = findPage(site.doc, slug?.[0] ?? '');
  if (!page) notFound();

  const h = await headers();
  const basePath = h.get('x-sparksite-mode') === 'host' ? '' : `/s/${subdomain}`;

  return (
    <>
      <link rel="stylesheet" href={googleFontsHref(site.doc.theme)} precedence="default" />
      <SiteView doc={site.doc} page={page} siteId={site.id} basePath={basePath} />
    </>
  );
}
