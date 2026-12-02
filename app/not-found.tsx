import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="font-display text-8xl font-semibold text-accent">404</p>
        <h1 className="mt-4 text-3xl font-semibold">Nothing here</h1>
        <p className="mt-3 text-muted-foreground">The page you are after does not exist, or has not been published yet.</p>
        <Button asChild className="mt-8"><Link href="/">Back to Sparksite</Link></Button>
      </div>
    </main>
  );
}
