import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { DashboardHeader } from '@/components/app/dashboard-header';
import { ArticleForm } from '@/components/articles/article-form';
import type { ArticleInput } from '@/app/article-actions';
import { faqsToText } from '@/lib/articles';
import { getUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { rootDomain } from '@/lib/supabase/config';
import { siteUrl } from '@/lib/site-url';
import { mediaConfig } from '@/lib/media-config';

export const metadata: Metadata = { title: 'Edit article' };

export default async function ArticleEditPage({ params }: { params: Promise<{ id: string; articleId: string }> }) {
  const { id, articleId } = await params;
  const user = await getUser();
  if (!user) redirect('/login');
  const supabase = await createClient();
  const { data: site } = await supabase.from('sites').select('id, name, subdomain, custom_domain, published_at').eq('id', id).eq('kind', 'builder').maybeSingle();
  if (!site) notFound();
  const { data: cats } = await supabase.from('site_categories').select('name').eq('site_id', id).order('name');

  let initial: ArticleInput = {
    title: '', slug: '', category: '', excerpt: '', body: '', coverUrl: '', coverAlt: '', authorName: '', authorBio: '',
    tags: '', faqs: '', seoTitle: '', seoDescription: '', canonicalUrl: '', noIndex: false, status: 'draft',
  };
  const isNew = articleId === 'new';
  if (!isNew) {
    const { data: a } = await supabase.from('site_articles').select('*, site_categories(name)').eq('id', articleId).eq('site_id', id).maybeSingle();
    if (!a) notFound();
    initial = {
      title: a.title, slug: a.slug, category: (a.site_categories as { name: string } | null)?.name ?? '', excerpt: a.excerpt, body: a.body,
      coverUrl: a.cover_url, coverAlt: a.cover_alt, authorName: a.author_name, authorBio: a.author_bio, tags: (a.tags as string[]).join(', '),
      faqs: faqsToText(a.faqs as { q: string; a: string }[]), seoTitle: a.seo_title, seoDescription: a.seo_description, canonicalUrl: a.canonical_url ?? '', noIndex: !!a.no_index, status: a.status as 'draft' | 'published',
    };
  }
  const media = await mediaConfig(user.id);
  const root = await rootDomain();
  const liveBase = site.published_at && site.subdomain ? (site.custom_domain ? `https://${site.custom_domain}` : siteUrl(site.subdomain, root)) : '';

  return (
    <>
      <DashboardHeader email={user.email} />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <Link href={`/dashboard/${id}/articles`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> All articles</Link>
        <h1 className="mb-8 mt-4 text-3xl font-semibold">{isNew ? 'New article' : 'Edit article'}</h1>
        <ArticleForm siteId={id} articleId={isNew ? null : articleId} initial={initial} categories={(cats ?? []).map((c) => c.name)} liveBase={liveBase} media={media} />
      </main>
    </>
  );
}
