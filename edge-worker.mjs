// Entry point of the Worker: a cheap guard and a short-lived page cache in front of the OpenNext worker.
//
// Why: every public page is rendered on demand with database queries, and bots probing for files that do not exist
// (/wp-login.php, /css.php, ...) each cost a full render of the not-found page. On the free plan that runs past the
// 10 ms CPU limit. So:
//   1. Obvious scanner paths get a tiny 404 and never reach the app.
//   2. Anonymous GET pages are kept in Cloudflare's cache: fresh for 5 minutes, then served stale for up to an hour
//      while a fresh copy is made in the background. 404s are kept for 2 minutes, so a bot hammering one missing path
//      costs one render, not hundreds.
// Never cached: sign-in/dashboard/API paths, requests carrying a Supabase session cookie or Authorization header,
// page-data (RSC) requests, non-GET requests, and any response that sets a cookie or is not HTML/XML/text.
import worker from './.open-next/worker.js';

export * from './.open-next/worker.js';

const FRESH_MS = 5 * 60_000;
const FRESH_404_MS = 2 * 60_000;
const KEEP_S = 60 * 60; // how long a copy may stay in the cache at all (stale copies are served within this)

const JUNK = /(\.(php\d?|phtml|asp|aspx|jsp|cgi|env|git|svn|sql|bak|old|swp|ini|yml|yaml|log|zip|tar|gz|7z|rar)(\/|$)|wp-(admin|login|content|includes|json)|xmlrpc|phpmyadmin|cgi-bin|\/\.(env|git|aws|ssh|ds_store|htaccess)|\/vendor\/|\/etc\/passwd|boaform|actuator|\.\.\/|\.\.%2f)/i;
const APP_PATHS = /^\/(admin|dashboard|login|signup|auth|forgot-password|reset-password|api|_next\/(image|data)|cdn-cgi)(\/|$)/;
const RSC_HEADERS = ['rsc', 'next-router-state-tree', 'next-router-prefetch', 'next-router-segment-prefetch', 'next-url'];
const TRACKING = /^(utm_.+|fbclid|gclid|msclkid|igshid|mc_cid|mc_eid|ref|ref_src|_hsenc|_hsmi)$/i;

function junk(pathname) {
  let p = pathname;
  try { p = decodeURIComponent(pathname); } catch { /* keep raw */ }
  return JUNK.test(pathname) || JUNK.test(p);
}

function tiny404() {
  return new Response('Not found', {
    status: 404,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-edge-guard': 'junk' },
  });
}

async function sha(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function cacheable(request, url) {
  if (request.method !== 'GET') return false;
  if (request.headers.get('authorization')) return false;
  if ((request.headers.get('cookie') || '').includes('sb-')) return false;
  if (APP_PATHS.test(url.pathname)) return false;
  if (url.searchParams.has('_rsc')) return false;
  if (RSC_HEADERS.some((h) => request.headers.get(h))) return false;
  return true;
}

async function render(request, env, ctx, store, key, deploy) {
  const res = await worker.fetch(request, env, ctx);
  const type = res.headers.get('content-type') || '';
  const okType = /text\/html|xml|text\/plain/.test(type);
  const store200 = res.status === 200 || res.status === 404;
  if (store && store200 && okType && !res.headers.get('set-cookie')) {
    const h = new Headers();
    for (const n of ['content-type', 'link', 'x-robots-tag']) { const x = res.headers.get(n); if (x) h.set(n, x); }
    const vary = res.headers.get('vary'); if (vary) h.set('x-orig-vary', vary);
    h.set('x-cached-at', String(Date.now()));
    h.set('x-cached-status', String(res.status));
    h.set('cache-control', `public, max-age=${KEEP_S}`);
    const copy = res.clone().arrayBuffer().then((b) => store.put(key, new Response(b, { status: 200, headers: h }))).catch(() => undefined);
    ctx.waitUntil(copy);
  }
  return res;
}

export default {
  ...worker,
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if ((request.method === 'GET' || request.method === 'HEAD') && junk(url.pathname)) return tiny404();

    const store = globalThis.caches && globalThis.caches.default;
    const deploy = env.CF_VERSION_METADATA?.id || '';
    if (!store || !deploy || !cacheable(request, url)) return worker.fetch(request, env, ctx);

    // One cache entry per page: tracking parameters do not make a different page.
    const clean = new URL(url.href);
    for (const k of [...clean.searchParams.keys()]) if (TRACKING.test(k)) clean.searchParams.delete(k);
    clean.searchParams.sort();
    const id = await sha([deploy, request.headers.get('host') || url.host, clean.pathname, clean.search].join('|'));
    const key = new Request(`https://page-cache.invalid/${id}`);

    const hit = await store.match(key).catch(() => undefined);
    if (hit) {
      const age = Date.now() - Number(hit.headers.get('x-cached-at') || 0);
      const status = Number(hit.headers.get('x-cached-status') || 200);
      const fresh = age < (status === 404 ? FRESH_404_MS : FRESH_MS);
      if (!fresh) {
        // Serve the old copy now, make a new one in the background.
        ctx.waitUntil(render(new Request(request), env, ctx, store, key, deploy).then((r) => r.body?.cancel()).catch(() => undefined));
      }
      const h = new Headers(hit.headers);
      const vary = h.get('x-orig-vary');
      for (const n of ['x-orig-vary', 'x-cached-at', 'x-cached-status']) h.delete(n);
      if (vary) h.set('vary', vary);
      h.set('cache-control', status === 404 ? 'public, max-age=60' : 'public, max-age=60, stale-while-revalidate=300');
      h.set('x-page-cache', fresh ? 'hit' : 'stale');
      return new Response(hit.body, { status, headers: h });
    }
    const res = await render(request, env, ctx, store, key, deploy);
    const out = new Response(res.body, res);
    out.headers.set('x-page-cache', 'miss');
    return out;
  },
};
