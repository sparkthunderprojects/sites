import { safeImage } from '@/lib/doc';
import { bannerStatus, type Banner } from '@/lib/banners';
import { HeroCarousel } from './hero-carousel';

const bgUrl = (u: string) => `url("${u.replace(/["'()\\\s]/g, encodeURIComponent)}")`;

/** One extra banner (everything except the main logo banner, which the hero block draws itself). */
export function BannerSlide({ b, href }: { b: Banner; href: (v?: string) => string }) {
  const image = safeImage(b.image);
  const mobile = safeImage(b.mobileImage);
  const bg = safeImage(b.bg);
  const alt = b.alt || b.name || b.title || '';
  const img = (
    <picture>
      {mobile ? <source media="(max-width: 767px)" srcSet={mobile} /> : null}
      {image ? <img src={image} alt={alt} loading="lazy" decoding="async" /> : null}
    </picture>
  );

  if (b.kind === 'picture') {
    const hasText = b.eyebrow || b.title || b.text || b.ctaLabel || b.cta2Label;
    const shade = Math.min(90, Math.max(0, Number(b.overlay ?? 0) || 0)) / 100;
    const inner = (
      <>
        {img}
        {hasText ? (
          <>
            <span className="sp-picture-shade" style={{ opacity: shade }} aria-hidden />
            <div className="sp-picture-text">
              {b.eyebrow ? <span className="sp-eyebrow">{b.eyebrow}</span> : null}
              {b.title ? <h2>{b.title}</h2> : null}
              {b.text ? <p>{b.text}</p> : null}
              {b.ctaLabel || b.cta2Label ? (
                <div className="sp-actions">
                  {b.ctaLabel ? <a className="sp-btn" href={href(b.ctaHref)}>{b.ctaLabel}</a> : null}
                  {b.cta2Label ? <a className="sp-btn sp-btn--ghost" href={href(b.cta2Href)}>{b.cta2Label}</a> : null}
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </>
    );
    // A banner with buttons is not itself a link: links cannot be nested.
    return b.href && !b.ctaLabel && !b.cta2Label
      ? <a className="sp-picture" href={href(b.href)}>{inner}</a>
      : <div className="sp-picture" data-align={b.align || 'left'}>{inner}</div>;
  }

  const inner = (
    <>
      <span className="sp-art-bg" style={bg || image ? { backgroundImage: bgUrl(bg || image) } : undefined} aria-hidden />
      {b.kind === 'title' ? (
        <span className="sp-title-stack">
          {b.tagline ? <span className="sp-tagline">{b.tagline}</span> : null}
          {img}
        </span>
      ) : img}
    </>
  );
  const cls = b.kind === 'title' ? 'sp-title' : 'sp-art';
  return b.href ? <a className={cls} href={href(b.href)}>{inner}</a> : <div className={cls}>{inner}</div>;
}

export function BannerStack({ banners, main, mainLabel, href }: { banners: Banner[]; main: React.ReactNode; mainLabel: string; href: (v?: string) => string }) {
  const live = banners.filter((b) => bannerStatus(b) === 'live');
  const slides = live.map((b) => ({
    id: b.id,
    label: b.kind === 'main' ? mainLabel : b.name || b.alt || b.title || 'Banner',
    seconds: Math.min(60, Math.max(3, Number(b.seconds) || 7)),
    node: b.kind === 'main' ? main : <BannerSlide b={b} href={href} />,
  }));
  if (!slides.length) return <h1 className="sr-only">{mainLabel}</h1>;
  const hasMain = live.some((b) => b.kind === 'main');
  return (
    <>
      {hasMain ? null : <h1 className="sr-only">{mainLabel}</h1>}
      {slides.length === 1 ? <div className="sp-carousel"><div className="sp-slides"><div className="sp-slide" data-live>{slides[0].node}</div></div></div> : <HeroCarousel slides={slides} />}
    </>
  );
}
