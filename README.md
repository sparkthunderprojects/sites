# Sparksite

A Shopify-style website builder, minus the shop. Users sign up, pick a template, edit sections in a live
preview, and publish to their own address. Visitors can send messages through a built-in contact form.

**Stack:** Next.js 15 (App Router) · Tailwind · shadcn/ui · Cloudflare Workers via OpenNext · Cloudflare D1.
Everything runs on the Cloudflare free plan; there are no external services.

## How it works

- `lib/blocks.ts` is the registry of section types (hero, features, gallery, FAQ, contact…).
- A site is one JSON document (`lib/doc.ts`): theme, brand, and pages made of sections.
- Each site stores a **draft** and a **published** copy. Editing autosaves the draft; Publish copies it live.
- `components/site/site-view.tsx` renders a site. The editor preview and the public page use the same renderer.
- Public sites are served at `/s/<name>`. Set `ROOT_DOMAIN` to also serve `<name>.<root-domain>` (see below).
- Auth is email + password (PBKDF2, hashed session tokens, httpOnly cookie), stored in D1.

## Local development

```bash
npm install
npm run db:migrate:local     # creates the local D1 database
npm run dev                  # http://localhost:3000
```

## Deploying to Cloudflare

```bash
npx wrangler d1 create sparksite-db      # copy the database_id into wrangler.jsonc
npm run db:migrate:remote
npm run deploy
```

Or connect this repo under Workers & Pages → Create → Import a repository, with:

- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx wrangler d1 migrations apply sparksite-db --remote && npx opennextjs-cloudflare deploy`

### Subdomains per site

Workers on `*.workers.dev` cannot serve wildcard subdomains, so sites live at `/s/<name>` until you attach a domain.
With your own domain: add a wildcard route (`*.example.com/*`) to the Worker, add a proxied wildcard DNS record,
and set `ROOT_DOMAIN` to `example.com` in `wrangler.jsonc`.
