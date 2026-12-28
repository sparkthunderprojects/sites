/** Home banners, stored as a list on the home page's hero block (props.slides). */
export const BANNER_KINDS = {
  main: { label: 'Main logo banner', note: 'The logo, your name and the two buttons.' },
  picture: { label: 'Picture banner', note: 'A full-width picture with optional heading, text and button.' },
  emblem: { label: 'Emblem banner', note: 'A whole logo or artwork over a full-width background.' },
  title: { label: 'Lettering banner', note: 'Title lettering over a background, with a line above it.' },
} as const;
export type BannerKind = keyof typeof BANNER_KINDS;

export const BANNER_KEYS = [
  'id', 'kind', 'name', 'image', 'mobileImage', 'bg', 'alt', 'href', 'eyebrow', 'title', 'text', 'ctaLabel', 'ctaHref',
  'cta2Label', 'cta2Href', 'tagline', 'align', 'overlay', 'seconds', 'active', 'startsAt', 'endsAt',
] as const;
export type Banner = Partial<Record<(typeof BANNER_KEYS)[number], string>> & { id: string; kind: BannerKind };

export const newBanner = (kind: BannerKind): Banner => ({
  id: Math.random().toString(36).slice(2, 10), kind, name: '', active: '1', seconds: '7',
  ...(kind === 'picture' ? { align: 'left', overlay: '45' } : {}),
});

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Reads the banner list. Older pages that used slide2Image ... slide6Image are converted on the fly. */
export function readBanners(props: Record<string, unknown>): Banner[] {
  if (Array.isArray(props.slides) && props.slides.length) {
    return (props.slides as Record<string, string>[])
      .filter((s) => s && s.kind in BANNER_KINDS)
      .map((s, i) => ({ ...s, id: s.id || `b${i}`, kind: s.kind as BannerKind }));
  }
  const out: Banner[] = [{ id: 'main', kind: 'main', name: 'Logo banner', active: '1', seconds: '7' }];
  for (const k of [2, 3, 4, 5, 6]) {
    const image = str(props[`slide${k}Image`]);
    if (!image) continue;
    const fit = str(props[`slide${k}Fit`]);
    const alt = str(props[`slide${k}Alt`]);
    out.push({
      id: `s${k}`, kind: fit === 'art' ? 'emblem' : fit === 'title' ? 'title' : 'picture', name: alt, image, alt,
      bg: str(props[`slide${k}Bg`]), href: str(props[`slide${k}Href`]), tagline: str(props[`slide${k}Tagline`]), active: '1', seconds: '7',
    });
  }
  return out;
}

export function bannerStatus(b: Banner, now = Date.now()): 'live' | 'off' | 'scheduled' | 'ended' {
  if (b.active === '0') return 'off';
  if (b.startsAt && Date.parse(b.startsAt) > now) return 'scheduled';
  if (b.endsAt && Date.parse(b.endsAt) <= now) return 'ended';
  return 'live';
}
