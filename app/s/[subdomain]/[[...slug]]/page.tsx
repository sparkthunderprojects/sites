import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { SiteView } from '@/components/site/site-view';
import { Markdown } from '@/lib/markdown';
import { articleHref, coverSrc, type ArticleCard } from '@/lib/articles';
import { findPage, safeImage, type Page } from '@/lib/doc';
import { loadArticle, loadArticles, loadRedirect, loadSite } from '@/lib/public-site';
import { absolute, JsonLd, siteBase } from '@/lib/seo';
import { googleFontsHref } from '@/lib/themes';

export const dynamic = 'force-dynamic';

type Params = Promise<{ subdomain: string; slug?: string[] }>;

const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

type Resolved =
  | { kind: 'page'; page: Page }
  | { kind: 'category'; slug: string; name: string; description: string; items: ArticleCard[] }
  | { kind: 'article'; category: string; slug: string };

async function resolve(subdomain: string, slug: string[] = []): Promise<Resolved | { redirect: string } | null> {
  const site = await loadSite(subdomain);
  if (!site) return null;
  if (slug.length === 0 || slug.length === 1) {
    const page = findPage(site.doc, slug[0] ?? '');
    if (page) return { kind: 'page', page };
    const items = (await loadArticles(subdomain)).filter((a) => a.category_slug === slug[0]);
    if (items.length) return { kind: 'category', slug: slug[0], name: items[0].category_name, description: items[0].category_description ?? '', items };
  }
  if (slug.length === 2) return { kind: 'article', category: slug[0], slug: slug[1] };
  const moved = await loadRedirect(subdomain, `/${slug.join('/')}`);
  return moved ? { redirect: moved } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { subdomain, slug = [] } = await params;
  const site = await loadSite(subdomain);
  if (!site) return { title: 'Not found', robots: { index: false } };
  const { base } = await siteBase(subdomain);
  const brand = site.doc.brand.name;
  const logo = safeImage(site.doc.brand.logoUrl);
  const icons = logo ? { icon: logo } : undefined;
  const r = await resolve(subdomain, slug);
  if (!r || 'redirect' in r) return { title: 'Not found', robots: { index: false } };

  if (r.kind === 'page') {
    const title = r.page.slug === '' ? brand : `${r.page.title} · ${brand}`;
    const description = r.page.description || undefined;
    const url = `${base}${r.page.slug ? `/${r.page.slug}` : ''}` || base;
    return {
      title: { absolute: title }, description, icons, alternates: { canonical: url, types: { 'application/rss+xml': `${base}/rss.xml` } },
      openGraph: { title, description, siteName: brand, type: 'website', url, images: logo ? [absolute(logo, base)] : undefined },
      twitter: { card: 'summary', title, description },
    };
  }
  if (r.kind === 'category') {
    const title = `${r.name} · ${brand}`;
    const description = r.description || `${r.name} articles from ${brand}.`;
    const url = `${base}/${r.slug}`;
    return { title: { absolute: title }, description, icons, alternates: { canonical: url }, openGraph: { title, description, siteName: brand, type: 'website', url } };
  }
  const a = await loadArticle(subdomain, r.category, r.slug);
  if (!a) return { title: 'Not found', robots: { index: false } };
  const title = `${a.seo_title || a.title} · ${brand}`;
  const description = a.seo_description || a.excerpt || undefined;
  const url = `${base}/${a.category_slug}/${a.slug}`;
  const img = coverSrc(a.cover_url);
  return {
    title: { absolute: title }, description, icons, authors: a.author_name ? [{ name: a.author_name }] : undefined,
    keywords: a.tags.length ? a.tags : undefined,
    alternates: { canonical: url },
    openGraph: {
      title: a.seo_title || a.title, description, siteName: brand, type: 'article', url,
      publishedTime: a.published_at, modifiedTime: a.updated_at, authors: a.author_name ? [a.author_name] : undefined, tags: a.tags,
      images: img ? [{ url: absolute(img, base), alt: a.cover_alt }] : undefined,
    },
    twitter: { card: img ? 'summary_large_image' : 'summary', title: a.seo_title || a.title, description, images: img ? [absolute(img, base)] : undefined },
  };
}

