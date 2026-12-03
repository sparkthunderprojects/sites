// Prints SQL creating the Grace site (published) with starter categories for the user whose email is argv[2].
import { buildTemplate } from '../lib/templates';
import { THEME_PRESETS } from '../lib/themes';
import { slugifyArticle } from '../lib/articles';

const email = process.argv[2];
if (!email) throw new Error('usage: seed-grace <user email>');
const q = (s: string) => `$q$${s}$q$`;
const doc: any = buildTemplate('comic-universe', 'Grace');
doc.theme = THEME_PRESETS.find((t) => t.preset === 'grace');
doc.brand.logoUrl = '/grace/hero-wide.webp';
doc.seo = { tagline: 'Stories, origins and lore from the world of Grace.', ogImage: '/grace/og.jpg', locale: 'en-GB' };
const home = doc.pages[0];
home.description = 'Grace: stories, origins and lore.';
const hero = home.sections[0].props;
Object.assign(hero, {
  eyebrow: 'The collection', heading: 'Meet Grace.', subheading: 'Stories, origins and lore.',
  imageUrl: '/grace/hero-wide.webp', imageAlt: 'Grace logo in pink brush lettering on a black splattered background',
  imageWidth: '2400', imageHeight: '950', credit: 'From the mind of', creditName: 'Waheed',
});
const feat = home.sections[2].props;
feat.eyebrow = 'Inside Grace'; feat.heading = 'Everything on Grace';
feat.items = [
  { icon: 'Sparkles', title: 'Stories', text: 'The tales and the chapters, as they unfold.' },
  { icon: 'Sparkles', title: 'Origins', text: 'Where it all began and who was there.' },
  { icon: 'Sparkles', title: 'Lore', text: 'The history, the rules and the secrets.' },
];
home.sections[1].props.heading = 'Latest from Grace';
doc.pages[1].sections[0].props.body = 'The home of Grace. Change this text in the editor.';
doc.pages[1].sections[0].props.heading = 'About Grace';
const json = JSON.stringify(doc);
const cats = [['Stories', 'The tales and chapters.'], ['Origins', 'Where it all began.'], ['Lore', 'History, rules and secrets.'], ['Gallery', 'Art and imagery.']];
const out = ['begin;'];
out.push(`insert into public.sites (user_id, kind, name, subdomain, custom_domain, draft_json, published_json, published_at)
select id, 'builder', 'Grace', 'grace', 'gracefaulkner.com', ${q(json)}::jsonb, ${q(json)}::jsonb, now() from auth.users where email = ${q(email)} limit 1;`);
cats.forEach(([n, d], i) =>
  out.push(`insert into public.site_categories (site_id, name, slug, description, sort) select id, ${q(n)}, ${q(slugifyArticle(n))}, ${q(d)}, ${i} from public.sites where subdomain = 'grace';`));
out.push('commit;');
console.log(out.join('\n'));
