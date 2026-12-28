'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getUser } from '@/lib/auth';
import { parseFaqs, parseTags, readingMinutes, slugifyArticle } from '@/lib/articles';
import { safeImage } from '@/lib/doc';

export type ArticleResult = { ok: true; id: string; slug: string; categorySlug: string } | { ok: false; error: string };

const input = z.object({
  title: z.string().trim().min(1, 'Add a title.').max(160, 'Title is too long (160 max).'),
  slug: z.string().trim().max(100),
  category: z.string().trim().min(1, 'Choose or type a category.').max(60),
  excerpt: z.string().trim().max(400, 'Excerpt is too long (400 max).'),
  body: z.string().max(200000),
  coverUrl: z.string().trim().max(500),
  coverAlt: z.string().trim().max(200),
  authorName: z.string().trim().max(80),
  authorBio: z.string().trim().max(400),
  tags: z.string().max(600),
  faqs: z.string().max(12000),
  seoTitle: z.string().trim().max(120),
  seoDescription: z.string().trim().max(200, 'Meta description is too long (200 max).'),
  canonicalUrl: z.string().trim().max(500).refine((u) => u === '' || /^https:\/\/[^\s]+$/.test(u), 'Canonical URL must start with https://'),
  noIndex: z.boolean(),
  status: z.enum(['draft', 'published']),
});
export type ArticleInput = z.infer<typeof input>;

export async function saveArticle(siteId: string, articleId: string | null, raw: ArticleInput): Promise<ArticleResult> {
  if (!(await getUser())) return { ok: false, error: 'Please log in again.' };
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const supabase = await createClient();

  const { data: site } = await supabase.from('sites').select('id, draft_json').eq('id', siteId).eq('kind', 'builder').maybeSingle();
  if (!site) return { ok: false, error: 'Site not found.' };

  const catSlug = slugifyArticle(v.category);
  if (!catSlug) return { ok: false, error: 'Category needs letters or numbers.' };
  const pageSlugs: string[] = ((site.draft_json as { pages?: { slug: string }[] } | null)?.pages ?? []).map((p) => p.slug);
  if (pageSlugs.includes(catSlug)) return { ok: false, error: `"${catSlug}" is already a page address. Pick a different category name.` };

  let { data: cat } = await supabase.from('site_categories').select('id, slug').eq('site_id', siteId).eq('slug', catSlug).maybeSingle();
  if (!cat) {
    const created = await supabase.from('site_categories').insert({ site_id: siteId, slug: catSlug, name: v.category }).select('id, slug').single();
    if (created.error || !created.data) return { ok: false, error: 'Could not create the category.' };
    cat = created.data;
  }

  const slug = slugifyArticle(v.slug || v.title);
  if (!slug) return { ok: false, error: 'The address needs letters or numbers.' };
  const cover = v.coverUrl ? safeImage(v.coverUrl) : '';
  if (v.coverUrl && !cover) return { ok: false, error: 'The cover image must be an https:// address.' };
  if (v.status === 'published' && !v.body.trim()) return { ok: false, error: 'Write something before publishing.' };

  const row = {
    site_id: siteId,
    category_id: cat.id,
    slug,
    title: v.title,
    excerpt: v.excerpt,
    body: v.body,
    cover_url: cover,
    cover_alt: v.coverAlt,
    author_name: v.authorName,
    author_bio: v.authorBio,
    tags: parseTags(v.tags),
    faqs: parseFaqs(v.faqs),
    seo_title: v.seoTitle,
    seo_description: v.seoDescription,
    canonical_url: v.canonicalUrl,
    no_index: v.noIndex,
    read_minutes: readingMinutes(v.body),
    status: v.status,
  };

  if (!articleId) {
    const { data, error } = await supabase
      .from('site_articles')
      .insert({ ...row, published_at: v.status === 'published' ? new Date().toISOString() : null })
      .select('id')
      .single();
    if (error?.code === '23505') return { ok: false, error: 'Another article in this category already uses that address.' };
    if (error || !data) return { ok: false, error: 'Could not save the article.' };
    return { ok: true, id: data.id, slug, categorySlug: catSlug };
  }

  const { data: existing } = await supabase.from('site_articles').select('published_at').eq('id', articleId).eq('site_id', siteId).maybeSingle();
  if (!existing) return { ok: false, error: 'Article not found.' };
  const published_at = v.status === 'published' ? existing.published_at ?? new Date().toISOString() : existing.published_at;
  const { error } = await supabase.from('site_articles').update({ ...row, published_at }).eq('id', articleId).eq('site_id', siteId);
  if (error?.code === '23505') return { ok: false, error: 'Another article in this category already uses that address.' };
  if (error) return { ok: false, error: 'Could not save the article.' };
  return { ok: true, id: articleId, slug, categorySlug: catSlug };
}

export async function deleteArticle(siteId: string, articleId: string): Promise<{ ok: boolean }> {
  if (!(await getUser())) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from('site_articles').delete().eq('id', articleId).eq('site_id', siteId);
  return { ok: !error };
}

/** Fetches a Google Doc that is shared as "Anyone with the link". The request can only be for a docs.google.com document. */
export async function fetchGoogleDoc(link: string): Promise<{ ok: true; html: string } | { ok: false; error: string }> {
  if (!(await getUser())) return { ok: false, error: 'Please log in again.' };
  const id = String(link).match(/^https:\/\/docs\.google\.com\/document\/(?:u\/\d\/)?d\/([A-Za-z0-9_-]{20,})/)?.[1];
  if (!id) return { ok: false, error: 'Paste a Google Docs link (https://docs.google.com/document/d/…).' };
  const res = await fetch(`https://docs.google.com/document/d/${id}/export?format=html`, { cache: 'no-store' }).catch(() => null);
  if (!res?.ok || !(res.headers.get('content-type') ?? '').includes('text/html') || new URL(res.url || 'https://docs.google.com').hostname.startsWith('accounts.')) {
    return { ok: false, error: 'Could not open that document. In Google Docs choose Share, then "Anyone with the link".' };
  }
  const html = await res.text();
  if (html.length > 4_000_000) return { ok: false, error: 'That document is too large. Download it as Word and upload the file.' };
  return { ok: true, html };
}
