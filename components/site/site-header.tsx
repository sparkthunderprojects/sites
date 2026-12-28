'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { Subverse } from '@/lib/subverses';
import { SubverseMenu } from './subverse-menu';

export interface NavLink {
  label: string;
  href: string;
  current: boolean;
}

export function SiteHeaderBar({
  brand,
  logoUrl,
  homeHref,
  links,
  cta,
  radius,
  subverses,
}: {
  brand: string;
  logoUrl: string;
  homeHref: string;
  links: NavLink[];
  cta?: { label: string; href: string };
  radius: string;
  subverses?: Subverse[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sp-header">
      <div className="sp-wrap">
        {subverses ? (
          <SubverseMenu brand={brand} homeHref={homeHref} items={subverses} />
        ) : (
          <a className="sp-brand" href={homeHref}>
            {logoUrl ? <img src={logoUrl} alt="" /> : null}
            <span>{brand}</span>
          </a>
        )}
        <button
          type="button"
          className="sp-burger"
          data-radius={radius}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className="sp-nav" data-open={open} aria-label="Main">
          {links.map((l) => (
            <a key={l.href + l.label} href={l.href} aria-current={l.current ? 'page' : undefined} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          {cta && cta.label ? (
            <a className="sp-btn" href={cta.href} onClick={() => setOpen(false)}>
              {cta.label}
            </a>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
