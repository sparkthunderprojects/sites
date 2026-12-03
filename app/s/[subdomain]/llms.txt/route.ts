import { loadArticles, loadSite } from '@/lib/public-site';
import { siteBase } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const site = await loadSite(subdomain);
  if (!site || site.doc.seo?.noindex) return new Response('Not found', { status: 404 });
  const { base } = await siteBase(subdomain);
  const articles = (await loadArticles(subdomain)).filter((a) => !a.no_index);
  const home = site.doc.pages.find((p) => p.slug === '');
  const summary = site.doc.seo?.tagline || home?.description || '';
  const lines = [`# ${site.doc.brand.name}`, '', ...(summary ? [`> ${summary}`, ''] : []), '## Pages', ''];
  for (const p of site.doc.pages) lines.push(`- [${p.title}](${base}${p.slug ? `/${p.slug}` : ''})${p.description ? `: ${p.description}` : ''}`);
  const cats = new Map<string, typeof articles>();
  for (const a of articles) cats.set(a.category_name, [...(cats.get(a.category_name) ?? []), a]);
  for (const [name, items] of cats) {
    lines.push('', `## ${name}`, '');
    for (const a of items.slice(0, 100)) lines.push(`- [${a.title}](${base}/${a.category_slug}/${a.slug})${a.excerpt ? `: ${a.excerpt.replace(/\s+/g, ' ')}` : ''}`);
  }
  return new Response(lines.join('\n') + '\n', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=900' } });
}
