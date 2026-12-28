import { coverSrc } from '@/lib/articles';
import { loadArticles, loadSite } from '@/lib/public-site';
import { absolute, siteBase, xmlEscape } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const site = await loadSite(subdomain);
  if (!site) return new Response('Not found', { status: 404 });
  const { base } = await siteBase(subdomain);
  const all = await loadArticles(subdomain);
  const articles = all.filter((a) => !a.no_index);
  const siteMod = site.publishedAt ? new Date(site.publishedAt).toISOString() : undefined;
  const urls: { loc: string; lastmod?: string; images?: { loc: string; title: string }[] }[] = site.doc.seo?.noindex
    ? []
    : site.doc.pages.map((p) => ({ loc: `${base}${p.slug ? `/${p.slug}` : ''}` || base, lastmod: siteMod }));
  if (!site.doc.seo?.noindex) {
    const cats = new Map<string, string>();
    for (const a of articles) if (!cats.has(a.category_slug) || a.updated_at > cats.get(a.category_slug)!) cats.set(a.category_slug, a.updated_at);
    // A category can share its address with a page (e.g. /slayers); list it once, with the newer date.
    for (const [slug, lastmod] of cats) {
      const same = urls.find((u) => u.loc === `${base}/${slug}`);
      if (!same) urls.push({ loc: `${base}/${slug}`, lastmod });
      else if (!same.lastmod || Date.parse(lastmod) > Date.parse(same.lastmod)) same.lastmod = lastmod;
    }
    for (const a of articles) {
      const img = coverSrc(a.cover_url);
      urls.push({ loc: `${base}/${a.category_slug}/${a.slug}`, lastmod: a.updated_at, images: img ? [{ loc: absolute(img, base), title: a.cover_alt || a.title }] : undefined });
    }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls
    .map((u) => `  <url><loc>${xmlEscape(u.loc)}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString()}</lastmod>` : ''}${(u.images ?? [])
      .map((i) => `<image:image><image:loc>${xmlEscape(i.loc)}</image:loc><image:title>${xmlEscape(i.title)}</image:title></image:image>`).join('')}</url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
