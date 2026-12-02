import Link from 'next/link';
import { Zap } from 'lucide-react';

export function Brand({ href = '/', light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-display text-xl font-semibold tracking-tight">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-accent-foreground">
        <Zap className="h-4 w-4" strokeWidth={2.6} />
      </span>
      <span className={light ? 'text-white' : undefined}>Sparksite</span>
    </Link>
  );
}
