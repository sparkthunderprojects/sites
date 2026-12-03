import { createBlock, newId, type Block, type BlockType, type BlockProps } from './blocks';
import type { Page, SiteDoc } from './doc';
import { THEME_PRESETS } from './themes';
import { PETTY } from './petty-hero';

export interface TemplateMeta {
  id: string;
  name: string;
  blurb: string;
}

export const TEMPLATES: TemplateMeta[] = [
  { id: 'launch', name: 'Launch page', blurb: 'One page that explains an idea and collects interest.' },
  { id: 'studio', name: 'Creative studio', blurb: 'A portfolio for designers, photographers and makers.' },
  { id: 'local', name: 'Local business', blurb: 'Services, story and a way to get in touch.' },
  { id: 'petty-society', name: 'Editorial magazine', blurb: 'Magazine homepage with articles, categories and SEO. Comes with the Petty Society stories.' },
  { id: 'comic-universe', name: 'Comic universe', blurb: 'Dark, bold fan-universe site with a banner hero, villains, origins and rankings.' },
  { id: 'blank', name: 'Blank', blurb: 'Start from nothing and add your own sections.' },
];

function block(type: BlockType, props: BlockProps = {}): Block {
  const b = createBlock(type);
  b.props = { ...b.props, ...props };
  return b;
}

function page(slug: string, title: string, sections: Block[], inNav = true, description = ''): Page {
  return { id: newId(), slug, title, description, inNav, sections };
}

const preset = (id: string) => THEME_PRESETS.find((t) => t.preset === id) ?? THEME_PRESETS[0];

