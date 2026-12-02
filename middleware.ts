import { NextResponse, type NextRequest } from 'next/server';

// When ROOT_DOMAIN is configured (e.g. "sparksite.app"), requests to <name>.sparksite.app are
// rewritten to the published-site route. Without it, sites are served at /s/<name>.
export function middleware(req: NextRequest) {
  const root = process.env.ROOT_DOMAIN?.toLowerCase();
  if (!root) return NextResponse.next();

  const host = (req.headers.get('host') ?? '').split(':')[0].toLowerCase();
  if (!host.endsWith(`.${root}`) || host === `www.${root}`) return NextResponse.next();

  const sub = host.slice(0, -(root.length + 1));
  if (!sub || sub.includes('.')) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = `/s/${sub}${req.nextUrl.pathname === '/' ? '' : req.nextUrl.pathname}`;
  const headers = new Headers(req.headers);
  headers.set('x-sparksite-mode', 'host');
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = {
  matcher: ['/((?!_next/|api/|favicon.ico).*)'],
};
