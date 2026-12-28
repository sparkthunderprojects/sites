'use client';

import { useState } from 'react';
import {
  AlignLeft, ArrowDown, ArrowUp, BarChart3, CircleHelp, Copy, Grid2x2, Images, LayoutTemplate, Mail, Megaphone, Newspaper,
  PanelLeft, Plus, Quote, Trash2, type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { BLOCK_ORDER, BLOCKS, createBlock, newId, str, type Block, type BlockType } from '@/lib/blocks';
import { slugify, type Page, type SiteDoc } from '@/lib/doc';
import { FONTS, PRESET_LABELS, THEME_PRESETS, type FontKey, type Theme } from '@/lib/themes';
import { cn } from '@/lib/utils';

export const BLOCK_ICONS: Record<string, LucideIcon> = {
  LayoutTemplate, Grid2x2, BarChart3, AlignLeft, PanelLeft, Images, Quote, CircleHelp, Megaphone, Mail, Newspaper,
};

type Mutate = (fn: (d: SiteDoc) => void) => void;

function blockSummary(b: Block): string {
  const p = b.props;
  return str(p.heading) || str(p.title) || str(p.eyebrow) || BLOCKS[b.type].description;
}

/* ------------------------------ Sections ------------------------------ */

export function SectionsPanel({
  page,
  selectedId,
  onSelect,
  mutate,
}: {
  page: Page;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  mutate: Mutate;
}) {
  const [adding, setAdding] = useState(false);
  const idx = (id: string) => page.sections.findIndex((s) => s.id === id);

  const edit = (fn: (sections: Block[]) => Block[]) =>
    mutate((d) => {
      const p = d.pages.find((x) => x.id === page.id);
      if (p) p.sections = fn(p.sections);
    });

  const move = (id: string, delta: number) =>
    edit((s) => {
      const i = s.findIndex((b) => b.id === id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= s.length) return s;
      const next = [...s];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div className="space-y-3 p-4">
      {page.sections.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
          No sections yet. Add your first one.
        </p>
      ) : null}
      <ul className="space-y-2">
        {page.sections.map((b) => {
          const Icon = BLOCK_ICONS[BLOCKS[b.type].icon] ?? LayoutTemplate;
          const active = selectedId === b.id;
          return (
            <li key={b.id}>
              <div
                className={cn(
                  'group rounded-lg border bg-card transition-colors',
                  active ? 'border-[#6d5efc] ring-1 ring-[#6d5efc]' : 'border-border hover:border-foreground/30',
                )}
              >
                <button type="button" onClick={() => onSelect(b.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-secondary"><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{BLOCKS[b.type].label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{blockSummary(b)}</span>
                  </span>
                </button>
                {active ? (
                  <div className="flex items-center justify-end gap-0.5 border-t border-border px-2 py-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" disabled={idx(b.id) === 0} onClick={() => move(b.id, -1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" disabled={idx(b.id) === page.sections.length - 1} onClick={() => move(b.id, 1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></Button>
                    <Button
                      variant="ghost" size="icon" className="h-7 w-7" aria-label="Duplicate"
                      onClick={() => {
                        const copy: Block = { ...structuredClone(b), id: newId() };
                        edit((s) => { const i = s.findIndex((x) => x.id === b.id); const n = [...s]; n.splice(i + 1, 0, copy); return n; });
                        onSelect(copy.id);
                      }}
                    ><Copy className="h-3.5 w-3.5" /></Button>
                    <Button
                      variant="ghost" size="icon" className="h-7 w-7 text-destructive" aria-label="Delete section"
                      onClick={() => { edit((s) => s.filter((x) => x.id !== b.id)); onSelect(null); }}
                    ><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      <Button className="w-full gap-2" variant="outline" onClick={() => setAdding(true)} disabled={page.sections.length >= 40}>
        <Plus className="h-4 w-4" /> Add section
      </Button>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Add a section</DialogTitle>
            <DialogDescription>It will be added to the bottom of this page.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            {BLOCK_ORDER.map((t: BlockType) => {
              const Icon = BLOCK_ICONS[BLOCKS[t].icon] ?? LayoutTemplate;
              return (
                <button
                  key={t}
                  type="button"
                  className="flex items-start gap-3 rounded-lg border border-border p-3.5 text-left transition-colors hover:border-foreground hover:bg-secondary"
                  onClick={() => {
                    const nb = createBlock(t);
                    edit((s) => [...s, nb]);
                    onSelect(nb.id);
                    setAdding(false);
                  }}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"><Icon className="h-4 w-4" /></span>
                  <span>
                    <span className="block text-sm font-semibold">{BLOCKS[t].label}</span>
                    <span className="block text-xs text-muted-foreground">{BLOCKS[t].description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* -------------------------------- Pages -------------------------------- */

export function PagesPanel({
  doc,
  activeId,
  onActivate,
  mutate,
}: {
  doc: SiteDoc;
  activeId: string;
  onActivate: (id: string) => void;
  mutate: Mutate;
}) {
  const active = doc.pages.find((p) => p.id === activeId) ?? doc.pages[0];
  const isHome = active.id === doc.pages[0].id;
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  const upd = (fn: (p: Page) => void) =>
    mutate((d) => {
      const p = d.pages.find((x) => x.id === active.id);
      if (p) fn(p);
    });

  function add() {
    const t = title.trim();
    if (!t) return;
    let slug = slugify(t) || 'page';
    let n = 2;
    while (doc.pages.some((p) => p.slug === slug)) slug = `${slugify(t) || 'page'}-${n++}`;
    const page: Page = { id: newId(), slug, title: t.slice(0, 80), description: '', inNav: true, sections: [] };
    mutate((d) => { d.pages.push(page); });
    onActivate(page.id);
    setTitle('');
    setError('');
  }

  return (
    <div className="space-y-6 p-4">
      <ul className="space-y-1.5">
        {doc.pages.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onActivate(p.id)}
              className={cn(
                'flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition-colors',
                p.id === active.id ? 'border-[#6d5efc] bg-[#6d5efc]/5 ring-1 ring-[#6d5efc]' : 'border-border hover:border-foreground/30',
              )}
            >
              <span className="font-medium">{p.title}</span>
              <span className="text-xs text-muted-foreground">{i === 0 ? 'Home' : `/${p.slug}`}</span>
            </button>
          </li>
        ))}
      </ul>

      <form
        className="flex gap-2"
        onSubmit={(e) => { e.preventDefault(); if (doc.pages.length >= 20) { setError('Page limit reached.'); return; } add(); }}
      >
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New page title" maxLength={80} className="h-9 text-sm" />
        <Button type="submit" size="sm" className="gap-1.5"><Plus className="h-3.5 w-3.5" /> Add</Button>
      </form>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}

      <div className="space-y-4 border-t border-border pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Page settings</p>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Title</Label>
          <Input className="h-9 text-sm" value={active.title} maxLength={80} onChange={(e) => upd((p) => { p.title = e.target.value; })} />
        </div>
        {!isHome ? (
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Address</Label>
            <div className="flex items-center gap-1 text-sm">
              <span className="text-muted-foreground">/</span>
              <Input
                className="h-9 text-sm"
                value={active.slug}
                maxLength={40}
                onChange={(e) => {
                  const slug = slugify(e.target.value);
                  if (slug && !doc.pages.some((p) => p.id !== active.id && p.slug === slug)) upd((p) => { p.slug = slug; });
                }}
              />
            </div>
          </div>
        ) : null}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Search title (optional)</Label>
          <Input className="text-sm" maxLength={90} value={active.seoTitle ?? ''} onChange={(e) => upd((p) => { p.seoTitle = e.target.value || undefined; })} placeholder="The blue headline in Google. About 60 characters." />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between"><Label className="text-xs text-muted-foreground">Search description</Label><span className={`text-xs ${active.description.length > 160 ? 'text-destructive' : active.description.length >= 70 ? 'text-muted-foreground' : 'text-amber-600'}`}>{active.description.length}/160</span></div>
          <Textarea rows={3} maxLength={300} className="text-sm" value={active.description} onChange={(e) => upd((p) => { p.description = e.target.value; })} placeholder="Shown in Google results." />
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-sm">Show in menu</Label>
          <Switch checked={active.inNav} onCheckedChange={(v) => upd((p) => { p.inNav = v; })} />
        </div>
        {!isHome ? (
          <Button
            variant="outline" size="sm" className="w-full gap-1.5 text-destructive"
            onClick={() => {
              if (!confirm(`Delete the page “${active.title}”?`)) return;
              mutate((d) => { d.pages = d.pages.filter((p) => p.id !== active.id); });
              onActivate(doc.pages[0].id);
            }}
          ><Trash2 className="h-3.5 w-3.5" /> Delete page</Button>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------- Theme -------------------------------- */

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-xs uppercase text-muted-foreground">{value}</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-8 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
        />
      </span>
    </label>
  );
}

export function ThemePanel({ theme, mutate }: { theme: Theme; mutate: Mutate }) {
  const set = <K extends keyof Theme>(k: K, v: Theme[K]) => mutate((d) => { d.theme = { ...d.theme, [k]: v, preset: k === 'preset' ? (v as string) : 'custom' }; });
  const fontOptions = Object.entries(FONTS) as [FontKey, (typeof FONTS)[FontKey]][];
  return (
    <div className="space-y-6 p-4">
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Presets</p>
        <div className="grid grid-cols-2 gap-2">
          {THEME_PRESETS.map((p) => (
            <button
              key={p.preset}
              type="button"
              onClick={() => mutate((d) => { d.theme = { ...p }; })}
              className={cn(
                'rounded-lg border p-2.5 text-left transition-colors',
                theme.preset === p.preset ? 'border-[#6d5efc] ring-1 ring-[#6d5efc]' : 'border-border hover:border-foreground/30',
              )}
            >
              <span className="flex h-8 overflow-hidden rounded-md border border-black/10">
                {[p.background, p.primary, p.accent, p.foreground].map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}
              </span>
              <span className="mt-2 block text-xs font-medium">{PRESET_LABELS[p.preset]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Colours</p>
        <ColorField label="Buttons and links" value={theme.primary} onChange={(v) => set('primary', v)} />
        <ColorField label="Highlight" value={theme.accent} onChange={(v) => set('accent', v)} />
        <ColorField label="Background" value={theme.background} onChange={(v) => set('background', v)} />
        <ColorField label="Text" value={theme.foreground} onChange={(v) => set('foreground', v)} />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Type and shape</p>
        {(['headingFont', 'bodyFont'] as const).map((k) => (
          <div key={k} className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">{k === 'headingFont' ? 'Headings' : 'Body text'}</Label>
            <Select value={theme[k]} onValueChange={(v) => set(k, v as FontKey)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {fontOptions.map(([key, f]) => <SelectItem key={key} value={key}>{f.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        ))}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Corners</Label>
          <Select value={theme.radius} onValueChange={(v) => set('radius', v as Theme['radius'])}>
            <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="sharp">Sharp</SelectItem>
              <SelectItem value="soft">Soft</SelectItem>
              <SelectItem value="round">Round</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
