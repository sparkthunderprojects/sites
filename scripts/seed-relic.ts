// Prints SQL creating the Relic Stormer site (published) with starter categories for the user whose email is argv[2].
import { buildTemplate } from '../lib/templates';
import { THEME_PRESETS } from '../lib/themes';
import { slugifyArticle } from '../lib/articles';

const email = process.argv[2];
if (!email) throw new Error('usage: seed-relic <user email>');
const q = (s: string) => `$q$${s}$q$`;
const doc: any = buildTemplate('comic-universe', 'Relic Stormer');
doc.theme = THEME_PRESETS.find((t) => t.preset === 'relic');
doc.brand.logoUrl = '/relic-stormer/logo.webp';
doc.brand.ctaLabel = 'Join the expedition';
doc.seo = { tagline: 'Expeditions, relics and lore from the world of Relic Stormer.', ogImage: '/relic-stormer/og.jpg', locale: 'en-GB' };
const home = doc.pages[0];
home.description = 'Relic Stormer: expeditions, relics and lore.';
Object.assign(home.sections[0].props, {
  eyebrow: 'Into the unknown', heading: 'Some doors were never meant to open.', subheading: 'Expeditions, relics and lore.',
  imageUrl: '/relic-stormer/hero.webp', imageAlt: 'Relic Stormer logo glowing in an ancient jungle temple',
  imageWidth: '2400', imageHeight: '1000', credit: 'From the mind of', creditName: 'Waheed',
});
home.sections[1].props.heading = 'Latest from the expedition';
Object.assign(home.sections[2].props, {
  eyebrow: 'Inside Relic Stormer', heading: 'Everything in the ruins',
  items: [
    { icon: 'Sparkles', title: 'Expeditions', text: 'Follow the journeys into forgotten places.' },
    { icon: 'Sparkles', title: 'Relics', text: 'The artefacts, their powers and their price.' },
    { icon: 'Sparkles', title: 'Lore', text: 'The history buried beneath it all.' },
  ],
});
Object.assign(home.sections[3].props, { text: 'Send us a find, a theory or a hello.' });
Object.assign(doc.pages[1].sections[0].props, { heading: 'About Relic Stormer', body: 'The home of Relic Stormer. Change this text in the editor.' });
const json = JSON.stringify(doc);
const cats = [['Expeditions', 'Journeys into forgotten places.'], ['Relics', 'Artefacts, powers and their price.'], ['Lore', 'The history buried beneath it all.'], ['Field Notes', 'Notes, maps and discoveries.']];
const out = ['begin;'];
out.push(`insert into public.sites (user_id, kind, name, subdomain, custom_domain, draft_json, published_json, published_at)
select id, 'builder', 'Relic Stormer', 'relic-stormer', 'relicstormer.com', ${q(json)}::jsonb, ${q(json)}::jsonb, now() from auth.users where email = ${q(email)} limit 1;`);
cats.forEach(([n, d], i) =>
  out.push(`insert into public.site_categories (site_id, name, slug, description, sort) select id, ${q(n)}, ${q(slugifyArticle(n))}, ${q(d)}, ${i} from public.sites where subdomain = 'relic-stormer';`));
out.push('commit;');
console.log(out.join('\n'));
