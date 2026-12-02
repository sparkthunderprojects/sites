import { loadArticles, loadSite } from '@/lib/public-site';
import { siteBase, xmlEscape } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const site = await loadSite(subdomain);
  if (!site) return new Response('Not found', { status: 404 });
  const { base } = await siteBase(subdomain);
  const articles = await loadArticles(subdomain);
  const urls: { loc: string; lastmod?: string }[] = site.doc.pages.map((p) => ({ loc: `${base}${p.slug ? `/${p.slug}` : ''}` || base }));
  const cats = new Map<string, string>();
  for (const a of articles) if (!cats.has(a.category_slug) || a.updated_at > cats.get(a.category_slug)!) cats.set(a.category_slug, a.updated_at);
  for (const [slug, lastmod] of cats) urls.push({ loc: `${base}/${slug}`, lastmod });
  for (const a of articles) urls.push({ loc: `${base}/${a.category_slug}/${a.slug}`, lastmod: a.updated_at });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${xmlEscape(u.loc)}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString()}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
