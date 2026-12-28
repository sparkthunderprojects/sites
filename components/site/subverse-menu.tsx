'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Subverse } from '@/lib/subverses';

/** The header brand as a switcher between universes. The list stays in the page HTML while closed. */
export function SubverseMenu({ brand, homeHref, items }: { brand: string; homeHref: string; items: Subverse[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <div ref={ref} className="sp-switch">
      <button type="button" className="sp-brand" aria-expanded={open} aria-controls="sp-verses" aria-label={`${brand}: choose a universe`} onClick={() => setOpen((o) => !o)}>
        <span>{brand}</span>
        <ChevronDown size={18} className="sp-switch-chev" aria-hidden />
      </button>
      <div id="sp-verses" className="sp-verses" hidden={!open}>
        <p>The Subverses</p>
        <ul>
          {items.map((v) => {
            const inner = (
              <>
                {v.logo ? <img src={v.logo} alt={v.name} width={1600} height={376} /> : <strong>{v.name}</strong>}
                <em>{v.badge}</em>
              </>
            );
            return (
              <li key={v.name}>
                {v.url ? <a href={v.here ? homeHref : v.url} aria-current={v.here ? 'true' : undefined}>{inner}</a> : <div aria-disabled="true">{inner}</div>}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
