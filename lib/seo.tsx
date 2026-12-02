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
