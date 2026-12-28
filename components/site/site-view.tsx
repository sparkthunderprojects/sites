import {
  Briefcase, Camera, Check, Clock, Coffee, Globe, Heart, Leaf, Mail, MapPin, Palette, Phone,
  Shield, Sparkles, Star, Zap, type LucideIcon,
} from 'lucide-react';
import { list, resolveProps, str, type Block } from '@/lib/blocks';
import { safeImage, safeUrl, type Page, type SiteDoc } from '@/lib/doc';
import { readableOn, themeStyle } from '@/lib/themes';
import { articleHref, coverSrc, type ArticleCard } from '@/lib/articles';
import { SUBVERSES } from '@/lib/subverses';
import { HeroCarousel } from './hero-carousel';
import { ContactForm } from './contact-form';
import { SiteHeaderBar } from './site-header';

/** Colours the opening words of a heading, for skins that use two-tone headings. */
export function Toned({ text }: { text: string }) {
  // Splits without rewriting the text, so intended line breaks survive.
  const words = text.trim().split(/\s+/).length;
  const m = text.match(words > 2 ? /^(\s*\S+\s+\S+)([\s\S]*)$/ : /^(\s*\S+)(\s[\s\S]*)$/);
  if (!m) return <>{text}</>;
  return (
    <>
      <em className="sp-tone" style={{ fontStyle: 'inherit' }}>{m[1]}</em>
      {m[2]}
    </>
  );
}

const ICONS: Record<string, LucideIcon> = {
  Sparkles, Zap, Shield, Heart, Star, Clock, MapPin, Phone, Mail, Check, Leaf, Palette, Camera, Coffee, Briefcase, Globe,
};

export interface SiteViewProps {
  doc: SiteDoc;
  page: Page;
  siteId: string;
  /** '' when served from a subdomain, '/s/name' when served by path. */
  basePath: string;
  /** Published articles (newest first) used by Articles blocks. */
  articles?: ArticleCard[];
  /** Replaces the page sections (used for article and category pages). */
  content?: React.ReactNode;
  /** Editor mode: blocks are selectable and the contact form is inert. */
  editor?: { selectedId: string | null; onSelect: (id: string) => void };
}

function resolveHref(raw: string | undefined, basePath: string): string {
  const u = safeUrl(raw);
  if (u.startsWith('/')) return `${basePath}${u}` || '/';
  return u;
}

function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i}>{p}</p>
        ))}
    </>
  );
}

function Placeholder({ i }: { i: number }) {
  const angle = (i * 47 + 20) % 360;
  return (
    <div
      className="sp-ph"
      style={{
        background: `linear-gradient(${angle}deg, color-mix(in srgb, var(--s-primary) ${30 + ((i * 17) % 40)}%, var(--s-bg)), color-mix(in srgb, var(--s-accent) ${45 + ((i * 11) % 40)}%, var(--s-bg)))`,
      }}
    />
  );
}

function Media({ url, alt, i = 0 }: { url: string; alt: string; i?: number }) {
  const src = safeImage(url);
  return (
    <div className="sp-media">
      {src ? <img src={src} alt={alt} loading="lazy" /> : <Placeholder i={i} />}
    </div>
  );
}

function Heading({ eyebrow, heading, lede, center }: { eyebrow?: string; heading?: string; lede?: string; center?: boolean }) {
  if (!eyebrow && !heading && !lede) return null;
  return (
    <div className={center ? 'sp-center' : undefined}>
      {eyebrow ? <span className="sp-eyebrow">{eyebrow}</span> : null}
      {heading ? <h2 className="sp-h2"><Toned text={heading} /></h2> : null}
      {lede ? <p className="sp-lede">{lede}</p> : null}
    </div>
  );
}

