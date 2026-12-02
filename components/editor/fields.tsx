'use client';

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { FieldDef, PropValue } from '@/lib/blocks';

type Item = Record<string, string>;

function Scalar({ def, value, onChange }: { def: FieldDef; value: string; onChange: (v: string) => void }) {
  const id = `f-${def.key}-${Math.random().toString(36).slice(2, 7)}`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-muted-foreground">{def.label}</Label>
      {def.kind === 'textarea' ? (
        <Textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={4} maxLength={3000} className="resize-y text-sm" />
      ) : def.kind === 'select' ? (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id={id} className="h-9 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            {def.options!.map((o) => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={500}
          placeholder={def.placeholder ?? (def.kind === 'url' ? '/page, #section or https://…' : undefined)}
          className="h-9 text-sm"
        />
      )}
    </div>
  );
}

export function FieldEditor({
  def,
  value,
  onChange,
}: {
  def: FieldDef;
  value: PropValue | undefined;
  onChange: (v: PropValue) => void;
}) {
  if (def.kind !== 'list') {
    return <Scalar def={def} value={typeof value === 'string' ? value : ''} onChange={onChange} />;
  }

  const items: Item[] = Array.isArray(value) ? value : [];
  const set = (next: Item[]) => onChange(next);
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs font-medium text-muted-foreground">{def.label}</p>
      {items.map((item, i) => (
        <div key={i} className="space-y-3 rounded-lg border border-border bg-secondary/40 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">{def.itemLabel} {i + 1}</span>
            <div className="flex items-center">
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => set(items.filter((_, k) => k !== i))} aria-label="Remove"><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
          {def.itemFields!.map((f) => (
            <Scalar
              key={f.key}
              def={f}
              value={item[f.key] ?? ''}
              onChange={(v) => set(items.map((it, k) => (k === i ? { ...it, [f.key]: v } : it)))}
            />
          ))}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full gap-1.5"
        disabled={items.length >= 24}
        onClick={() => set([...items, { ...(def.newItem ?? {}) }])}
      >
        <Plus className="h-3.5 w-3.5" /> Add {def.itemLabel?.toLowerCase()}
      </Button>
    </div>
  );
}
