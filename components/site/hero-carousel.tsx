'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

/**
 * Plays the banner hero and any extra slides in one frame, like the Knightverge Legacy home hero.
 * Every slide is in the page HTML; the slides share one grid cell so the frame never changes size.
 * Visitors who prefer reduced motion get no autoplay.
 */
export function HeroCarousel({ slides }: { slides: { id: string; label: string; seconds: number; node: React.ReactNode }[] }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const n = slides.length;
  const seconds = slides[i]?.seconds ?? 7;
  const touch = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const set = () => setReduced(mq.matches);
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, []);

  const auto = playing && !reduced;
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => setI((v) => (v + 1) % n), seconds * 1000);
    return () => clearTimeout(t);
  }, [auto, i, n, seconds]);

  const go = (to: number) => setI((to + n) % n);

  return (
    <div className="sp-carousel" aria-roledescription="carousel" aria-label="Featured">
      <div className="sp-slides" onTouchStart={(e) => { touch.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) go(i + (d < 0 ? 1 : -1)); }}>
        {slides.map((s, k) => (
          <div key={s.id} className="sp-slide" role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}: ${s.label}`} data-live={k === i} aria-hidden={k !== i}>
            {s.node}
          </div>
        ))}
      </div>
      <button type="button" className="sp-arrow sp-arrow--prev" aria-label="Previous slide" onClick={() => go(i - 1)}><ChevronLeft size={20} aria-hidden /></button>
      <button type="button" className="sp-arrow sp-arrow--next" aria-label="Next slide" onClick={() => go(i + 1)}><ChevronRight size={20} aria-hidden /></button>
      <div className="sp-dots">
        {slides.map((s, k) => (
          <button key={s.id} type="button" className="sp-dot" aria-label={`Show ${s.label}`} aria-current={k === i} onClick={() => go(k)}>
            <span>{k === i ? <i key={`${i}-${auto}`} data-auto={auto} style={{ animationDuration: `${seconds}s` }} /> : null}</span>
          </button>
        ))}
        <button type="button" className="sp-pause" aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} onClick={() => setPlaying((p) => !p)}>
          {playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}
        </button>
      </div>
    </div>
  );
}
