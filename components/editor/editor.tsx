'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  ArrowLeft, Check, ExternalLink, FileText, Inbox, LayoutDashboard, Layers, Loader2, Monitor, MousePointerClick, Newspaper, Palette, Settings2, Smartphone,
} from 'lucide-react';
import { changeSubdomain, deleteSite, publishSite, saveDraft, setCustomDomain, unpublishSite } from '@/app/actions';
import type { ArticleCard } from '@/lib/articles';
import { SiteView } from '@/components/site/site-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { BLOCKS, resolveProps, type PropValue } from '@/lib/blocks';
import type { SiteDoc } from '@/lib/doc';
import { siteUrl } from '@/lib/site-url';
import { googleFontsHref } from '@/lib/themes';
import { cn } from '@/lib/utils';
import { FieldEditor } from './fields';
import { PagesPanel, SectionsPanel, ThemePanel } from './panels';

type Tab = 'pages' | 'sections' | 'theme' | 'site';
type Status = 'saved' | 'saving' | 'dirty' | 'error';

export interface EditorProps {
  siteId: string;
  initialDoc: SiteDoc;
  subdomain: string;
  publishedAt: number | null;
  rootDomain: string;
  inbox: number;
  articles?: ArticleCard[];
  customDomain?: string;
}

const TABS: { id: Tab; label: string; icon: typeof Layers }[] = [
  { id: 'pages', label: 'Pages', icon: FileText },
  { id: 'sections', label: 'Sections', icon: Layers },
  { id: 'theme', label: 'Theme', icon: Palette },
  { id: 'site', label: 'Site', icon: Settings2 },
];

