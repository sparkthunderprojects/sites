// Prints SQL that creates the Petty Society site (published) with its categories and articles
// for the user whose email is passed as argv[2]. Run: npx esbuild scripts/seed-petty.ts --bundle --platform=node --alias:@=. --outfile=/tmp/seed.cjs && node /tmp/seed.cjs you@example.com
import { buildTemplate } from '../lib/templates';
import { readingMinutes, slugifyArticle } from '../lib/articles';
import seed from '../lib/petty-seed.json';

const email = process.argv[2];
if (!email) throw new Error('usage: seed-petty <user email>');
const q = (s: string) => `$q$${s}$q$`;
const doc = buildTemplate('petty-society', 'Petty Society');
const arts = (seed as any).articles as any[];
const cats = [...new Set(arts.map((a) => a.category as string))];

const out: string[] = [];
out.push('begin;');
out.push(`insert into public.sites (user_id, kind, name, subdomain, draft_json, published_json, published_at)
select id, 'builder', 'Petty Society', 'petty-society', ${q(JSON.stringify(doc))}::jsonb, ${q(JSON.stringify(doc))}::jsonb, now()
from auth.users where email = ${q(email)} limit 1;`);
cats.forEach((c, i) =>
  out.push(`insert into public.site_categories (site_id, name, slug, sort) select id, ${q(c)}, ${q(slugifyArticle(c))}, ${i} from public.sites where subdomain = 'petty-society';`),
);
for (const a of arts) {
  out.push(`insert into public.site_articles (site_id, category_id, slug, title, excerpt, body, cover_url, cover_alt, author_name, author_bio, read_minutes, status, published_at)
select s.id, c.id, ${q(a.slug)}, ${q(a.title)}, ${q(a.excerpt)}, ${q(a.body)}, ${q(a.image)}, ${q(a.imageAlt)}, ${q(a.author)}, ${q(a.authorBio)}, ${readingMinutes(a.body)}, '${a.draft ? 'draft' : 'published'}', ${a.draft ? 'null' : q(a.date) + '::timestamptz'}
from public.sites s join public.site_categories c on c.site_id = s.id and c.slug = ${q(slugifyArticle(a.category))} where s.subdomain = 'petty-society';`);
}
out.push('commit;');
console.log(out.join('\n'));
