import { safeImage } from './doc';

export interface ArticleCard {
  category_slug: string;
  category_name: string;
  category_description?: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_url: string;
  cover_alt: string;
  author_name: string;
  author_bio?: string;
  no_index?: boolean;
  tags: string[];
  read_minutes: number;
  published_at: string;
  updated_at: string;
}

export interface ArticleFull extends ArticleCard {
  body: string;
  faqs: { q: string; a: string }[];
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  no_index: boolean;
}

export const articleHref = (basePath: string, c: Pick<ArticleCard, 'category_slug' | 'slug'>) =>
  `${basePath}/${c.category_slug}/${c.slug}`;

export function readingMinutes(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(120, Math.max(1, Math.round(words / 220)));
}

export function slugifyArticle(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function parseTags(raw: string): string[] {
  return [...new Set(raw.split(',').map((t) => t.trim().toLowerCase().slice(0, 40)).filter(Boolean))].slice(0, 12);
}

export function parseFaqs(raw: string): { q: string; a: string }[] {
  // Format: blocks separated by a blank line; first line is the question, the rest the answer.
  return raw
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      const [q, ...rest] = b.split('\n');
      return { q: q.replace(/^Q:\s*/i, '').trim().slice(0, 200), a: rest.join(' ').replace(/^A:\s*/i, '').trim().slice(0, 1000) };
    })
    .filter((f) => f.q && f.a)
    .slice(0, 20);
}

export function faqsToText(faqs: { q: string; a: string }[]): string {
  return faqs.map((f) => `${f.q}\n${f.a}`).join('\n\n');
}

/** Parses an uploaded .md file: optional "---" front matter (title, excerpt, category, tags, author, cover, slug) + body. */
export function parseMarkdownFile(text: string): { meta: Record<string, string>; body: string } {
  const m = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta: Record<string, string> = {};
  let body = text;
  if (m) {
    for (const line of m[1].split('\n')) {
      const i = line.indexOf(':');
      if (i > 0) meta[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
    }
    body = m[2];
  }
  if (!meta.title) {
    const h = body.match(/^#\s+(.+)$/m);
    if (h) {
      meta.title = h[1].trim();
      body = body.replace(h[0], '').trimStart();
    }
  }
  return { meta, body: body.trim() };
}

export function coverSrc(url: string): string {
  return safeImage(url);
}
