'use client';

import { useState } from 'react';
import { uploadImage, type MediaConfig } from '@/lib/supabase/browser';
import { MediaGrid } from './media-grid';

export function MediaManager({ media }: { media: MediaConfig }) {
  const [version, setVersion] = useState(0);
  const [msg, setMsg] = useState('');
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    let done = 0;
    for (const f of Array.from(files)) {
      setMsg(`Uploading ${f.name}…`);
      try { await uploadImage(media, f, f.name); done++; } catch (e) { setMsg(e instanceof Error ? e.message : 'Upload failed.'); return setVersion((v) => v + 1); }
    }
    setMsg(`${done} uploaded.`);
    setVersion((v) => v + 1);
  };
  return (
    <div className="space-y-5">
      <label className="block cursor-pointer rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm">
        <strong>Choose pictures to upload</strong>
        <span className="mt-1 block text-muted-foreground">JPG, PNG, WebP, GIF or AVIF. Large pictures are resized for speed. Click a picture below to copy its address.</span>
        <input type="file" multiple accept="image/*" className="sr-only" onChange={(e) => { void onFiles(e.target.files); e.target.value = ''; }} />
      </label>
      {msg ? <p role="status" className="text-sm">{msg}</p> : null}
      <MediaGrid media={media} manage version={version} />
    </div>
  );
}