function BlockBody({ block, props, view }: { block: Block; props: ReturnType<typeof resolveProps>; view: SiteViewProps }) {
  const p = props;
  const href = (v?: string) => resolveHref(v, view.basePath);
  const cols = ['2', '3', '4'].includes(str(p.columns)) ? str(p.columns) : '3';

  switch (block.type) {
    case 'hero': {
      const style = str(p.style, 'gradient');
      const img = safeImage(str(p.imageUrl));
      const bg = style === 'image' && img ? { backgroundImage: `url("${img.replace(/["'()\\\s]/g, encodeURIComponent)}")` } : undefined;
      // Extra banner slides come from slide2Image ... slide6Image, each with an optional Href, Alt and Fit. Fit 'art' shows the whole picture over its full-width Bg image;
      // Fit 'title' does the same with a title-sized lettering image and an optional Tagline above it.
      const extra = [2, 3, 4, 5, 6].flatMap((k) => {
        const src = safeImage(str(p[`slide${k}Image`]));
        return src ? [{ src, to: str(p[`slide${k}Href`]), alt: str(p[`slide${k}Alt`], `Slide ${k}`), fit: str(p[`slide${k}Fit`]), tagline: str(p[`slide${k}Tagline`]), bg: safeImage(str(p[`slide${k}Bg`])) }] : [];
      });
      const hero = (
        <div className="sp-hero" data-style={style === 'image' && !img ? 'plain' : style} data-align={str(p.align, 'left')} style={bg}>
          {style === 'banner' && img ? (
            <div className="sp-banner-wrap">
              <img className="sp-banner" src={img} alt={str(p.imageAlt, view.doc.brand.name)} width={Number(str(p.imageWidth)) || 2400} height={Number(str(p.imageHeight)) || 1160} fetchPriority="high" />
              {str(p.creditName) ? (
                <div className="sp-credit">
                  {str(p.credit) ? <span>{str(p.credit)}</span> : null}
                  <strong>{str(p.creditName)}</strong>
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="sp-wrap">
            {str(p.eyebrow) ? <span className="sp-eyebrow">{str(p.eyebrow)}</span> : null}
            <h1><Toned text={str(p.heading)} /></h1>
            {str(p.subheading) ? <p className="sp-lede">{str(p.subheading)}</p> : null}
            {str(p.primaryLabel) || str(p.secondaryLabel) ? (
              <div className="sp-actions">
                {str(p.primaryLabel) ? <a className="sp-btn" href={href(str(p.primaryHref))}>{str(p.primaryLabel)}</a> : null}
                {str(p.secondaryLabel) ? <a className="sp-btn sp-btn--ghost" href={href(str(p.secondaryHref))}>{str(p.secondaryLabel)}</a> : null}
              </div>
            ) : null}
          </div>
        </div>
      );
      if (!extra.length || view.editor) return hero;
      return (
        <HeroCarousel
          slides={[
            { label: view.doc.brand.name, node: hero },
            ...extra.map((x) => {
              const inner = (
                <>
                  {x.fit === 'art' || x.fit === 'title' ? <span className="sp-art-bg" style={{ backgroundImage: `url("${x.bg || x.src}")` }} aria-hidden /> : null}
                  {x.fit === 'title' ? (
                    <span className="sp-title-stack">
                      {x.tagline ? <span className="sp-tagline">{x.tagline}</span> : null}
                      <img src={x.src} alt={x.alt} />
                    </span>
                  ) : (
                    <img src={x.src} alt={x.alt} />
                  )}
                </>
              );
              const cls = x.fit === 'art' ? 'sp-art' : x.fit === 'title' ? 'sp-title' : 'sp-slide-link';
              return { label: x.alt, node: x.to ? <a className={cls} href={href(x.to)}>{inner}</a> : <div className={cls}>{inner}</div> };
            }),
          ]}
        />
      );
    }
    case 'features':
      return (
        <div className="sp-section">
          <div className="sp-wrap">
            <Heading eyebrow={str(p.eyebrow)} heading={str(p.heading)} lede={str(p.subheading)} />
            <div className="sp-grid" data-cols={cols}>
              {list(p.items).map((it, i) => {
                const Icon = ICONS[it.icon] ?? Sparkles;
                return (
                  <div className="sp-card" key={i}>
                    <div className="sp-icon"><Icon size={22} /></div>
                    <h3>{it.title}</h3>
                    <p>{it.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    case 'stats':
      return (
        <div className="sp-section" style={{ paddingBlock: 40 }}>
          <div className="sp-wrap">
            <div className="sp-stats">
              {list(p.items).map((it, i) => (
                <div className="sp-stat" key={i}>
                  <b>{it.value}</b>
                  <span>{it.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    case 'text': {
      const center = str(p.align) === 'center';
      return (
        <div className="sp-section">
          <div className="sp-wrap">
            <div className={`sp-text${center ? ' sp-center' : ''}`}>
              {str(p.heading) ? <h2 className="sp-h2"><Toned text={str(p.heading)} /></h2> : null}
              <Paragraphs text={str(p.body)} />
            </div>
          </div>
        </div>
      );
    }
    case 'split': {
      const cta = str(p.ctaLabel);
      return (
        <div className="sp-section">
          <div className="sp-wrap">
            <div className="sp-split" data-side={str(p.imageSide, 'right')}>
              <div>
                <Heading eyebrow={str(p.eyebrow)} heading={str(p.heading)} />
                <Paragraphs text={str(p.body)} />
                {cta ? <a className="sp-btn" href={href(str(p.ctaHref))}>{cta}</a> : null}
              </div>
              <div className="sp-split-media">
                <Media url={str(p.imageUrl)} alt={str(p.imageAlt)} />
              </div>
            </div>
          </div>
        </div>
      );
    }
    case 'gallery':
      return (
        <div className="sp-section">
          <div className="sp-wrap">
            <Heading heading={str(p.heading)} />
            <div className="sp-gallery" data-cols={cols}>
              {list(p.items).map((it, i) => (
                <figure key={i}>
                  <Media url={it.imageUrl} alt={it.caption ?? ''} i={i} />
                  {it.caption ? <figcaption>{it.caption}</figcaption> : null}
                </figure>
              ))}
            </div>
          </div>
        </div>
      );
    case 'testimonials':
      return (
        <div className="sp-section">
          <div className="sp-wrap">
            <Heading heading={str(p.heading)} />
            <div className="sp-quotes">
              {list(p.items).map((it, i) => (
                <figure className="sp-quote" key={i} style={{ margin: 0 }}>
                  <blockquote>“{it.quote}”</blockquote>
                  <figcaption>
                    <b>{it.name}</b>
                    <span>{it.role}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      );
    case 'faq':
      return (
        <div className="sp-section">
          <div className="sp-wrap">
            <Heading heading={str(p.heading)} />
            <div className="sp-faq">
              {list(p.items).map((it, i) => (
                <details key={i}>
                  <summary>{it.q}</summary>
                  <p>{it.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      );
    case 'cta':
      return (
        <div className="sp-section" style={{ paddingBlock: 56 }}>
          <div className="sp-wrap">
            <div className="sp-cta">
              <h2>{str(p.heading)}</h2>
              {str(p.text) ? <p>{str(p.text)}</p> : null}
              {str(p.buttonLabel) ? <a className="sp-btn" href={href(str(p.buttonHref))}>{str(p.buttonLabel)}</a> : null}
            </div>
          </div>
        </div>
      );
    case 'contact':
      return (
        <div className="sp-section">
          <div className="sp-wrap">
            <div className="sp-contact">
              <div>
                <Heading heading={str(p.heading)} lede={str(p.text)} />
                <div className="sp-contact-info">
                  {str(p.email) ? <div><Mail size={20} /><a href={`mailto:${str(p.email).replace(/[^a-zA-Z0-9@._+-]/g, '')}`}>{str(p.email)}</a></div> : null}
                  {str(p.phone) ? <div><Phone size={20} /><span>{str(p.phone)}</span></div> : null}
                  {str(p.address) ? <div><MapPin size={20} /><span>{str(p.address)}</span></div> : null}
                </div>
              </div>
              <ContactForm
                siteId={view.siteId}
                pageSlug={view.page.slug}
                buttonLabel={str(p.buttonLabel, 'Send message')}
                successMessage={str(p.successMessage, 'Thank you.')}
                preview={!!view.editor}
              />
            </div>
          </div>
        </div>
      );
    case 'articles': {
      const all = (view.articles ?? []).filter((a) => !str(p.category) || a.category_slug === str(p.category));
      const count = Math.min(12, Math.max(1, Number(str(p.count, '6')) || 6));
      const items = all.slice(0, count);
      const layout = str(p.layout, 'grid');
      if (items.length === 0 && !view.editor) return null;
      const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      return (
        <div className="sp-section">
          <div className="sp-wrap">
            <Heading eyebrow={str(p.eyebrow)} heading={str(p.heading)} lede={str(p.subheading)} />
            {items.length === 0 ? (
              <p className="sp-lede">Articles you publish will appear here.</p>
            ) : (
              <div className="sp-articles" data-layout={layout}>
                {items.map((a, i) => (
                  <a className="sp-article-card" key={a.category_slug + a.slug} href={articleHref(view.basePath, a)} data-lead={layout === 'featured' && i === 0}>
                    <div className="sp-media">
                      {coverSrc(a.cover_url) ? <img src={coverSrc(a.cover_url)} alt={a.cover_alt} loading="lazy" /> : <Placeholder i={i} />}
                    </div>
                    <div className="sp-article-body">
                      <span className="sp-eyebrow">{a.category_name}</span>
                      <h3>{a.title}</h3>
                      {a.excerpt ? <p>{a.excerpt}</p> : null}
                      <span className="sp-meta">{[a.author_name, fmt(a.published_at), `${a.read_minutes} min read`].filter(Boolean).join(' · ')}</span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }
    default:
      return null;
  }
}

export function SiteView(view: SiteViewProps) {
  const { doc, page, basePath, editor } = view;
  const t = doc.theme;
  const dark = readableOn(t.background) === '#ffffff';
  const style = { ...themeStyle(t), '--s-on-primary-override': readableOn(t.primary) } as React.CSSProperties;
  const home = basePath || '/';
  const pageHref = (slug: string) => (slug ? `${basePath}/${slug}` : home);

  const links = doc.pages
    .filter((p) => p.inNav)
    .map((p) => ({ label: p.title, href: pageHref(p.slug), current: p.id === page.id }));

  const seen = new Set<string>();

  return (
    <div className={`sp-root${editor ? ' sp-edit' : ''}`} style={style} data-dark={dark} data-radius={t.radius} data-preset={t.preset}>
      <SiteHeaderBar
        brand={doc.brand.name}
        logoUrl={safeImage(doc.brand.logoUrl)}
        homeHref={home}
        links={links}
        cta={doc.brand.ctaLabel ? { label: doc.brand.ctaLabel, href: resolveHref(doc.brand.ctaHref, basePath) } : undefined}
        radius={t.radius}
        subverses={t.preset === 'slayerverse' ? SUBVERSES : undefined}
      />
      <main>
        {view.content ?? null}
        {!view.content && page.sections.length === 0 ? (
          <div className="sp-section">
            <div className="sp-wrap sp-center">
              <p className="sp-lede" style={{ margin: '0 auto' }}>This page is empty. Add a section from the left panel.</p>
            </div>
          </div>
        ) : null}
        {(view.content ? [] : page.sections).map((block) => {
          const anchor = seen.has(block.type) ? undefined : block.type;
          seen.add(block.type);
          const props = resolveProps(block);
          return (
            <section
              key={block.id}
              id={anchor}
              data-block={block.id}
              data-type={block.type}
              data-selected={editor?.selectedId === block.id}
              onClick={editor ? () => editor.onSelect(block.id) : undefined}
            >
              <BlockBody block={block} props={props} view={view} />
            </section>
          );
        })}
      </main>
      <footer className="sp-footer">
        {doc.footerLogos?.length ? (
          <div className="sp-wrap sp-footer-logos">
            {doc.footerLogos.map((l) =>
              safeImage(l.src) ? (
                <a key={l.href + l.src} href={safeUrl(l.href)} target="_blank" rel="noopener" aria-label={l.alt}>
                  <img src={safeImage(l.src)} alt={l.alt} loading="lazy" decoding="async" />
                </a>
              ) : null,
            )}
          </div>
        ) : null}
        <div className="sp-wrap">
          <span>{doc.footerText}</span>
          <nav aria-label="Footer">
            {links.map((l) => (
              <a key={l.href + l.label} href={l.href}>{l.label}</a>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
