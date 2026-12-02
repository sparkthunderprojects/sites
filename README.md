# Sparksite

A "Shopify for websites" (non-ecommerce): sign up, pick a template, edit sections visually, publish to a subdomain.
Includes an Articles module (Markdown, categories, tags, FAQs, SEO fields, auto-redirects) and a per-site SEO layer
(canonicals, Open Graph, JSON-LD, sitemap.xml, robots.txt, rss.xml).

## Stack
- Next.js 15 (App Router) on Cloudflare Workers via `@opennextjs/cloudflare`
- Supabase (Auth, Postgres with RLS). The Worker only holds the public publishable key; public reads and the contact form go through security-definer functions.

## Develop
```bash
cp .env.example .env.local   # SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY
npm install
npm run dev
```
Schema lives in `supabase/migrations/` (apply with the Supabase CLI or dashboard).

## Deploy (Cloudflare Workers Builds)
- Build command: `npm run build:cf` (or `npx opennextjs-cloudflare build`)
- Deploy command: `npx opennextjs-cloudflare deploy`
- Worker vars (`wrangler.jsonc`): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `ROOT_DOMAIN` (set when wildcard subdomains are available).

## Supabase Auth settings
Set **Site URL** to the production URL and add `<url>/auth/confirm` to the redirect allow-list. For real signups configure custom SMTP
(the default sender only emails team members and is heavily rate-limited).

## URLs
- Pages: `/s/<site>/<page>`; articles: `/s/<site>/<category>/<article>`; with `ROOT_DOMAIN`, `<site>.<root>/<category>/<article>`.
