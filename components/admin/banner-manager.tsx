'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { saveBanners } from '@/app/banner-actions';
import { ScaledFrame } from '@/components/app/scaled-frame';
import { SiteView } from '@/components/site/site-view';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { BANNER_KINDS, bannerStatus, newBanner, type Banner, type BannerKind } from '@/lib/banners';
import type { SiteDoc } from '@/lib/doc';
import type { MediaConfig } from '@/lib/supabase/browser';
import { ImageField } from './image-field';

const toLocal = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const STATUS = { live: 'Showing', off: 'Hidden', scheduled: 'Scheduled', ended: 'Ended' } as const;

export function BannerManager({ siteId, doc, initial, initialMain, media }: {
  siteId: string; doc: SiteDoc; initial: Banner[]; initialMain: Record<string, string>; media: MediaConfig;
}) {
  const router = useRouter();
  const [banners, setBanners] = useState(initial);
  const [main, setMain] = useState(initialMain);
  const [openId, setOpenId] = useState(initial[0]?.id ?? '');
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (fn: (list: Banner[]) => Banner[]) => { setBanners(fn); setDirty(true); setMsg(null); };
  const set = (id: string, patch: Partial<Banner>) => change((l) => l.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const setM = (patch: Record<string, string>) => { setMain((m) => ({ ...m, ...patch })); setDirty(true); setMsg(null); };
  const move = (i: number, d: -1 | 1) => change((l) => { const n = [...l]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
  const add = (kind: BannerKind) => { const b = newBanner(kind); change((l) => [...l, b]); setOpenId(b.id); };

  const save = () => start(async () => {
    const res = await saveBanners(siteId, { banners, main });
    if (!res.ok) return setMsg({ ok: false, text: res.error ?? 'Could not save.' });
    setDirty(false);
    setMsg({ ok: true, text: 'Saved. Visitors see it within about 5 minutes.' });
    router.refresh();
  });

  // The preview is the real home page, showing only the banner being edited.
  const current = banners.find((b) => b.id === openId) ?? banners[0];
  const home = doc.pages[0];
  const hero = home.sections.find((s) => s.type === 'hero');
  const previewPage = hero && current ? {
    ...home,
    sections: [{ ...hero, props: { ...hero.props, ...main, style: 'banner', slides: [{ ...current, active: '1', startsAt: '', endsAt: '' }] as Record<string, string>[] } }],
  } : null;

  const field = (b: Banner, key: keyof Banner, label: string, placeholder = '', max = 300) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={b[key] ?? ''} placeholder={placeholder} maxLength={max} onChange={(e) => set(b.id, { [key]: e.target.value })} />
    </div>
  );
  const mainField = (key: string, label: string) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={main[key] ?? ''} maxLength={300} onChange={(e) => setM({ [key]: e.target.value })} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={save} disabled={pending || !dirty}>{pending ? 'Saving…' : dirty ? 'Save and publish banners' : 'Saved'}</Button>
        {msg ? <p role="status" className={`text-sm ${msg.ok ? 'text-emerald-600' : 'text-destructive'}`}>{msg.text}</p> : null}
      </div>

      {mounted && previewPage ? (
        <div className="overflow-hidden rounded-xl border border-border bg-black" style={{ aspectRatio: '1280 / 800' }}>
          <ScaledFrame designWidth={1280} height="100%">
            <SiteView doc={{ ...doc, pages: [previewPage, ...doc.pages.slice(1)] }} page={previewPage} siteId={siteId} basePath="" articles={[]} />
          </ScaledFrame>
        </div>
      ) : null}

      <ol className="space-y-3">
        {banners.map((b, i) => {
          const status = bannerStatus(b);
          const open = b.id === current?.id;
          return (
            <li key={b.id} className="rounded-2xl border border-border bg-card">
              <div className="flex flex-wrap items-center gap-2 p-3">
                <button type="button" className="min-w-0 flex-1 basis-full text-left sm:basis-0" aria-expanded={open} onClick={() => setOpenId(b.id)}>
                  <span className="block truncate font-medium">{i + 1}. {b.name || b.alt || b.title || BANNER_KINDS[b.kind].label}</span>
                  <span className="text-xs text-muted-foreground">{BANNER_KINDS[b.kind].label}</span>
                </button>
                <Badge variant={status === 'live' ? 'default' : 'secondary'}>{STATUS[status]}</Badge>
                <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" aria-label="Move down" disabled={i === banners.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" aria-label={b.active === '0' ? 'Show banner' : 'Hide banner'} onClick={() => set(b.id, { active: b.active === '0' ? '1' : '0' })}>{b.active === '0' ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</Button>
                {b.kind !== 'main' ? (
                  <>
                    <Button size="sm" variant="ghost" aria-label="Duplicate" onClick={() => change((l) => { const n = [...l]; n.splice(i + 1, 0, { ...b, id: newBanner(b.kind).id, name: `${b.name || 'Banner'} copy`, active: '0' }); return n; })}><Copy className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" aria-label="Delete" onClick={() => { if (confirm('Delete this banner?')) change((l) => l.filter((x) => x.id !== b.id)); }}><Trash2 className="h-4 w-4" /></Button>
                  </>
                ) : null}
              </div>

              {open ? (
                <div className="grid gap-5 border-t border-border p-4 sm:grid-cols-2">
                  <p className="text-sm text-muted-foreground sm:col-span-2">{BANNER_KINDS[b.kind].note}</p>
                  {b.kind === 'main' ? (
                    <>
                      <div className="sm:col-span-2">
                        <ImageField label="Logo or banner picture" media={media} value={main.imageUrl ?? ''}
                          onChange={(url, size) => setM({ imageUrl: url, ...(size ? { imageWidth: String(size.width), imageHeight: String(size.height) } : {}) })} />
                      </div>
                      {mainField('imageAlt', 'Picture description (for search and screen readers)')}
                      {mainField('eyebrow', 'Small line above the heading')}
                      {mainField('heading', 'Heading (your main search headline)')}
                      {mainField('subheading', 'Text under the heading')}
                      {mainField('primaryLabel', 'First button text')}
                      {mainField('primaryHref', 'First button link')}
                      {mainField('secondaryLabel', 'Second button text')}
                      {mainField('secondaryHref', 'Second button link')}
                    </>
                  ) : (
                    <>
                      {field(b, 'name', 'Name (only you see this)')}
                      {field(b, 'alt', 'Picture description (for search and screen readers)')}
                      <ImageField label={b.kind === 'picture' ? 'Desktop picture' : b.kind === 'title' ? 'Lettering picture' : 'Artwork'} hint={b.kind === 'picture' ? '(about 1792 × 1024)' : '(transparent PNG works best)'} media={media} value={b.image ?? ''} onChange={(u) => set(b.id, { image: u })} />
                      <ImageField label="Phone picture" hint="(optional)" media={media} value={b.mobileImage ?? ''} onChange={(u) => set(b.id, { mobileImage: u })} />
                      {b.kind !== 'picture' ? <ImageField label="Background picture" media={media} value={b.bg ?? ''} onChange={(u) => set(b.id, { bg: u })} /> : null}
                      {b.kind === 'title' ? field(b, 'tagline', 'Line above the lettering') : null}
                      {b.kind === 'picture' ? (
                        <>
                          {field(b, 'eyebrow', 'Small line above the heading')}
                          {field(b, 'title', 'Heading')}
                          <div className="space-y-2 sm:col-span-2"><Label>Text</Label><Textarea rows={2} maxLength={600} value={b.text ?? ''} onChange={(e) => set(b.id, { text: e.target.value })} /></div>
                          {field(b, 'ctaLabel', 'First button text')}
                          {field(b, 'ctaHref', 'First button link', '/slayers')}
                          {field(b, 'cta2Label', 'Second button text')}
                          {field(b, 'cta2Href', 'Second button link')}
                          <div className="space-y-2">
                            <Label>Text position</Label>
                            <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={b.align ?? 'left'} onChange={(e) => set(b.id, { align: e.target.value })}>
                              <option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option>
                            </select>
                          </div>
                          <div className="space-y-2"><Label>Darken picture behind text: {b.overlay ?? '0'}%</Label><input type="range" min={0} max={90} step={5} className="w-full" value={b.overlay ?? '0'} onChange={(e) => set(b.id, { overlay: e.target.value })} /></div>
                        </>
                      ) : null}
                      {field(b, 'href', 'Where clicking the banner goes', '/the-maahes')}
                    </>
                  )}
                  <div className="space-y-2"><Label>Seconds on screen</Label><Input type="number" min={3} max={60} value={b.seconds ?? '7'} onChange={(e) => set(b.id, { seconds: e.target.value })} /></div>
                  <div className="hidden sm:block" />
                  <div className="space-y-2"><Label>Start showing <span className="font-normal text-muted-foreground">(optional)</span></Label><Input type="datetime-local" value={toLocal(b.startsAt)} onChange={(e) => set(b.id, { startsAt: e.target.value ? new Date(e.target.value).toISOString() : '' })} /></div>
                  <div className="space-y-2"><Label>Stop showing <span className="font-normal text-muted-foreground">(optional)</span></Label><Input type="datetime-local" value={toLocal(b.endsAt)} onChange={(e) => set(b.id, { endsAt: e.target.value ? new Date(e.target.value).toISOString() : '' })} /></div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap gap-2">
        {(['picture', 'emblem', 'title'] as const).map((k) => (
          <Button key={k} variant="outline" size="sm" className="gap-1.5" onClick={() => add(k)}><Plus className="h-4 w-4" />{BANNER_KINDS[k].label}</Button>
        ))}
        {!banners.some((b) => b.kind === 'main') ? <Button variant="outline" size="sm" className="gap-1.5" onClick={() => add('main')}><Plus className="h-4 w-4" />{BANNER_KINDS.main.label}</Button> : null}
      </div>
    </div>
  );
}
