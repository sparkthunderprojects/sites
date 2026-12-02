import { loadArticles, loadSite } from '@/lib/public-site';
import { absolute, siteBase, xmlEscape } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const site = await loadSite(subdomain);
  if (!site) return new Response('Not found', { status: 404 });
  const { base, origin } = await siteBase(subdomain);
  const items = (await loadArticles(subdomain)).slice(0, 50);
  const desc = site.doc.pages.find((p) => p.slug === '')?.description || `Latest from ${site.doc.brand.name}`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${xmlEscape(site.doc.brand.name)}</title><link>${xmlEscape(base || origin)}</link><description>${xmlEscape(desc)}</description>
<atom:link href="${xmlEscape(base)}/rss.xml" rel="self" type="application/rss+xml"/>
${items
  .map(
    (a) => `<item><title>${xmlEscape(a.title)}</title><link>${xmlEscape(`${base}/${a.category_slug}/${a.slug}`)}</link><guid isPermaLink="true">${xmlEscape(`${base}/${a.category_slug}/${a.slug}`)}</guid><pubDate>${new Date(a.published_at).toUTCString()}</pubDate><category>${xmlEscape(a.category_name)}</category><description>${xmlEscape(a.excerpt)}</description>${a.cover_url ? `<enclosure url="${xmlEscape(absolute(a.cover_url, origin))}" type="image/jpeg" length="0"/>` : ''}</item>`,
  )
  .join('\n')}
</channel></rss>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
