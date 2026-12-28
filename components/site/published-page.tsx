import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { SiteView, Toned } from '@/components/site/site-view';
import { extractHeadings, Markdown } from '@/lib/markdown';
import { articleHref, coverSrc, slugifyArticle, type ArticleCard } from '@/lib/articles';
import { findPage, safeImage, type Page } from '@/lib/doc';
import { loadArticle, loadArticles, loadRedirect, loadSite } from '@/lib/public-site';
import { absolute, clip, graph, JsonLd, robotsMeta, siteBase, siteGraph, siteMetaExtras, socialImage } from '@/lib/seo';
import { googleFontsHref } from '@/lib/themes';

// Shared by the three route files under app/s/[subdomain]. A catch-all route would put "..." in the
// built script's URL, which the firewall on the platform domain blocks as a path traversal.
export type Params = Promise<{ subdomain: string; first?: string; second?: string }>;

const toSlug = (...parts: (string | undefined)[]) => parts.filter((p): p is string => !!p);

const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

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
  const { subdomain, first, second } = await params;
  const slug = toSlug(first, second);
  const site = await loadSite(subdomain);
  if (!site) return { title: 'Not found', robots: { index: false } };
  const { base, origin } = await siteBase(subdomain);
  const brand = site.doc.brand.name;
  const logo = safeImage(site.doc.brand.logoUrl);
  const icons = logo ? { icon: logo } : undefined;
  const r = await resolve(subdomain, slug);
  if (!r || 'redirect' in r) return { title: 'Not found', robots: { index: false } };

  const extras = siteMetaExtras(site.doc);
  const siteNoindex = !!site.doc.seo?.noindex;
  const common = { metadataBase: new URL(origin), icons, verification: extras.verification };
  const twitterBase = { site: extras.twitterSite, creator: extras.twitterSite };
  const rssAlt = { 'application/rss+xml': `${base}/rss.xml` };

  if (r.kind === 'page') {
    const isHome = r.page.slug === '';
    const title = r.page.seoTitle?.trim() || (isHome && site.doc.seo?.tagline ? `${brand} · ${site.doc.seo.tagline}` : isHome ? brand : `${r.page.title} · ${brand}`);
    const description = r.page.description || (isHome ? site.doc.seo?.tagline : undefined) || undefined;
    const url = `${base}${r.page.slug ? `/${r.page.slug}` : ''}` || base;
    const img = socialImage(site.doc);
    return {
      ...common, title: { absolute: title }, description, robots: robotsMeta(siteNoindex),
      alternates: { canonical: url, types: rssAlt },
      openGraph: { title, description, siteName: brand, type: 'website', url, locale: extras.locale, images: img ? [absolute(img, base)] : undefined },
      twitter: { ...twitterBase, card: img ? 'summary_large_image' : 'summary', title, description, images: img ? [absolute(img, base)] : undefined },
    };
  }
  if (r.kind === 'category') {
    const title = `${r.name} · ${brand}`;
    const description = r.description || `${r.name} articles from ${brand}.`;
    const url = `${base}/${r.slug}`;
    const img = socialImage(site.doc, r.items[0]?.cover_url ? coverSrc(r.items[0].cover_url) : undefined);
    return {
      ...common, title: { absolute: title }, description, robots: robotsMeta(siteNoindex), alternates: { canonical: url, types: rssAlt },
      openGraph: { title, description, siteName: brand, type: 'website', url, locale: extras.locale, images: img ? [absolute(img, base)] : undefined },
      twitter: { ...twitterBase, card: img ? 'summary_large_image' : 'summary', title, description, images: img ? [absolute(img, base)] : undefined },
    };
  }
  const a = await loadArticle(subdomain, r.category, r.slug);
  if (!a) return { title: 'Not found', robots: { index: false } };
  const title = `${a.seo_title || a.title} · ${brand}`;
  const description = a.seo_description || a.excerpt || undefined;
  const url = `${base}/${a.category_slug}/${a.slug}`;
  const img = socialImage(site.doc, coverSrc(a.cover_url) || undefined);
  return {
    ...common, title: { absolute: title }, description, authors: a.author_name ? [{ name: a.author_name }] : undefined,
    keywords: a.tags.length ? a.tags : undefined,
    robots: robotsMeta(siteNoindex || a.no_index),
    alternates: { canonical: a.canonical_url || url, types: rssAlt },
    openGraph: {
      title: a.seo_title || a.title, description, siteName: brand, type: 'article', url, locale: extras.locale,
      publishedTime: a.published_at, modifiedTime: a.updated_at, authors: a.author_name ? [a.author_name] : undefined, tags: a.tags, section: a.category_name,
      images: img ? [{ url: absolute(img, base), alt: a.cover_alt || a.title }] : undefined,
    },
    twitter: { ...twitterBase, card: img ? 'summary_large_image' : 'summary', title: a.seo_title || a.title, description, images: img ? [absolute(img, base)] : undefined },
  };
}

