'use client';

import { createBrowserClient } from '@supabase/ssr';

export interface MediaConfig { url: string; key: string; userId: string }
export const MEDIA_BUCKET = 'sparksite-media';

export const browserClient = (c: MediaConfig) => createBrowserClient(c.url, c.key, { db: { schema: 'sparksite' } });

/** Shrinks big pictures and saves them as WebP so pages stay fast. GIFs are left alone to keep their animation. */
async function prepare(file: Blob, maxWidth: number): Promise<{ blob: Blob; width: number; height: number; ext: string }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bmp.width);
  const width = Math.round(bmp.width * scale);
  const height = Math.round(bmp.height * scale);
  const asIs = { blob: file, width: bmp.width, height: bmp.height, ext: (file.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg') };
  if (file.type === 'image/gif') return asIs;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, width, height);
  const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.88));
  if (!out || out.type !== 'image/webp' || (scale === 1 && out.size >= file.size)) return asIs;
  return { blob: out, width, height, ext: 'webp' };
}

export async function uploadImage(config: MediaConfig, file: Blob, name: string, maxWidth = 2560): Promise<{ url: string; width: number; height: number }> {
  if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)) throw new Error('Use a JPG, PNG, WebP, GIF or AVIF picture.');
  const p = await prepare(file, maxWidth);
  if (p.blob.size > 8 * 1024 * 1024) throw new Error('That picture is over 8 MB.');
  // A readable file name helps image search.
  const base = name.replace(/\.[a-z0-9]+$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'image';
  const path = `${config.userId}/${base}-${Date.now().toString(36)}.${p.ext}`;
  const storage = browserClient(config).storage.from(MEDIA_BUCKET);
  const { error } = await storage.upload(path, p.blob, { contentType: p.blob.type, cacheControl: '31536000' });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return { url: storage.getPublicUrl(path).data.publicUrl, width: p.width, height: p.height };
}
