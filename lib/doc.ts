import { z } from 'zod';
import { BLOCKS, newId, type Block } from './blocks';
import { FONTS, THEME_PRESETS, type Theme } from './themes';

export interface Page {
  id: string;
  slug: string; // '' for the home page
  title: string;
  description: string;
  inNav: boolean;
  sections: Block[];
}

export interface SiteDoc {
  brand: { name: string; logoUrl: string; ctaLabel: string; ctaHref: string };
  theme: Theme;
  footerText: string;
  pages: Page[];
}

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const fontKey = z.enum(Object.keys(FONTS) as [keyof typeof FONTS, ...(keyof typeof FONTS)[]]);

const propValue = z.union([
  z.string().max(6000),
  z.array(z.record(z.string().max(40), z.string().max(3000))).max(30),
]);

const blockSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.enum(Object.keys(BLOCKS) as [keyof typeof BLOCKS, ...(keyof typeof BLOCKS)[]]),
  props: z.record(z.string().max(40), propValue),
});

const pageSchema = z.object({
  id: z.string().min(1).max(40),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$|^$/).max(40),
  title: z.string().min(1).max(80),
  description: z.string().max(300),
  inNav: z.boolean(),
  sections: z.array(blockSchema).max(40),
});

export const docSchema = z
  .object({
    brand: z.object({
      name: z.string().min(1).max(60),
      logoUrl: z.string().max(500),
      ctaLabel: z.string().max(40),
      ctaHref: z.string().max(500),
    }),
    theme: z.object({
      preset: z.string().max(40),
      primary: hex,
      accent: hex,
      background: hex,
      foreground: hex,
      headingFont: fontKey,
      bodyFont: fontKey,
      radius: z.enum(['sharp', 'soft', 'round']),
    }),
    footerText: z.string().max(300),
    pages: z.array(pageSchema).min(1).max(20),
  })
  .superRefine((doc, ctx) => {
    if (doc.pages[0].slug !== '') {
      ctx.addIssue({ code: 'custom', message: 'The first page must be the home page.' });
    }
    const slugs = new Set<string>();
    for (const p of doc.pages) {
      if (slugs.has(p.slug)) ctx.addIssue({ code: 'custom', message: `Duplicate page address "${p.slug}".` });
      slugs.add(p.slug);
    }
  });

export function parseDoc(input: unknown): SiteDoc | null {
  if (!input) return null;
  try {
    const res = docSchema.safeParse(typeof input === 'string' ? JSON.parse(input) : input);
    return res.success ? (res.data as SiteDoc) : null;
  } catch {
    return null;
  }
}

export function emptyDoc(name: string): SiteDoc {
  return {
    brand: { name, logoUrl: '', ctaLabel: '', ctaHref: '' },
    theme: THEME_PRESETS[0],
    footerText: `© ${new Date().getFullYear()} ${name}`,
    pages: [
      { id: newId(), slug: '', title: 'Home', description: '', inNav: true, sections: [] },
    ],
  };
}

export function findPage(doc: SiteDoc, slug: string): Page | undefined {
  return doc.pages.find((p) => p.slug === slug);
}

/** Only allow links that cannot execute script. */
export function safeUrl(raw: string | undefined): string {
  const v = (raw ?? '').trim();
  if (!v) return '#';
  if (v.startsWith('#') || v.startsWith('/')) return v.startsWith('//') ? '#' : v;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return v;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(v)) return `https://${v}`;
  return '#';
}

export function safeImage(raw: string | undefined): string {
  const v = (raw ?? '').trim();
  return /^https?:\/\//i.test(v) ? v : '';
}

export const RESERVED_SUBDOMAINS = new Set([
  'www', 'app', 'api', 'admin', 'dashboard', 'login', 'signup', 'mail', 'static', 'assets',
  's', 'sites', 'help', 'support', 'blog', 'docs', 'status', 'billing', 'cdn', 'test', 'demo',
]);

export function validSubdomain(v: string): string | null {
  if (!/^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])$/.test(v)) {
    return 'Use 3 to 30 lowercase letters, numbers or hyphens.';
  }
  if (RESERVED_SUBDOMAINS.has(v)) return 'That address is reserved.';
  return null;
}

export function slugify(v: string): string {
  return v
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}