export default async function PublishedPage({ params }: { params: Params }) {
  const { subdomain, first, second } = await params;
  const slug = toSlug(first, second);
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
  const sg = siteGraph(site.doc, base);
  const crumbs = (pageUrl: string, items: { name: string; url: string }[]) => ({
    '@type': 'BreadcrumbList', '@id': `${pageUrl}#breadcrumb`,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
  });
  const lang = site.doc.seo?.locale || 'en-GB';
  const wrap = (node: React.ReactNode) => <div lang={lang} style={{ display: 'contents' }}>{node}</div>;

  if (r.kind === 'page') {
    const isHome = r.page.slug === '';
    const hasH1 = r.page.sections.some((s) => s.type === 'hero');
    const pageUrl = `${base}${r.page.slug ? `/${r.page.slug}` : ''}` || base;
    return wrap(
      <>
        {fonts}
        <JsonLd data={graph([
          ...sg.nodes,
          { '@type': 'WebPage', '@id': `${pageUrl}#webpage`, url: pageUrl, name: r.page.title, ...(r.page.description ? { description: r.page.description } : {}),
            isPartOf: { '@id': sg.siteId }, inLanguage: lang, ...(site.publishedAt ? { dateModified: site.publishedAt } : {}),
            ...(isHome ? {} : { breadcrumb: { '@id': `${pageUrl}#breadcrumb` } }) },
          ...(isHome ? [] : [crumbs(pageUrl, [{ name: 'Home', url: base || '/' }, { name: r.page.title, url: pageUrl }])]),
        ])} />
        {/* Every page needs exactly one h1; use a visually hidden one when no hero provides it. */}
        {!hasH1 ? <h1 className="sr-only">{r.page.title}</h1> : null}
        <SiteView doc={site.doc} page={r.page} siteId={site.id} basePath={basePath} articles={articles} />
      </>,
    );
  }

  if (r.kind === 'category') {
    const content = (
      <div className="sp-section">
        <div className="sp-wrap">
          <nav className="sp-crumbs" aria-label="Breadcrumb"><a href={basePath || '/'}>Home</a> / {r.name}</nav>
          <h1 className="sp-h2" style={{ marginTop: '.5rem' }}><Toned text={r.name} /></h1>
          {r.description ? <p className="sp-lede">{r.description}</p> : null}
          <div className="sp-articles" data-layout="grid">
            {r.items.map((a, i) => (
              <a className="sp-article-card" key={a.slug} href={articleHref(basePath, a)}>
                <div className="sp-media">{coverSrc(a.cover_url) ? <img src={coverSrc(a.cover_url)} alt={a.cover_alt} loading="lazy" /> : <div className="sp-ph" data-i={i} />}</div>
                <div className="sp-article-body">
                  <h2 style={{ fontFamily: 'var(--s-heading)', fontSize: '1.35rem', margin: '.35rem 0 .5rem' }}>{a.title}</h2>
                  {a.excerpt ? <p>{a.excerpt}</p> : null}
                  <span className="sp-meta">{[a.author_name, fmtDate(a.published_at), `${a.read_minutes} min read`].filter(Boolean).join(' · ')}</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    );
    const catUrl = `${base}/${r.slug}`;
    return wrap(
      <>
        {fonts}
        <JsonLd data={graph([
          ...sg.nodes,
          { '@type': 'CollectionPage', '@id': `${catUrl}#webpage`, url: catUrl, name: r.name, description: r.description || undefined, isPartOf: { '@id': sg.siteId },
            inLanguage: lang, breadcrumb: { '@id': `${catUrl}#breadcrumb` },
            mainEntity: { '@type': 'ItemList', itemListElement: r.items.slice(0, 50).map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/${x.category_slug}/${x.slug}`, name: x.title })) } },
          crumbs(catUrl, [{ name: 'Home', url: base || '/' }, { name: r.name, url: catUrl }]),
        ])} />
        <SiteView doc={site.doc} page={home} siteId={site.id} basePath={basePath} articles={articles} content={content} />
      </>,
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
  const toc = extractHeadings(a.body);
  const words = a.body.trim().split(/\s+/).filter(Boolean).length;
  const updated = new Date(a.updated_at).getTime() - new Date(a.published_at).getTime() > 86_400_000;
  const related = articles.filter((x) => x.slug !== a.slug && (x.category_slug === a.category_slug || x.tags.some((t) => a.tags.includes(t)))).slice(0, 3);
  const content = (
    <article>
      <header className="sp-article-head">
        <nav className="sp-crumbs" aria-label="Breadcrumb">
          <a href={basePath || '/'}>Home</a> / <a href={`${basePath}/${a.category_slug}`}>{a.category_name}</a>
        </nav>
        <h1><Toned text={a.title} /></h1>
        {a.excerpt ? <p className="sp-lede" style={{ margin: '0 auto' }}>{a.excerpt}</p> : null}
        <p className="sp-meta" style={{ marginTop: '1rem' }}>
          {[a.author_name && `By ${a.author_name}`, fmtDate(a.published_at), `${a.read_minutes} min read`].filter(Boolean).join(' · ')}
          {updated ? <> · <time dateTime={a.updated_at}>Updated {fmtDate(a.updated_at)}</time></> : null}
        </p>
      </header>
      {cover ? <div className="sp-cover"><img src={cover} alt={a.cover_alt} /></div> : null}
      {toc.length >= 3 ? (
        <div className="sp-wrap"><nav className="sp-prose sp-toc" aria-label="Contents">
          <p className="sp-meta" style={{ fontWeight: 600 }}>In this article</p>
          <ul>{toc.map((t) => <li key={t.id} style={t.level === 3 ? { marginLeft: '1rem' } : undefined}><a href={`#${t.id}`}>{t.text}</a></li>)}</ul>
        </nav></div>
      ) : null}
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
  const imgAbs = cover ? absolute(cover, base) : undefined;
  const authorId = a.author_name ? `${base}/#author-${slugifyArticle(a.author_name)}` : undefined;
  return wrap(
    <>
      {fonts}
      <JsonLd data={graph([
        ...sg.nodes,
        ...(authorId ? [{ '@type': 'Person', '@id': authorId, name: a.author_name, ...(a.author_bio ? { description: a.author_bio } : {}), worksFor: { '@id': sg.orgId } }] : []),
        { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: a.seo_title || a.title, isPartOf: { '@id': sg.siteId }, inLanguage: lang,
          breadcrumb: { '@id': `${url}#breadcrumb` }, primaryImageOfPage: imgAbs ? { '@id': `${url}#primaryimage` } : undefined },
        ...(imgAbs ? [{ '@type': 'ImageObject', '@id': `${url}#primaryimage`, url: imgAbs, contentUrl: imgAbs, caption: a.cover_alt || a.title }] : []),
        crumbs(url, [{ name: 'Home', url: base || '/' }, { name: a.category_name, url: `${base}/${a.category_slug}` }, { name: a.title, url }]),
        {
          '@type': 'Article', '@id': `${url}#article`, headline: clip(a.title, 110), description: a.seo_description || a.excerpt || undefined,
          mainEntityOfPage: { '@id': `${url}#webpage` }, isPartOf: { '@id': `${url}#webpage` }, datePublished: a.published_at, dateModified: a.updated_at,
          image: imgAbs ? [imgAbs] : undefined, keywords: a.tags.join(', ') || undefined, articleSection: a.category_name, wordCount: words,
          timeRequired: `PT${a.read_minutes}M`, inLanguage: lang,
          author: authorId ? { '@id': authorId } : { '@id': sg.orgId }, publisher: { '@id': sg.orgId },
        },
        ...(a.faqs.length ? [{ '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: a.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : []),
      ])} />
      <SiteView doc={site.doc} page={home} siteId={site.id} basePath={basePath} articles={articles} content={content} />
    </>,
  );
}