export function buildTemplate(id: string, siteName: string): SiteDoc {
  const year = new Date().getFullYear();
  const base = {
    brand: { name: siteName, logoUrl: '', ctaLabel: '', ctaHref: '' },
    footerText: `© ${year} ${siteName}. All rights reserved.`,
  };

  switch (id) {
    case 'petty-society':
      return {
        ...base,
        brand: { ...base.brand, ctaLabel: 'Subscribe', ctaHref: '#contact' },
        theme: preset('editorial'),
        pages: [
          page('', 'Home', [
            block('hero', {
              eyebrow: 'The August Issue',
              heading: PETTY.hero.title,
              subheading: PETTY.hero.excerpt,
              primaryLabel: 'Read the latest',
              primaryHref: '#articles',
              style: 'image',
              imageUrl: PETTY.hero.image,
              align: 'left',
            }),
            block('articles', { eyebrow: 'Latest', heading: 'Latest stories', layout: 'featured', count: '6' }),
            block('articles', { eyebrow: 'Beauty', heading: 'Rituals and skin', layout: 'grid', count: '3', category: 'beauty' }),
            block('articles', { eyebrow: 'Makeup', heading: 'The new architecture of the face', layout: 'list', count: '4', category: 'makeup' }),
            block('split', {
              eyebrow: 'Miss Petty \u00d7 Petty Society',
              heading: 'Where the brand meets the story',
              body: 'Every product has a philosophy. Every look has a lineage. Petty Society is where craft becomes culture, told by the editors, artists and faces who shape it.',
              imageUrl: 'https://images.pexels.com/photos/10464307/pexels-photo-10464307.jpeg?auto=compress&cs=tinysrgb&h=900&w=1600',
              imageAlt: 'Fashion portrait of a woman with colorful makeup and artistic clothing',
              imageSide: 'right',
              ctaLabel: 'Discover Miss Petty',
              ctaHref: '#',
            }),
            block('contact', {
              heading: 'Stay in the loop',
              text: 'Send us a note, a story idea or a hello. We read everything.',
              buttonLabel: 'Send',
            }),
          ], true, `${siteName} is an editorial home for beauty, makeup, trends and the people behind them.`),
          page('about', 'About', [
            block('text', {
              eyebrow: 'About',
              heading: `About ${siteName}`,
              body: 'We tell stories about beauty: the craft, the culture and the people who make it. Change this text in the editor.',
            }),
          ], true, `About ${siteName}.`),
        ],
      };
    case 'comic-universe':
      return {
        ...base,
        brand: { ...base.brand, logoUrl: '/ace-antagonists/logo.webp', ctaLabel: 'Subscribe', ctaHref: '#contact' },
        theme: preset('villain'),
        footerLogos: [
          { src: '/ace-antagonists/sparkthunder.webp', alt: 'Sparkthunder', href: 'https://sparkthunder.com' },
          { src: '/ace-antagonists/knightverge.webp', alt: 'Knightverge', href: 'https://knightverge.com' },
        ],
        seo: { tagline: 'Villains, origins, lore and rankings from the first comic universe.', ogImage: '/ace-antagonists/og.jpg', locale: 'en-GB' },
        pages: [
          page('', 'Home', [
            block('hero', {
              eyebrow: 'The first comic universe',
              heading: 'Every great story needs a great villain.',
              subheading: 'Origins, rivalries, lore and rankings of the antagonists who run the universe.',
              primaryLabel: 'Read the latest',
              primaryHref: '#articles',
              style: 'banner',
              imageUrl: '/ace-antagonists/hero-wide-2.webp',
              imageAlt: 'Ace Antagonists logo: a chrome double-A emblem with a red blade streak',
              credit: 'From the mind of',
              creditName: 'Waheed',
              align: 'center',
            }),
            block('articles', { eyebrow: 'Latest', heading: 'Latest from the universe', layout: 'featured', count: '6' }),
            block('features', {
              eyebrow: 'Inside Ace Antagonists',
              heading: 'Everything on the villains',
              items: [
                { icon: 'Sparkles', title: 'Villains', text: 'Deep profiles of the antagonists, their powers and their plans.' },
                { icon: 'Sparkles', title: 'Origins & lore', text: 'How they began, who they fought and how the universe fits together.' },
                { icon: 'Sparkles', title: 'Rankings', text: 'The strongest, the smartest and the most dangerous, argued out.' },
              ],
            }),
            block('contact', { heading: 'Stay in the loop', text: 'Send us a theory, a story idea or a hello.', buttonLabel: 'Send' }),
          ], true, `${siteName}: villains, origins, lore and rankings from the first comic universe.`),
          page('about', 'About', [
            block('text', { eyebrow: 'About', heading: `About ${siteName}`, body: 'The home of the first comic universe\u2019s antagonists. Change this text in the editor.' }),
          ], true, `About ${siteName}.`),
        ],
      };
    case 'launch':
      return {
        ...base,
        brand: { ...base.brand, ctaLabel: 'Join the list', ctaHref: '#contact' },
        theme: preset('midnight'),
        pages: [
          page('', 'Home', [
            block('hero', {
              eyebrow: 'Coming soon',
              heading: 'The calmer way to run your week',
              subheading: `${siteName} turns scattered to-dos into one clear plan. Join the list to be first through the door.`,
              primaryLabel: 'Join the list',
              primaryHref: '#contact',
              secondaryLabel: 'See how it works',
              secondaryHref: '#features',
              align: 'center',
            }),
            block('features', {
              eyebrow: 'How it works',
              heading: 'Three ideas, one calm app',
              items: [
                { icon: 'Zap', title: 'Capture fast', text: 'Get anything out of your head in a couple of seconds.' },
                { icon: 'Clock', title: 'Plan gently', text: 'Drag tasks into a week that actually fits your energy.' },
                { icon: 'Check', title: 'Finish things', text: 'See what is done, what moved, and what can wait.' },
              ],
            }),
            block('split', {
              eyebrow: 'Why we built it',
              heading: 'Because to-do lists should not feel like homework',
              body: 'We were tired of apps that shout. So we made one that whispers: fewer buttons, softer colours and a clear answer to what next.',
              imageSide: 'left',
            }),
            block('testimonials', {
              heading: 'Early whispers',
              items: [
                { quote: 'The first planner I have kept using past February.', name: 'Maya', role: 'Beta tester' },
                { quote: 'Feels like exhaling.', name: 'Jonas', role: 'Beta tester' },
              ],
            }),
            block('faq', {
              heading: 'Questions',
              items: [
                { q: 'When does it launch?', a: 'Early next year. List members get access first.' },
                { q: 'Will it be free?', a: 'There will be a generous free plan.' },
              ],
            }),
            block('contact', {
              heading: 'Join the list',
              text: 'Leave your details and we will write when the doors open.',
              buttonLabel: 'Count me in',
              successMessage: 'You are on the list. Talk soon.',
            }),
          ]),
        ],
      };
    case 'studio':
      return {
        ...base,
        brand: { ...base.brand, ctaLabel: 'Work with us', ctaHref: '/contact' },
        theme: preset('linen'),
        pages: [
          page('', 'Work', [
            block('hero', {
              eyebrow: 'Independent design studio',
              heading: 'Thoughtful design for brave small brands',
              subheading: `${siteName} shapes identities, websites and packaging with a lot of care and a little mischief.`,
              primaryLabel: 'Start a project',
              primaryHref: '/contact',
              secondaryLabel: 'About the studio',
              secondaryHref: '/about',
              style: 'plain',
            }),
            block('gallery', {
              heading: 'Selected work',
              items: [
                { imageUrl: '', caption: 'Bramble & Co. identity' },
                { imageUrl: '', caption: 'Fieldnotes packaging' },
                { imageUrl: '', caption: 'Harbour Café website' },
                { imageUrl: '', caption: 'Moth Records poster series' },
                { imageUrl: '', caption: 'Lumen Studio brand book' },
                { imageUrl: '', caption: 'Orchard Press editorial' },
              ],
            }),
            block('testimonials', {
              heading: 'Kind words',
              items: [
                { quote: 'They understood our brand before we did.', name: 'Priya N.', role: 'Founder, Bramble & Co.' },
                { quote: 'Calm, quick and wonderfully clear.', name: 'Tom A.', role: 'Owner, Harbour Café' },
              ],
            }),
            block('cta', { heading: 'Have something in mind?', text: 'We take on a handful of projects each season.', buttonLabel: 'Start a conversation', buttonHref: '/contact' }),
          ], true, 'Selected work from an independent design studio.'),
          page('about', 'About', [
            block('split', {
              eyebrow: 'The studio',
              heading: 'Small team, big care',
              body: 'We are a team of three designers who believe good work comes from good questions. We work with founders, makers and cultural organisations.',
              imageSide: 'right',
            }),
            block('stats', {
              items: [
                { value: '12', label: 'Years in practice' },
                { value: '140+', label: 'Projects shipped' },
                { value: '3', label: 'People, no layers' },
              ],
            }),
            block('text', {
              heading: 'How we work',
              body: 'We start with a conversation, then a small paid discovery sprint, then a clear plan.\n\nYou always know what is happening and what it costs.',
            }),
          ], true, 'About the studio.'),
          page('contact', 'Contact', [
            block('contact', { heading: 'Start a project', text: 'Tell us a little about what you are making.', email: 'hello@example.com', buttonLabel: 'Send' }),
          ], true, 'Get in touch.'),
        ],
      };
    case 'local':
      return {
        ...base,
        brand: { ...base.brand, ctaLabel: 'Book a visit', ctaHref: '/contact' },
        theme: preset('forest'),
        pages: [
          page('', 'Home', [
            block('hero', {
              eyebrow: 'Family run since 2011',
              heading: `${siteName}, done properly`,
              subheading: 'Friendly, honest service from people who live down the road.',
              primaryLabel: 'Book a visit',
              primaryHref: '/contact',
              secondaryLabel: 'Our services',
              secondaryHref: '/services',
            }),
            block('stats', {
              items: [
                { value: '13', label: 'Years in business' },
                { value: '2,400', label: 'Customers served' },
                { value: '4.9', label: 'Average rating' },
              ],
            }),
            block('features', {
              eyebrow: 'Why people choose us',
              heading: 'The small things, done well',
              items: [
                { icon: 'Clock', title: 'On time', text: 'We turn up when we say we will.' },
                { icon: 'Shield', title: 'Guaranteed', text: 'If something is not right, we put it right.' },
                { icon: 'Heart', title: 'Local', text: 'We know the area and the people in it.' },
              ],
            }),
            block('testimonials', {}),
            block('cta', { heading: 'Let us take care of it', buttonLabel: 'Get in touch', buttonHref: '/contact' }),
          ]),
          page('services', 'Services', [
            block('features', {
              eyebrow: 'What we offer',
              heading: 'Services',
              columns: '2',
              items: [
                { icon: 'Briefcase', title: 'Standard service', text: 'Describe your most popular service here.' },
                { icon: 'Star', title: 'Premium service', text: 'Describe your higher-end option here.' },
                { icon: 'Leaf', title: 'Seasonal offer', text: 'Describe a limited-time offer here.' },
                { icon: 'Phone', title: 'Call-outs', text: 'Say how quickly you can respond.' },
              ],
            }),
            block('faq', {}),
          ], true, 'What we offer.'),
          page('contact', 'Contact', [
            block('contact', { heading: 'Book a visit', text: 'Leave your details and we will call you back the same day.', phone: '01234 567 890', address: '1 High Street\nYour Town', buttonLabel: 'Request a call back' }),
          ], true, 'Get in touch.'),
        ],
      };
    default:
      return {
        ...base,
        theme: preset('ink-spark'),
        pages: [page('', 'Home', [block('hero')])],
      };
  }
}
