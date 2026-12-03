import { cache } from 'react';
import { createAnonClient } from '@/lib/supabase/server';
import { parseDoc, type SiteDoc } from '@/lib/doc';
import type { ArticleCard, ArticleFull } from '@/lib/articles';

export const loadSite = cache(async (subdomain: string): Promise<{ id: string; doc: SiteDoc; publishedAt: string } | null> => {
  const supabase = await createAnonClient();
  const { data } = await supabase.rpc('get_published_site', { p_subdomain: subdomain });
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return null;
  const doc = parseDoc(row.doc);
  return doc ? { id: row.id, doc, publishedAt: row.published_at } : null;
});

export const loadArticles = cache(async (subdomain: string): Promise<ArticleCard[]> => {
  const supabase = await createAnonClient();
  const { data } = await supabase.rpc('public_site_articles', { p_subdomain: subdomain });
  return (data ?? []) as ArticleCard[];
});

export const loadArticle = cache(async (subdomain: string, category: string, slug: string): Promise<ArticleFull | null> => {
  const supabase = await createAnonClient();
  const { data } = await supabase.rpc('public_article', { p_subdomain: subdomain, p_category: category, p_slug: slug });
  const row = Array.isArray(data) ? data[0] : null;
  return row ? (row as ArticleFull) : null;
});

export async function loadRedirect(subdomain: string, path: string): Promise<string | null> {
  const supabase = await createAnonClient();
  const { data } = await supabase.rpc('public_redirect', { p_subdomain: subdomain, p_path: path });
  return typeof data === 'string' ? data : null;
}
