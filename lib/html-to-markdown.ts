// Turns HTML (from Word, Google Docs, a web page or the clipboard) into the Markdown the article renderer understands.
// Runs in the browser only (uses DOMParser). Nothing from the input is ever inserted into the page as HTML.

export interface Converted { title: string; body: string; images: { src: string; alt: string }[] }

const BLOCK = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'TABLE', 'TR', 'SECTION', 'ARTICLE', 'FIGURE', 'HR', 'PRE']);

export function htmlToMarkdown(html: string): Converted {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,meta,link,noscript,iframe,object,nav,footer,form').forEach((e) => e.remove());

  // Google Docs marks bold and italic with CSS classes or inline styles instead of tags.
  const css = Array.from(new DOMParser().parseFromString(html, 'text/html').querySelectorAll('style')).map((s) => s.textContent ?? '').join('\n');
  const boldClasses = new Set<string>();
  const italicClasses = new Set<string>();
  for (const m of css.matchAll(/\.([\w-]+)\{([^}]*)\}/g)) {
    if (/font-weight:\s*(bold|[6-9]00)/.test(m[2])) boldClasses.add(m[1]);
    if (/font-style:\s*italic/.test(m[2])) italicClasses.add(m[1]);
  }
  const styled = (el: Element, classes: Set<string>, re: RegExp) => Array.from(el.classList).some((c) => classes.has(c)) || re.test(el.getAttribute('style') ?? '');

  const images: Converted['images'] = [];
  const blocks: string[] = [];
  let title = '';

  const wrap = (text: string, mark: string) => {
    const t = text.trim();
    if (!t || t.includes(mark) || t.includes('](')) return text;
    return `${text.startsWith(' ') ? ' ' : ''}${mark}${t}${mark}${text.endsWith(' ') ? ' ' : ''}`;
  };

  const inline = (node: Node, pending: string[]): string => {
    if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? '').replace(/[\s\u00a0]+/g, ' ');
    if (!(node instanceof Element)) return '';
    if (node.tagName === 'BR') return ' ';
    if (node.tagName === 'IMG') {
      const src = node.getAttribute('src') ?? '';
      if (/^(https:\/\/|data:image\/)/.test(src)) {
        const alt = (node.getAttribute('alt') ?? '').replace(/[\[\]\n"]/g, ' ').trim();
        pending.push(`![${alt}](image:${images.length})`);
        images.push({ src, alt });
      }
      return '';
    }
    let out = Array.from(node.childNodes).map((c) => inline(c, pending)).join('');
    const tag = node.tagName;
    if (tag === 'A') {
      let href = node.getAttribute('href') ?? '';
      // Google Docs wraps every link in a redirect.
      const g = href.match(/^https:\/\/www\.google\.com\/url\?q=([^&]+)/);
      if (g) href = decodeURIComponent(g[1]);
      if (/^(https?:\/\/|\/|mailto:)/.test(href) && out.trim()) return `[${out.trim().replace(/[\[\]*]/g, '')}](${href.replace(/[()\s]/g, encodeURIComponent)})`;
      return out;
    }
    // A <b> with font-weight:normal is how Google Docs wraps a whole pasted document.
    if (((tag === 'B' || tag === 'STRONG') && !/font-weight:\s*normal/.test(node.getAttribute('style') ?? '')) || (tag === 'SPAN' && styled(node, boldClasses, /font-weight:\s*(bold|[6-9]00)/))) out = wrap(out, '**');
    else if (tag === 'I' || tag === 'EM' || (tag === 'SPAN' && styled(node, italicClasses, /font-style:\s*italic/))) out = wrap(out, '*');
    return out;
  };

  const text = (el: Node, pending: string[]) => inline(el, pending).replace(/ {2,}/g, ' ').trim();

  const push = (line: string, pending: string[]) => {
    if (line) blocks.push(line);
    blocks.push(...pending.splice(0));
  };

  const walk = (el: Element) => {
    const pending: string[] = [];
    let run = '';
    const flush = () => { push(run.replace(/ {2,}/g, ' ').trim(), pending); run = ''; };
    for (const child of Array.from(el.childNodes)) {
      const isBlock = child instanceof Element && (BLOCK.has(child.tagName) || !!child.querySelector('p,div,h1,h2,h3,h4,ul,ol,table,blockquote'));
      if (!isBlock) { run += inline(child, pending); continue; }
      flush();
      const c = child as Element;
      const tag = c.tagName;
      const h = tag.match(/^H([1-6])$/);
      if (h || c.classList.contains('title')) {
        const plain = text(c, pending).replace(/\*/g, '');
        if (!title && plain && (!h || h[1] === '1') && !blocks.length) { title = plain; blocks.push(...pending.splice(0)); }
        else if (plain) push(`${'#'.repeat(Math.min(3, Math.max(1, Number(h?.[1] ?? 1) - 1)))} ${plain}`, pending);
        else blocks.push(...pending.splice(0));
      } else if (tag === 'P') push(text(c, pending), pending);
      else if (tag === 'UL' || tag === 'OL') {
        const items = Array.from(c.querySelectorAll('li')).map((li) => {
          const copy = li.cloneNode(true) as Element;
          copy.querySelectorAll('ul,ol').forEach((n) => n.remove());
          return text(copy, pending);
        }).filter(Boolean);
        push(items.map((t, i) => (tag === 'OL' ? `${i + 1}. ${t}` : `- ${t}`)).join('\n'), pending);
      } else if (tag === 'BLOCKQUOTE') push(text(c, pending) ? `> ${text(c, [])}` : '', pending);
      else if (tag === 'HR') blocks.push('---');
      else if (tag === 'TR') push(Array.from(c.children).map((td) => text(td, pending)).filter(Boolean).join(' · '), pending);
      else walk(c);
    }
    flush();
  };

  walk(doc.body);
  return { title, body: blocks.join('\n\n').replace(/\n{3,}/g, '\n\n').trim(), images };
}
