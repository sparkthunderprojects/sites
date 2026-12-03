export interface AuditInput {
  title: string; seoTitle: string; excerpt: string; seoDescription: string; body: string;
  coverUrl: string; coverAlt: string; authorName: string; tags: string; faqs: string; slug: string;
}
export interface AuditCheck { label: string; ok: boolean; hint: string; weight: number }

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function auditArticle(a: AuditInput): { score: number; checks: AuditCheck[] } {
  const title = a.seoTitle || a.title;
  const desc = a.seoDescription || a.excerpt;
  const words = wordCount(a.body);
  const h2s = (a.body.match(/^#{1,2}\s+\S/gm) ?? []).length;
  const images = [...a.body.matchAll(/!\[([^\]]*)\]\(/g)];
  const links = (a.body.match(/\]\((\/|https?:\/\/)[^)]+\)/g) ?? []).length;
  const checks: AuditCheck[] = [
    { label: 'Title is 30–60 characters', ok: title.length >= 30 && title.length <= 60, hint: `Now ${title.length}. Search results cut titles around 60.`, weight: 12 },
    { label: 'Meta description is 70–160 characters', ok: desc.length >= 70 && desc.length <= 160, hint: `Now ${desc.length}. Write a sentence that earns the click.`, weight: 12 },
    { label: 'Address is short and readable', ok: !!a.slug && a.slug.length <= 60, hint: 'Aim for under 60 characters.', weight: 6 },
    { label: 'At least 600 words', ok: words >= 600, hint: `Now ${words}. Thin pages rarely rank.`, weight: 14 },
    { label: 'Has 3+ section headings', ok: h2s >= 3, hint: 'Break the article up with headings. They become the contents list.', weight: 10 },
    { label: 'Cover image with description', ok: !!a.coverUrl && a.coverAlt.trim().length >= 5, hint: 'Add a cover image and describe it in the alt box.', weight: 10 },
    { label: 'Inline images all have alt text', ok: images.every((m) => m[1].trim().length >= 3), hint: 'Every ![alt](url) needs a description.', weight: 6 },
    { label: 'Links to other pages', ok: links >= 2, hint: 'Add two or more links, ideally to your other articles.', weight: 8 },
    { label: 'Author named', ok: !!a.authorName.trim(), hint: 'Named authors build trust and unlock author schema.', weight: 6 },
    { label: 'Tags added', ok: a.tags.split(',').filter((t) => t.trim()).length >= 2, hint: 'Add two or more tags.', weight: 6 },
    { label: 'FAQ added', ok: a.faqs.trim().length > 20, hint: 'FAQs can earn rich results.', weight: 10 },
  ];
  const total = checks.reduce((n, c) => n + c.weight, 0);
  const got = checks.reduce((n, c) => n + (c.ok ? c.weight : 0), 0);
  return { score: Math.round((got / total) * 100), checks };
}
