'use client';

import { htmlToMarkdown, type Converted } from '@/lib/html-to-markdown';
import { parseMarkdownFile } from '@/lib/articles';
import { uploadImage, type MediaConfig } from '@/lib/supabase/browser';

export interface Imported { meta: Record<string, string>; body: string; note: string }

type Mammoth = { convertToHtml: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }> };

// Word support is loaded only when a Word file is chosen, so it costs visitors nothing.
function loadMammoth(): Promise<Mammoth> {
  const w = window as unknown as { mammoth?: Mammoth };
  if (w.mammoth) return Promise.resolve(w.mammoth);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/vendor/mammoth.browser.min.js';
    s.onload = () => (w.mammoth ? resolve(w.mammoth) : reject(new Error('Could not load Word support.')));
    s.onerror = () => reject(new Error('Could not load Word support.'));
    document.head.appendChild(s);
  });
}

/** Uploads the pictures found in a document and puts their new addresses into the text. */
export async function withImages(c: Converted, media: MediaConfig, name: string, progress: (m: string) => void): Promise<Imported> {
  let body = c.body;
  let failed = 0;
  for (let i = 0; i < c.images.length; i++) {
    progress(`Saving picture ${i + 1} of ${c.images.length}…`);
    let url = '';
    try {
      const blob = await (await fetch(c.images[i].src)).blob();
      url = (await uploadImage(media, blob, `${name}-${i + 1}`, 1600)).url;
    } catch {
      // A picture on another website may refuse to be copied; link to it where it is.
      if (c.images[i].src.startsWith('https://')) url = c.images[i].src;
      else failed++;
    }
    const token = `(image:${i})`;
    body = url ? body.replace(token, `(${url.replace(/[()\s]/g, encodeURIComponent)})`) : body.replace(new RegExp(`!\\[[^\\]]*\\]\\(image:${i}\\)\\n*`), '');
  }
  const note = failed ? ` ${failed} picture(s) could not be saved.` : '';
  return { meta: c.title ? { title: c.title } : {}, body, note };
}

export async function importFile(file: File, media: MediaConfig, progress: (m: string) => void): Promise<Imported> {
  if (file.size > 15 * 1024 * 1024) throw new Error('That file is over 15 MB.');
  const name = file.name.replace(/\.[^.]+$/, '');
  if (/\.docx$/i.test(file.name)) {
    progress('Reading Word document…');
    const mammoth = await loadMammoth();
    const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
    const out = await withImages(htmlToMarkdown(value), media, name, progress);
    if (!out.meta.title) out.meta.title = name.replace(/[-_]+/g, ' ');
    return out;
  }
  if (/\.html?$/i.test(file.name)) return withImages(htmlToMarkdown(await file.text()), media, name, progress);
  if (/\.(md|markdown|txt)$/i.test(file.name)) {
    const { meta, body } = parseMarkdownFile(await file.text());
    return { meta, body, note: '' };
  }
  throw new Error('Choose a Word (.docx), HTML, Markdown or text file.');
}
