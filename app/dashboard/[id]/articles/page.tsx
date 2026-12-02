import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Plus } from 'lucide-react';
import { DashboardHeader } from '@/components/app/dashboard-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Articles' };

export default async function ArticlesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user) redirect('/login');
  const supabase = await createClient();
  const { data: site } = await supabase.from('sites').select('id, name').eq('id', id).eq('kind', 'builder').maybeSingle();
  if (!site) notFound();
  const { data } = await supabase
    .from('site_articles')
    .select('id, title, slug, status, published_at, updated_at, read_minutes, site_categories(name, slug)')
    .eq('site_id', id)
    .order('updated_at', { ascending: false });
  const rows = (data ?? []) as unknown as { id: string; title: string; slug: string; status: string; updated_at: string; read_minutes: number; site_categories: { name: string; slug: string } | null }[];

  return (
    <>
      <DashboardHeader email={user.email} />
      <main className="mx-auto max-w-4xl px-6 py-12">
        <Link href={`/dashboard/${id}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Back to editor</Link>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-semibold">Articles</h1>
            <p className="mt-2 text-muted-foreground">Write, import and publish articles for {site.name}.</p>
          </div>
          <Button asChild className="gap-2"><Link href={`/dashboard/${id}/articles/new`}><Plus className="h-4 w-4" /> New article</Link></Button>
        </div>
        <div className="mt-10 divide-y divide-border rounded-2xl border border-border bg-card">
          {rows.length === 0 ? (
            <p className="p-10 text-center text-muted-foreground">No articles yet. Write your first, or upload a Markdown file.</p>
          ) : rows.map((a) => (
            <Link key={a.id} href={`/dashboard/${id}/articles/${a.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-secondary/60">
              <div className="min-w-0">
                <p className="truncate font-medium">{a.title}</p>
                <p className="truncate text-xs text-muted-foreground">/{a.site_categories?.slug}/{a.slug} · {a.site_categories?.name} · {a.read_minutes} min</p>
              </div>
              <Badge variant={a.status === 'published' ? 'default' : 'secondary'}>{a.status === 'published' ? 'Published' : 'Draft'}</Badge>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
