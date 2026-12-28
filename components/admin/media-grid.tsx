'use client';

import { useCallback, useEffect, useState } from 'react';
import { browserClient, MEDIA_BUCKET, type MediaConfig } from '@/lib/supabase/browser';

interface Item { name: string; url: string }

/** The signed-in user's uploaded pictures, newest first. */
export function MediaGrid({ media, onPick, manage, version = 0 }: { media: MediaConfig; onPick?: (url: string) => void; manage?: boolean; version?: number }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [note, setNote] = useState('');
  const { url, key, userId } = media;

  const load = useCallback(async () => {
    const storage = browserClient({ url, key, userId }).storage.from(MEDIA_BUCKET);
    const { data, error } = await storage.list(userId, { limit: 200, sortBy: { column: 'created_at', order: 'desc' } });
    if (error) setNote('Could not load your pictures.');
    setItems((data ?? []).filter((f) => f.id).map((f) => ({ name: f.name, url: storage.getPublicUrl(`${userId}/${f.name}`).data.publicUrl })));
  }, [url, key, userId]);
  useEffect(() => { void load(); }, [load, version]);

  const remove = async (name: string) => {
    if (!confirm('Delete this picture? Any page or banner still using it will lose it.')) return;
    const { error } = await browserClient(media).storage.from(MEDIA_BUCKET).remove([`${userId}/${name}`]);
    setNote(error ? 'Could not delete it.' : '');
    void load();
  };

  if (!items) return <p className="text-xs text-muted-foreground">Loading…</p>;
  return (
    <div className="space-y-2">
      {note ? <p className="text-xs text-destructive">{note}</p> : null}
      {items.length === 0 ? <p className="text-xs text-muted-foreground">No pictures uploaded yet.</p> : (
        <ul className={`grid gap-2 ${manage ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'max-h-64 grid-cols-3 overflow-y-auto'}`}>
          {items.map((i) => (
            <li key={i.name} className="overflow-hidden rounded-md border border-border bg-neutral-900">
              <button type="button" className="block w-full" title={i.name}
                onClick={() => { if (onPick) return onPick(i.url); void navigator.clipboard.writeText(i.url).then(() => setNote('Address copied.')); }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.url} alt={i.name} loading="lazy" className="aspect-video w-full object-contain" />
              </button>
              {manage ? (
                <div className="flex items-center justify-between gap-2 bg-card px-2 py-1.5">
                  <span className="truncate text-xs">{i.name}</span>
                  <button type="button" className="text-xs text-destructive" onClick={() => void remove(i.name)}>Delete</button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
