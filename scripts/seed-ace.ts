// Prints SQL creating the Ace Antagonists site (published) with starter categories for the user whose email is argv[2].
import { buildTemplate } from '../lib/templates';
import { slugifyArticle } from '../lib/articles';

const email = process.argv[2];
if (!email) throw new Error('usage: seed-ace <user email>');
const q = (s: string) => `$q$${s}$q$`;
const doc = JSON.stringify(buildTemplate('comic-universe', 'Ace Antagonists'));
const cats = [
  ['Villains', 'Profiles of the antagonists of the universe.'],
  ['Origins', 'How each villain began.'],
  ['Lore', 'The history and rules of the universe.'],
  ['Rankings', 'Who is strongest, smartest and most dangerous.'],
];
const out = ['begin;'];
out.push(`insert into public.sites (user_id, kind, name, subdomain, draft_json, published_json, published_at)
select id, 'builder', 'Ace Antagonists', 'ace-antagonists', ${q(doc)}::jsonb, ${q(doc)}::jsonb, now() from auth.users where email = ${q(email)} limit 1;`);
cats.forEach(([n, d], i) =>
  out.push(`insert into public.site_categories (site_id, name, slug, description, sort) select id, ${q(n)}, ${q(slugifyArticle(n))}, ${q(d)}, ${i} from public.sites where subdomain = 'ace-antagonists';`));
out.push('commit;');
console.log(out.join('\n'));
