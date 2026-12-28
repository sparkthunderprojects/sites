'use client';

import { useRef, useState } from 'react';
import { ImageUp, Images, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { uploadImage, type MediaConfig } from '@/lib/supabase/browser';
import { MediaGrid } from './media-grid';

interface Props { label: string; hint?: string; value: string; media: MediaConfig; onChange: (url: string, size?: { width: number; height: number }) => void }

export function ImageField({ label, hint, value, media, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [browsing, setBrowsing] = useState(false);

  const onFile = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setError('');
    try {
      const up = await uploadImage(media, f, f.name);
      onChange(up.url, up);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
    }
    setBusy(false);
  };

  return (
    <div className="space-y-2">
      <Label>{label}{hint ? <span className="font-normal text-muted-foreground"> {hint}</span> : null}</Label>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="max-h-40 w-full rounded-md border border-border bg-neutral-900 object-contain" />
      ) : null}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled={busy} onClick={() => input.current?.click()}><ImageUp className="h-4 w-4" />{busy ? 'Uploading…' : 'Upload'}</Button>
        <Button type="button" variant="ghost" size="sm" className="gap-1.5" onClick={() => setBrowsing((b) => !b)}><Images className="h-4 w-4" />Library</Button>
        {value ? <Button type="button" variant="ghost" size="sm" className="gap-1.5" onClick={() => onChange('')}><X className="h-4 w-4" />Remove</Button> : null}
      </div>
      <Input value={value} placeholder="or paste an image address" maxLength={500} onChange={(e) => onChange(e.target.value)} />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      {browsing ? <MediaGrid media={media} onPick={(url) => { onChange(url); setBrowsing(false); }} /> : null}
    </div>
  );
}
