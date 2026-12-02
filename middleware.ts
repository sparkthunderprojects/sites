import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const APP_PREFIXES = ['/dashboard', '/login', '/signup', '/auth', '/forgot-password', '/reset-password'];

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

  const path = req.nextUrl.pathname;
  if (!APP_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) return NextResponse.next();

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next();

  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(url, key, {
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