export function Editor({ siteId, initialDoc, subdomain: initialSub, publishedAt: initialPublished, rootDomain, inbox, articles, customDomain }: EditorProps) {
  const [doc, setDoc] = useState<SiteDoc>(initialDoc);
  const [activeId, setActiveId] = useState(initialDoc.pages[0].id);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('sections');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [status, setStatus] = useState<Status>('saved');
  const [errorMsg, setErrorMsg] = useState('');
  const [publishedAt, setPublishedAt] = useState(initialPublished);
  const [subdomain, setSubdomain] = useState(initialSub);
  const [publishing, startPublish] = useTransition();
  const [flash, setFlash] = useState('');

  const page = doc.pages.find((p) => p.id === activeId) ?? doc.pages[0];
  const selected = page.sections.find((s) => s.id === selectedId) ?? null;

  const mutate = useCallback((fn: (d: SiteDoc) => void) => {
    setDoc((d) => {
      const next = structuredClone(d);
      fn(next);
      return next;
    });
    setStatus('dirty');
  }, []);

  // Autosave (debounced)
  const first = useRef(true);
  const latest = useRef(doc);
  latest.current = doc;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setStatus('dirty');
    const t = setTimeout(async () => {
      setStatus('saving');
      const res = await saveDraft(siteId, latest.current);
      if (res.ok) { setStatus((s) => (latest.current === doc ? 'saved' : s)); setErrorMsg(''); }
      else { setStatus('error'); setErrorMsg(res.error); }
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, siteId]);

  // Warn on unsaved changes
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (status === 'dirty' || status === 'saving') e.preventDefault(); };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [status]);

  // Keep the active page valid if pages are deleted
  useEffect(() => {
    if (!doc.pages.some((p) => p.id === activeId)) setActiveId(doc.pages[0].id);
  }, [doc.pages, activeId]);

  function publish() {
    startPublish(async () => {
      const res = await publishSite(siteId, doc);
      if (res.ok) {
        setPublishedAt(res.updatedAt);
        setStatus('saved');
        setErrorMsg('');
        setFlash('Published');
        setTimeout(() => setFlash(''), 3500);
      } else {
        setStatus('error');
        setErrorMsg(res.error);
      }
    });
  }

  // Preview link handling: never navigate away, but switch pages for internal links
  function onPreviewClick(e: React.MouseEvent) {
    const a = (e.target as HTMLElement).closest('a');
    if (!a) return;
    e.preventDefault();
    const href = a.getAttribute('href') ?? '';
    if (href.startsWith('/') && !href.startsWith('//')) {
      const slug = href.slice(1).split(/[?#]/)[0];
      const target = doc.pages.find((p) => p.slug === slug);
      if (target) { setActiveId(target.id); setSelectedId(null); }
    }
  }

  const liveUrl = siteUrl(subdomain, rootDomain);
  const isLive = !!publishedAt;
  const fonts = useMemo(() => googleFontsHref(doc.theme), [doc.theme]);

  const statusLabel =
    status === 'saving' ? 'Saving…' : status === 'dirty' ? 'Unsaved changes' : status === 'error' ? 'Could not save' : 'All changes saved';

  return (
    <div className="flex h-screen flex-col bg-secondary/50">
      <link rel="stylesheet" href={fonts} precedence="default" />

      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background px-3">
        <Button asChild variant="ghost" size="sm" className="gap-1.5"><Link href="/dashboard"><ArrowLeft className="h-4 w-4" /> Sites</Link></Button>
        <div className="hidden min-w-0 items-center gap-3 sm:flex">
          <span className="truncate text-sm font-semibold">{doc.brand.name}</span>
          <span
            className={cn('flex items-center gap-1.5 text-xs', status === 'error' ? 'text-destructive' : 'text-muted-foreground')}
            title={errorMsg}
            role="status"
          >
            {status === 'saving' ? <Loader2 className="h-3 w-3 animate-spin" /> : status === 'saved' ? <Check className="h-3 w-3" /> : null}
            {statusLabel}
          </span>
        </div>

        <div className="mx-auto flex items-center rounded-lg border border-border bg-secondary p-0.5">
          {([['desktop', Monitor], ['mobile', Smartphone]] as const).map(([d, Icon]) => (
            <button
              key={d}
              type="button"
              aria-label={`${d} preview`}
              aria-pressed={device === d}
              onClick={() => setDevice(d)}
              className={cn('rounded-md px-3 py-1.5 transition-colors', device === d ? 'bg-background shadow-sm' : 'text-muted-foreground')}
            ><Icon className="h-4 w-4" /></button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href={`/dashboard/${siteId}/admin`}><LayoutDashboard className="h-4 w-4" /><span className="hidden md:inline">Admin</span></Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link href={`/dashboard/${siteId}/articles`}><Newspaper className="h-4 w-4" /><span className="hidden md:inline">Articles</span></Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link href={`/dashboard/${siteId}/submissions`}><Inbox className="h-4 w-4" /><span className="hidden md:inline">Messages</span>{inbox ? <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-foreground">{inbox}</span> : null}</Link>
          </Button>
          {isLive ? (
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <a href={liveUrl} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" /><span className="hidden md:inline">View live</span></a>
            </Button>
          ) : null}
          <Button size="sm" onClick={publish} disabled={publishing || status === 'saving'} className="min-w-[110px]">
            {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : flash || (isLive ? 'Publish changes' : 'Publish')}
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Left sidebar */}
        <aside className="flex w-[300px] shrink-0 flex-col border-r border-border bg-background">
          <div className="grid grid-cols-4 border-b border-border" role="tablist">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  'flex flex-col items-center gap-1 border-b-2 px-1 py-3 text-[11px] font-medium transition-colors',
                  tab === id ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              ><Icon className="h-4 w-4" />{label}</button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {tab === 'pages' ? <PagesPanel doc={doc} activeId={page.id} onActivate={(id) => { setActiveId(id); setSelectedId(null); }} mutate={mutate} /> : null}
            {tab === 'sections' ? (
              <>
                <p className="px-4 pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{page.title}</p>
                <SectionsPanel page={page} selectedId={selectedId} onSelect={setSelectedId} mutate={mutate} />
              </>
            ) : null}
            {tab === 'theme' ? <ThemePanel theme={doc.theme} mutate={mutate} /> : null}
            {tab === 'site' ? (
              <SitePanel
                doc={doc} mutate={mutate} siteId={siteId} subdomain={subdomain} rootDomain={rootDomain}
                isLive={isLive} onSubdomain={setSubdomain} customDomain={customDomain ?? ''}
                onUnpublish={async () => { await unpublishSite(siteId); setPublishedAt(null); }}
              />
            ) : null}
          </div>
        </aside>

        {/* Preview */}
        <main className="min-w-0 flex-1 overflow-auto p-4 sm:p-6" onClick={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}>
          <div
            className={cn('mx-auto overflow-hidden rounded-xl border border-border bg-background shadow-xl transition-[width] duration-300', device === 'mobile' ? 'w-[390px]' : 'w-full max-w-[1280px]')}
            style={{ height: 'calc(100vh - 7rem)' }}
          >
            <div className="h-full overflow-y-auto" onClickCapture={onPreviewClick}>
              <SiteView doc={doc} page={page} siteId={siteId} basePath="" articles={articles} editor={{ selectedId, onSelect: (id) => { setSelectedId(id); setTab('sections'); } }} />
            </div>
          </div>
        </main>

        {/* Inspector */}
        <aside className="hidden w-[320px] shrink-0 flex-col border-l border-border bg-background lg:flex">
          {selected ? (
            <>
              <div className="border-b border-border px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Editing</p>
                <p className="text-sm font-semibold">{BLOCKS[selected.type].label}</p>
              </div>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
                {BLOCKS[selected.type].fields.map((def) => (
                  <FieldEditor
                    key={`${selected.id}-${def.key}`}
                    def={def}
                    value={resolveProps(selected)[def.key]}
                    onChange={(v: PropValue) =>
                      mutate((d) => {
                        const p = d.pages.find((x) => x.id === page.id);
                        const b = p?.sections.find((x) => x.id === selected.id);
                        if (b) b.props = { ...b.props, [def.key]: v };
                      })
                    }
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-8 text-center">
              <div>
                <MousePointerClick className="mx-auto mb-4 h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-medium">Select a section</p>
                <p className="mt-1 text-xs text-muted-foreground">Click anything in the preview to edit its content here.</p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function SitePanel({
  doc, mutate, siteId, subdomain, rootDomain, isLive, onSubdomain, onUnpublish, customDomain,
}: {
  customDomain: string;
  doc: SiteDoc;
  mutate: (fn: (d: SiteDoc) => void) => void;
  siteId: string;
  subdomain: string;
  rootDomain: string;
  isLive: boolean;
  onSubdomain: (s: string) => void;
  onUnpublish: () => Promise<void>;
}) {
  const [sub, setSub] = useState(subdomain);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dom, setDom] = useState(customDomain);
  const [domMsg, setDomMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function saveDomain() {
    setBusy(true);
    const res = await setCustomDomain(siteId, dom);
    setBusy(false);
    if (res.ok) { setDom(res.domain ?? ''); setDomMsg({ ok: true, text: res.domain ? 'Saved. Point the domain at Sparksite to go live.' : 'Domain removed.' }); }
    else setDomMsg({ ok: false, text: res.error ?? 'Could not save.' });
  }

  async function saveSub() {
    setBusy(true);
    const res = await changeSubdomain(siteId, sub);
    setBusy(false);
    if (res.ok && res.subdomain) { onSubdomain(res.subdomain); setMsg({ ok: true, text: 'Address updated.' }); }
    else setMsg({ ok: false, text: res.error ?? 'Could not update.' });
  }

  return (
    <div className="space-y-6 p-4">
      <div className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Brand</p>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Site name</Label>
          <Input className="h-9 text-sm" value={doc.brand.name} maxLength={60} onChange={(e) => mutate((d) => { d.brand.name = e.target.value || 'Untitled'; })} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Logo image URL (optional)</Label>
          <Input className="h-9 text-sm" value={doc.brand.logoUrl} maxLength={500} placeholder="https://…" onChange={(e) => mutate((d) => { d.brand.logoUrl = e.target.value; })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Menu button</Label>
            <Input className="h-9 text-sm" value={doc.brand.ctaLabel} maxLength={40} placeholder="Contact" onChange={(e) => mutate((d) => { d.brand.ctaLabel = e.target.value; })} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Button link</Label>
            <Input className="h-9 text-sm" value={doc.brand.ctaHref} maxLength={500} placeholder="/contact" onChange={(e) => mutate((d) => { d.brand.ctaHref = e.target.value; })} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Footer text</Label>
          <Textarea rows={2} className="text-sm" maxLength={300} value={doc.footerText} onChange={(e) => mutate((d) => { d.footerText = e.target.value; })} />
        </div>
      </div>

      <div className="space-y-3 border-t border-border pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Search &amp; social</p>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Tagline (home page title and description fallback)</Label>
          <Input className="h-9 text-sm" maxLength={120} value={doc.seo?.tagline ?? ''} onChange={(e) => mutate((d) => { d.seo = { ...d.seo, tagline: e.target.value }; })} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Social share image URL (1200×630)</Label>
          <Input className="h-9 text-sm" maxLength={500} placeholder="https://…" value={doc.seo?.ogImage ?? ''} onChange={(e) => mutate((d) => { d.seo = { ...d.seo, ogImage: e.target.value }; })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">X / Twitter handle</Label>
            <Input className="h-9 text-sm" maxLength={15} placeholder="yourbrand" value={doc.seo?.twitter ?? ''} onChange={(e) => mutate((d) => { d.seo = { ...d.seo, twitter: e.target.value.replace(/^@/, '') }; })} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Language</Label>
            <Input className="h-9 text-sm" maxLength={11} placeholder="en-GB" value={doc.seo?.locale ?? ''} onChange={(e) => mutate((d) => { d.seo = { ...d.seo, locale: e.target.value }; })} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Social profiles (one https:// link per line)</Label>
          <Textarea rows={3} className="text-sm" value={(doc.seo?.sameAs ?? []).join('\n')}
            onChange={(e) => mutate((d) => { d.seo = { ...d.seo, sameAs: e.target.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 10) }; })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Google verification</Label>
            <Input className="h-9 text-sm" maxLength={120} value={doc.seo?.googleVerification ?? ''} onChange={(e) => mutate((d) => { d.seo = { ...d.seo, googleVerification: e.target.value.trim() }; })} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Bing verification</Label>
            <Input className="h-9 text-sm" maxLength={120} value={doc.seo?.bingVerification ?? ''} onChange={(e) => mutate((d) => { d.seo = { ...d.seo, bingVerification: e.target.value.trim() }; })} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={!!doc.seo?.noindex} onChange={(e) => mutate((d) => { d.seo = { ...d.seo, noindex: e.target.checked }; })} /> Hide the whole site from search engines</label>
      </div>

      <div className="space-y-3 border-t border-border pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Address</p>
        <div className="flex items-center gap-2">
          <Input className="h-9 text-sm" value={sub} onChange={(e) => { setSub(e.target.value.toLowerCase()); setMsg(null); }} />
          <Button size="sm" variant="outline" onClick={saveSub} disabled={busy || sub === subdomain}>Save</Button>
        </div>
        <p className="break-all text-xs text-muted-foreground">{rootDomain ? `${sub}.${rootDomain}` : `…/s/${sub}`}</p>
        {msg ? <p className={cn('text-xs', msg.ok ? 'text-green-700' : 'text-destructive')}>{msg.text}</p> : null}
      </div>

      <div className="space-y-3 border-t border-border pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Custom domain</p>
        <div className="flex items-center gap-2">
          <Input className="h-9 text-sm" value={dom} placeholder="example.com" onChange={(e) => { setDom(e.target.value); setDomMsg(null); }} />
          <Button size="sm" variant="outline" onClick={saveDomain} disabled={busy || dom === customDomain}>Save</Button>
        </div>
        <p className="text-xs text-muted-foreground">Use the bare domain. The www version redirects to it. The site must be published.</p>
        {domMsg ? <p className={cn('text-xs', domMsg.ok ? 'text-green-700' : 'text-destructive')}>{domMsg.text}</p> : null}
      </div>

      <div className="space-y-3 border-t border-border pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Danger zone</p>
        {isLive ? (
          <Button variant="outline" size="sm" className="w-full" onClick={() => { if (confirm('Take this site offline? Your draft is kept.')) void onUnpublish(); }}>
            Unpublish site
          </Button>
        ) : null}
        <Button
          variant="outline" size="sm" className="w-full text-destructive"
          onClick={() => { if (confirm('Delete this site and all its messages? This cannot be undone.')) void deleteSite(siteId); }}
        >Delete site</Button>
      </div>
    </div>
  );
}
