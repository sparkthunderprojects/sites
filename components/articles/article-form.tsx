'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, FileUp, Trash2 } from 'lucide-react';
import { deleteArticle, saveArticle, type ArticleInput } from '@/app/article-actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { parseMarkdownFile, slugifyArticle } from '@/lib/articles';
import { Markdown } from '@/lib/markdown';
import { auditArticle } from '@/lib/seo-audit';

export interface ArticleFormProps {
  siteId: string;
  articleId: string | null;
  initial: ArticleInput;
  categories: string[];
  liveBase: string;
}

function Counter({ value, max, min }: { value: string; max: number; min?: number }) {
  const n = value.length;
  const bad = n > max;
  return <span className={`text-xs ${bad ? 'text-destructive' : n >= (min ?? 0) ? 'text-muted-foreground' : 'text-amber-600'}`}>{n}/{max}</span>;
}

export function ArticleForm({ siteId, articleId, initial, categories, liveBase }: ArticleFormProps) {
  const router = useRouter();
  const [v, setV] = useState<ArticleInput>(initial);
  const [slugTouched, setSlugTouched] = useState(!!articleId);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof ArticleInput>(k: K, val: ArticleInput[K]) => setV((s) => ({ ...s, [k]: val }));

  const save = (status: 'draft' | 'published') => {
    setMsg(null);
    start(async () => {
      const res = await saveArticle(siteId, articleId, { ...v, status });
      if (!res.ok) return setMsg({ kind: 'err', text: res.error });
      setV((s) => ({ ...s, status, slug: res.slug }));
      setMsg({ kind: 'ok', text: status === 'published' ? 'Published.' : 'Saved as draft.' });
      if (!articleId) router.replace(`/dashboard/${siteId}/articles/${res.id}`);
      else router.refresh();
    });
  };

  const remove = () => {
    if (!articleId || !confirm('Delete this article? This cannot be undone.')) return;
    start(async () => {
      await deleteArticle(siteId, articleId);
      router.push(`/dashboard/${siteId}/articles`);
    });
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 500_000) return setMsg({ kind: 'err', text: 'That file is too large (500 KB max).' });
    const { meta, body } = parseMarkdownFile(await f.text());
    setV((s) => ({
      ...s,
      body,
      title: meta.title || s.title,
      excerpt: meta.excerpt || meta.description || s.excerpt,
      category: meta.category || s.category,
      tags: meta.tags || s.tags,
      authorName: meta.author || s.authorName,
      coverUrl: meta.cover || meta.image || s.coverUrl,
      slug: meta.slug ? slugifyArticle(meta.slug) : s.slug,
    }));
    setMsg({ kind: 'ok', text: 'Imported. Check the details, then save.' });
  };

  const audit = auditArticle({ ...v, slug: v.slug || slugifyArticle(v.title) });
  const slug = v.slug || slugifyArticle(v.title);
  const catSlug = slugifyArticle(v.category) || 'category';
  const path = `/${catSlug}/${slug || 'article-address'}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="a-title">Title</Label>
          <Input id="a-title" value={v.title} maxLength={160} placeholder="A headline people want to click"
            onChange={(e) => { set('title', e.target.value); if (!slugTouched) set('slug', slugifyArticle(e.target.value)); }} className="h-12 text-lg" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="a-excerpt">Excerpt <span className="font-normal text-muted-foreground">shown on cards and under the title</span></Label>
          <Textarea id="a-excerpt" value={v.excerpt} maxLength={400} rows={2} onChange={(e) => set('excerpt', e.target.value)} />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Body <span className="font-normal text-muted-foreground">Markdown</span></Label>
            <div className="flex items-center gap-1">
              <input ref={fileRef} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" className="sr-only" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
              <Button type="button" variant="ghost" size="sm" className="gap-1.5" onClick={() => fileRef.current?.click()}><FileUp className="h-4 w-4" /> Upload .md</Button>
              <Button type="button" variant={tab === 'write' ? 'secondary' : 'ghost'} size="sm" onClick={() => setTab('write')}>Write</Button>
              <Button type="button" variant={tab === 'preview' ? 'secondary' : 'ghost'} size="sm" onClick={() => setTab('preview')}>Preview</Button>
            </div>
          </div>
          {tab === 'write' ? (
            <Textarea value={v.body} onChange={(e) => set('body', e.target.value)} rows={26} className="font-mono text-sm leading-relaxed"
              placeholder={'## A heading\n\nWrite in Markdown. **Bold**, *italic*, [links](https://example.com), > quotes, - lists.\n\n![Alt text](https://image-url.jpg "Optional caption")'} />
          ) : (
            <div className="sp-root min-h-[30rem] rounded-lg border border-border bg-white p-8" style={{ ['--s-heading' as string]: 'inherit' }}>
              <div className="sp-prose">{v.body.trim() ? <Markdown source={v.body} /> : <p className="text-muted-foreground">Nothing to preview yet.</p>}</div>
            </div>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="a-faqs">FAQs <span className="font-normal text-muted-foreground">optional, earns rich results. Question on one line, answer below, blank line between pairs</span></Label>
          <Textarea id="a-faqs" value={v.faqs} rows={6} onChange={(e) => set('faqs', e.target.value)} placeholder={'How long does it last?\nUsually about eight hours.\n\nIs it vegan?\nYes.'} />
        </div>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
          <p className="text-sm font-medium">Status: <span className={v.status === 'published' ? 'text-emerald-600' : 'text-muted-foreground'}>{v.status === 'published' ? 'Published' : 'Draft'}</span></p>
          {msg ? <p role="status" className={`rounded-md px-3 py-2 text-sm ${msg.kind === 'ok' ? 'bg-accent/25' : 'bg-destructive/10 text-destructive'}`}>{msg.text}</p> : null}
          <div className="flex gap-2">
            <Button className="flex-1" disabled={pending} onClick={() => save('published')}>{v.status === 'published' ? 'Update' : 'Publish'}</Button>
            <Button variant="outline" disabled={pending} onClick={() => save('draft')}>{v.status === 'published' ? 'Unpublish' : 'Save draft'}</Button>
          </div>
          {articleId && v.status === 'published' && liveBase ? (
            <a className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline underline-offset-4" href={`${liveBase}${path}`} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" /> View live</a>
          ) : null}
          <p className="text-xs text-muted-foreground">Articles go live as soon as you publish. Your site itself must also be published.</p>
        </div>

        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div className="space-y-2">
            <Label htmlFor="a-cat">Category</Label>
            <Input id="a-cat" list="cats" value={v.category} maxLength={60} onChange={(e) => set('category', e.target.value)} placeholder="Beauty" />
            <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </div>
          <div className="space-y-2">
            <Label htmlFor="a-slug">Address</Label>
            <Input id="a-slug" value={v.slug} maxLength={100} onChange={(e) => { setSlugTouched(true); set('slug', slugifyArticle(e.target.value)); }} />
            <p className="break-all text-xs text-muted-foreground">{path}</p>
            {articleId ? <p className="text-xs text-muted-foreground">Changing a published address keeps the old link working automatically.</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="a-tags">Tags</Label>
            <Input id="a-tags" value={v.tags} onChange={(e) => set('tags', e.target.value)} placeholder="skincare, routine" />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div className="space-y-2">
            <Label htmlFor="a-cover">Cover image URL</Label>
            <Input id="a-cover" value={v.coverUrl} maxLength={500} onChange={(e) => set('coverUrl', e.target.value)} placeholder="https://…" />
            {v.coverUrl.startsWith('https://') ? <img src={v.coverUrl} alt="" className="aspect-[3/2] w-full rounded-md object-cover" /> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="a-alt">Image description <span className="font-normal text-muted-foreground">for accessibility and SEO</span></Label>
            <Input id="a-alt" value={v.coverAlt} maxLength={200} onChange={(e) => set('coverAlt', e.target.value)} />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div className="space-y-2">
            <Label htmlFor="a-author">Author</Label>
            <Input id="a-author" value={v.authorName} maxLength={80} onChange={(e) => set('authorName', e.target.value)} />
            <Textarea value={v.authorBio} rows={2} maxLength={400} placeholder="Short bio (optional)" onChange={(e) => set('authorBio', e.target.value)} />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <p className="text-sm font-semibold">Search appearance</p>
          <div className="rounded-md border border-border bg-white p-3 text-left">
            <p className="truncate text-xs text-emerald-700">{liveBase || 'yoursite'}{path}</p>
            <p className="truncate text-base leading-tight text-blue-700">{v.seoTitle || v.title || 'Article title'}</p>
            <p className="line-clamp-2 text-xs text-slate-600">{v.seoDescription || v.excerpt || 'Your meta description appears here.'}</p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between"><Label htmlFor="a-st">SEO title</Label><Counter value={v.seoTitle || v.title} max={60} /></div>
            <Input id="a-st" value={v.seoTitle} maxLength={120} placeholder={v.title} onChange={(e) => set('seoTitle', e.target.value)} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between"><Label htmlFor="a-sd">Meta description</Label><Counter value={v.seoDescription || v.excerpt} max={160} min={70} /></div>
            <Textarea id="a-sd" rows={3} value={v.seoDescription} maxLength={200} placeholder={v.excerpt} onChange={(e) => set('seoDescription', e.target.value)} />
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">SEO score</p>
            <span className={`text-lg font-semibold ${audit.score >= 80 ? 'text-emerald-600' : audit.score >= 55 ? 'text-amber-600' : 'text-destructive'}`}>{audit.score}/100</span>
          </div>
          <ul className="space-y-1.5">
            {audit.checks.map((c) => (
              <li key={c.label} className="text-xs">
                <span className={c.ok ? 'text-emerald-600' : 'text-muted-foreground'}>{c.ok ? '✓' : '○'} {c.label}</span>
                {!c.ok ? <span className="block pl-4 text-muted-foreground/80">{c.hint}</span> : null}
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-border pt-3">
            <Label htmlFor="a-canon">Canonical URL <span className="font-normal text-muted-foreground">only if this republishes content from elsewhere</span></Label>
            <Input id="a-canon" value={v.canonicalUrl} maxLength={500} placeholder="https://…" onChange={(e) => set('canonicalUrl', e.target.value)} />
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={v.noIndex} onChange={(e) => set('noIndex', e.target.checked)} /> Hide this article from search engines (noindex)</label>
          </div>
        </div>

        {articleId ? (
          <Button variant="ghost" className="w-full gap-2 text-destructive hover:text-destructive" disabled={pending} onClick={remove}><Trash2 className="h-4 w-4" /> Delete article</Button>
        ) : null}
      </aside>
    </div>
  );
}
