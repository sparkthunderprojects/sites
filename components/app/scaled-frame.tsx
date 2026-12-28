'use client';

import { useEffect, useRef, useState } from 'react';

/** Renders children at a fixed design width and scales them down to fit the container. */
export function ScaledFrame({
  children,
  designWidth = 1200,
  height,
  className,
}: {
  children: React.ReactNode;
  designWidth?: number;
  height: number | string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / designWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [designWidth]);

  return (
    <div ref={ref} className={className} style={{ height, width: '100%', maxWidth: '100%', overflow: 'hidden', position: 'relative', contain: 'paint' }} aria-hidden="true">
      <div
        style={{
          width: designWidth,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          pointerEvents: 'none',
        }}
      >
        {children}
      </div>
    </div>
  );
}
