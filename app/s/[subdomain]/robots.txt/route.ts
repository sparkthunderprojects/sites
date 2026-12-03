import { loadSite } from '@/lib/public-site';
import { siteBase } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const site = await loadSite(subdomain);
  if (!site) return new Response('Not found', { status: 404 });
  const { base } = await siteBase(subdomain);
  const body = site.doc.seo?.noindex
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`;
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