export default async function PublishedPage({ params }: { params: Params }) {
  const { subdomain, slug = [] } = await params;
  if (slug.length > 2) notFound();
  const site = await loadSite(subdomain);
  if (!site) notFound();
  const r = await resolve(subdomain, slug);
  const { basePath, base } = await siteBase(subdomain);
  if (!r) notFound();
  if ('redirect' in r) permanentRedirect(`${basePath}${r.redirect}`);

  const articles = await loadArticles(subdomain);
  const brand = site.doc.brand.name;
  const home = findPage(site.doc, '')!;
  const fonts = <link rel="stylesheet" href={googleFontsHref(site.doc.theme)} precedence="default" />;
  const crumbs = (items: { name: string; url: string }[]) => ({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
  });

  if (r.kind === 'page') {
    const isHome = r.page.slug === '';
    const hasH1 = r.page.sections.some((s) => s.type === 'hero');
    return (
      <>
        {fonts}
        {isHome ? (
          <JsonLd data={[
            { '@context': 'https://schema.org', '@type': 'WebSite', name: brand, url: base || '/' },
            { '@context': 'https://schema.org', '@type': 'Organization', name: brand, url: base || '/', ...(safeImage(site.doc.brand.logoUrl) ? { logo: absolute(safeImage(site.doc.brand.logoUrl), base) } : {}) },
          ]} />
        ) : null}
        {/* Every page needs exactly one h1; use a visually hidden one when no hero provides it. */}
        {!hasH1 ? <h1 className="sr-only">{r.page.title}</h1> : null}
        <SiteView doc={site.doc} page={r.page} siteId={site.id} basePath={basePath} articles={articles} />
      </>
    );
  }

  if (r.kind === 'category') {
    const content = (
      <div className="sp-section">
        <div className="sp-wrap">
          <nav className="sp-crumbs" aria-label="Breadcrumb"><a href={basePath || '/'}>Home</a> / {r.name}</nav>
          <h1 className="sp-h2" style={{ marginTop: '.5rem' }}>{r.name}</h1>
          {r.description ? <p className="sp-lede">{r.description}</p> : null}
          <div className="sp-articles" data-layout="grid">
            {r.items.map((a, i) => (
              <a className="sp-article-card" key={a.slug} href={articleHref(basePath, a)}>
                <div className="sp-media">{coverSrc(a.cover_url) ? <img src={coverSrc(a.cover_url)} alt={a.cover_alt} loading="lazy" /> : <div className="sp-ph" data-i={i} />}</div>
                <div className="sp-article-body">
                  <h2 style={{ fontFamily: 'var(--s-heading-font)', fontSize: '1.35rem', margin: '.35rem 0 .5rem' }}>{a.title}</h2>
                  {a.excerpt ? <p>{a.excerpt}</p> : null}
                  <span className="sp-meta">{[a.author_name, fmtDate(a.published_at), `${a.read_minutes} min read`].filter(Boolean).join(' · ')}</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    );
    return (
      <>
        {fonts}
        <JsonLd data={[
          crumbs([{ name: 'Home', url: base || '/' }, { name: r.name, url: `${base}/${r.slug}` }]),
          { '@context': 'https://schema.org', '@type': 'CollectionPage', name: r.name, url: `${base}/${r.slug}`, description: r.description || undefined,
            mainEntity: { '@type': 'ItemList', itemListElement: r.items.slice(0, 50).map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/${a.category_slug}/${a.slug}`, name: a.title })) } },
        ]} />
        <SiteView doc={site.doc} page={home} siteId={site.id} basePath={basePath} articles={articles} content={content} />
      </>
    );
  }

  const a = await loadArticle(subdomain, r.category, r.slug);
  if (!a) {
    const moved = await loadRedirect(subdomain, `/${r.category}/${r.slug}`);
    if (moved) permanentRedirect(`${basePath}${moved}`);
    notFound();
  }
  const url = `${base}/${a.category_slug}/${a.slug}`;
  const cover = coverSrc(a.cover_url);
  const related = articles.filter((x) => x.slug !== a.slug && (x.category_slug === a.category_slug || x.tags.some((t) => a.tags.includes(t)))).slice(0, 3);
  const content = (
    <article>
      <header className="sp-article-head">
        <nav className="sp-crumbs" aria-label="Breadcrumb">
          <a href={basePath || '/'}>Home</a> / <a href={`${basePath}/${a.category_slug}`}>{a.category_name}</a>
        </nav>
        <h1>{a.title}</h1>
        {a.excerpt ? <p className="sp-lede" style={{ margin: '0 auto' }}>{a.excerpt}</p> : null}
        <p className="sp-meta" style={{ marginTop: '1rem' }}>
          {[a.author_name && `By ${a.author_name}`, fmtDate(a.published_at), `${a.read_minutes} min read`].filter(Boolean).join(' · ')}
        </p>
      </header>
      {cover ? <div className="sp-cover"><img src={cover} alt={a.cover_alt} /></div> : null}
      <div className="sp-wrap"><div className="sp-prose"><Markdown source={a.body} basePath={basePath} /></div></div>
      {a.faqs.length ? (
        <div className="sp-wrap"><div className="sp-prose sp-faq-list">
          <h2>Frequently asked questions</h2>
          {a.faqs.map((f, i) => <details key={i}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </div></div>
      ) : null}
      {a.tags.length ? <div className="sp-tags sp-wrap">{a.tags.map((t) => <span key={t}>{t}</span>)}</div> : null}
      {a.author_name && a.author_bio ? (
        <div className="sp-wrap"><div className="sp-byline"><strong>{a.author_name}</strong><p className="sp-meta" style={{ marginTop: '.35rem' }}>{a.author_bio}</p></div></div>
      ) : null}
      {related.length ? (
        <div className="sp-section"><div className="sp-wrap">
          <h2 className="sp-h2">Keep reading</h2>
          <div className="sp-articles" data-layout="grid">
            {related.map((x, i) => (
              <a className="sp-article-card" key={x.slug} href={articleHref(basePath, x)}>
                <div className="sp-media">{coverSrc(x.cover_url) ? <img src={coverSrc(x.cover_url)} alt={x.cover_alt} loading="lazy" /> : <div className="sp-ph" data-i={i} />}</div>
                <div className="sp-article-body"><span className="sp-eyebrow">{x.category_name}</span><h3>{x.title}</h3></div>
              </a>
            ))}
          </div>
        </div></div>
      ) : null}
    </article>
  );
  return (
    <>
      {fonts}
      <JsonLd data={[
        crumbs([{ name: 'Home', url: base || '/' }, { name: a.category_name, url: `${base}/${a.category_slug}` }, { name: a.title, url }]),
        {
          '@context': 'https://schema.org', '@type': 'Article', headline: clip(a.title, 110), description: a.seo_description || a.excerpt || undefined,
          mainEntityOfPage: url, datePublished: a.published_at, dateModified: a.updated_at,
          image: cover ? [absolute(cover, base)] : undefined, keywords: a.tags.join(', ') || undefined,
          author: a.author_name ? { '@type': 'Person', name: a.author_name } : { '@type': 'Organization', name: brand },
          publisher: { '@type': 'Organization', name: brand },
        },
        ...(a.faqs.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: a.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : []),
      ]} />
      <SiteView doc={site.doc} page={home} siteId={site.id} basePath={basePath} articles={articles} content={content} />
    </>
  );
}
