import { headers } from 'next/headers';

/** Public origin + path prefix of a site, e.g. https://x.sparksite.app or https://host/s/x. */
export async function siteBase(subdomain: string): Promise<{ origin: string; basePath: string; base: string }> {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  const origin = `${proto}://${host}`;
  const basePath = h.get('x-sparksite-mode') === 'host' ? '' : `/s/${subdomain}`;
  return { origin, basePath, base: `${origin}${basePath}` };
}

export function JsonLd({ data }: { data: unknown }) {
  const json = JSON.stringify(data).split('<').join('\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function xmlEscape(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export function absolute(url: string, origin: string): string {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}

import type { Metadata } from 'next';
import { safeImage, type SiteDoc } from '@/lib/doc';

export const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Explicit rich-result directives; a site- or article-level noindex wins. */
export function robotsMeta(noindex: boolean): Metadata['robots'] {
  if (noindex) return { index: false, follow: false };
  return {
    index: true, follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  };
}

/** Image used for social cards: explicit > site OG image > logo. */
export function socialImage(doc: SiteDoc, preferred?: string): string {
  return safeImage(preferred ?? '') || safeImage(doc.seo?.ogImage ?? '') || safeImage(doc.brand.logoUrl) || '';
}

/** Site-wide metadata: verification codes, Twitter handle, locale. */
export function siteMetaExtras(doc: SiteDoc): Pick<Metadata, 'verification' | 'other'> & { locale: string; twitterSite?: string } {
  const s = doc.seo ?? {};
  return {
    verification: { google: s.googleVerification || undefined, other: s.bingVerification ? { 'msvalidate.01': s.bingVerification } : undefined },
    other: undefined,
    locale: (s.locale || 'en-GB').replace('-', '_'),
    twitterSite: s.twitter ? `@${s.twitter}` : undefined,
  };
}

/** The shared nodes every page's @graph starts from. Ids are stable so nodes link across pages. */
export function siteGraph(doc: SiteDoc, base: string) {
  const root = base || '/';
  const logo = safeImage(doc.brand.logoUrl);
  const s = doc.seo ?? {};
  return {
    orgId: `${root}#organization`,
    siteId: `${root}#website`,
    nodes: [
      {
        '@type': 'Organization', '@id': `${root}#organization`, name: doc.brand.name, url: root,
        ...(logo ? { logo: { '@type': 'ImageObject', url: absolute(logo, base), contentUrl: absolute(logo, base) } } : {}),
        ...(s.sameAs?.length ? { sameAs: s.sameAs } : {}),
      },
      {
        '@type': 'WebSite', '@id': `${root}#website`, name: doc.brand.name, url: root,
        ...(/^the /i.test(doc.brand.name) ? { alternateName: doc.brand.name.slice(4) } : {}), inLanguage: s.locale || 'en-GB',
        ...(s.tagline ? { description: s.tagline } : {}), publisher: { '@id': `${root}#organization` },
      },
    ],
  };
}

export const graph = (nodes: unknown[]) => ({ '@context': 'https://schema.org', '@graph': nodes });
