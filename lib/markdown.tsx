import { Fragment, type ReactNode } from 'react';
import { safeImage, safeUrl } from './doc';

// Small, dependency-free, XSS-safe Markdown renderer for article bodies.
// Supports: # headings, paragraphs, > quotes, - / 1. lists, ![alt](url), **bold**, *italic*, `code`, [text](url), ---.

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${key}-${i++}`;
    if (tok.startsWith('**')) out.push(<strong key={k}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('`')) out.push(<code key={k}>{tok.slice(1, -1)}</code>);
    else if (tok.startsWith('[')) {
      const mm = tok.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)!;
      const href = safeUrl(mm[2]);
      const external = /^https?:/i.test(href);
      out.push(<a key={k} href={href} {...(external ? { rel: 'noopener', target: '_blank' } : {})}>{mm[1]}</a>);
    } else out.push(<em key={k}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export const headingId = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

/** h2/h3 headings of a Markdown body, with the same de-duplicated ids the renderer uses. */
export function extractHeadings(source: string): { id: string; text: string; level: 2 | 3 }[] {
  const seen = new Map<string, number>();
  const out: { id: string; text: string; level: 2 | 3 }[] = [];
  for (const line of source.replace(/\r\n/g, '\n').split('\n')) {
    const h = line.match(/^(#{1,2})\s+(.+)$/);
    if (!h) continue;
    const text = h[2].replace(/[*`]|\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
    let id = headingId(text) || 'section';
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    if (n) id = `${id}-${n + 1}`;
    out.push({ id, text, level: h[1].length === 1 ? 2 : 3 });
  }
  return out;
}

export function Markdown({ source, basePath = '' }: { source: string; basePath?: string }) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const nodes: ReactNode[] = [];
  let i = 0;
  let n = 0;
  const key = () => `b${n++}`;
  const seenIds = new Map<string, number>();

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const h = line.match(/^(#{1,4})\s+(.+)$/);
    if (h) {
      // Article title is the page h1, so body headings start at h2.
      const level = Math.min(4, Math.max(2, h[1].length + 1));
      const Tag = `h${level}` as 'h2' | 'h3' | 'h4';
      const plain = h[2].replace(/[*`]|\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
      let id: string | undefined;
      if (level <= 3) {
        id = headingId(plain) || 'section';
        const seen = seenIds.get(id) ?? 0;
        seenIds.set(id, seen + 1);
        if (seen) id = `${id}-${seen + 1}`;
      }
      nodes.push(<Tag key={key()} id={id}>{inline(h[2], `h${n}`)}</Tag>);
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) { nodes.push(<hr key={key()} />); i++; continue; }

    const img = line.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
    if (img) {
      const src = safeImage(img[2]);
      if (src) {
        nodes.push(
          <figure key={key()}>
            <img src={src} alt={img[1]} loading="lazy" />
            {img[3] ? <figcaption>{img[3]}</figcaption> : null}
          </figure>,
        );
      }
      i++;
      continue;
    }
    if (line.startsWith('>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
      nodes.push(<blockquote key={key()}><p>{inline(buf.join(' '), `q${n}`)}</p></blockquote>);
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s+/, ''));
      nodes.push(<ul key={key()}>{items.map((t, j) => <li key={j}>{inline(t, `u${n}${j}`)}</li>)}</ul>);
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+\.\s+/, ''));
      nodes.push(<ol key={key()}>{items.map((t, j) => <li key={j}>{inline(t, `o${n}${j}`)}</li>)}</ol>);
      continue;
    }
    const buf: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|>|\s*[-*]\s+|\s*\d+\.\s+|!\[)/.test(lines[i])) buf.push(lines[i++]);
    if (!buf.length) { buf.push(lines[i++]); }
    nodes.push(<p key={key()}>{inline(buf.join(' '), `p${n}`)}</p>);
  }
  void basePath;
  return <>{nodes.map((x, idx) => <Fragment key={idx}>{x}</Fragment>)}</>;
}
