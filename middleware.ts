import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const domainCache = new Map<string, { sub: string | null; at: number }>();

async function subdomainForHost(host: string): Promise<string | null> {
  const hit = domainCache.get(host);
  if (hit && Date.now() - hit.at < 60_000) return hit.sub;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/site_for_domain`, {
      method: 'POST',
      headers: { apikey: key, 'content-type': 'application/json', 'content-profile': 'sparksite' },
      body: JSON.stringify({ p_host: host }),
    });
    const sub = res.ok ? ((await res.json()) as string | null) : null;
    domainCache.set(host, { sub, at: Date.now() });
    return sub;
  } catch {
    return null;
  }
}

const APP_PREFIXES = ['/admin', '/dashboard', '/login', '/signup', '/auth', '/forgot-password', '/reset-password'];

// 1) When ROOT_DOMAIN is set (e.g. "sparksite.app"), <name>.sparksite.app is rewritten to /s/<name>.
// 2) For app pages, refresh the Supabase session cookie so logins don't silently expire.
export async function middleware(req: NextRequest) {
  const root = process.env.ROOT_DOMAIN?.toLowerCase();
  const host = (req.headers.get('host') ?? '').split(':')[0].toLowerCase();

  if (root && host.endsWith(`.${root}`) && host !== `www.${root}`) {
    const sub = host.slice(0, -(root.length + 1));
    if (sub && !sub.includes('.')) {
      const url = req.nextUrl.clone();
      url.pathname = `/s/${sub}${req.nextUrl.pathname === '/' ? '' : req.nextUrl.pathname}`;
      const headers = new Headers(req.headers);
      headers.set('x-sparksite-mode', 'host');
      return NextResponse.rewrite(url, { request: { headers } });
    }
  }

  // Custom domains (e.g. example.com or www.example.com) map to a published site.
  const isAppHost = !host || host === 'localhost' || host.endsWith('.workers.dev') || host.endsWith('.localhost') || (!!root && (host === root || host === `www.${root}`));
  if (!isAppHost) {
    const sub = await subdomainForHost(host.replace(/^www\./, ''));
    // <domain>/admin is the way in to that site's admin. Sign-in happens on the app's own address.
    if (sub && root && /^\/admin\/?$/.test(req.nextUrl.pathname)) {
      const to = NextResponse.redirect(`https://${root}/admin/${sub}`, 302);
      to.headers.set('x-robots-tag', 'noindex, nofollow');
      return to;
    }
    if (sub) {
      if (host.startsWith('www.')) {
        const to = req.nextUrl.clone();
        to.hostname = host.slice(4);
        return NextResponse.redirect(to, 301);
      }
      const url = req.nextUrl.clone();
      url.pathname = `/s/${sub}${req.nextUrl.pathname === '/' ? '' : req.nextUrl.pathname}`;
      const headers = new Headers(req.headers);
      headers.set('x-sparksite-mode', 'host');
      return NextResponse.rewrite(url, { request: { headers } });
    }
  }

  const path = req.nextUrl.pathname;
  if (!APP_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) return NextResponse.next();

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next();

  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(url, key, {
    db: { schema: 'sparksite' },
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return res;
}

export const config = {
  matcher: ['/((?!_next/|api/|favicon.ico).*)'],
};
