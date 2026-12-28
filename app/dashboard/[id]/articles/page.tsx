import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AdminShell } from '@/components/admin/admin-shell';
import { adminSite } from '@/lib/admin-site';

export const metadata: Metadata = { title: 'Articles' };

export default async function ArticlesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, site, supabase, liveUrl } = await adminSite(id);
  const { data } = await supabase
    .from('site_articles')
    .select('id, title, slug, status, published_at, updated_at, read_minutes, site_categories(name, slug)')
    .eq('site_id', id)
    .order('updated_at', { ascending: false });
  const rows = (data ?? []) as unknown as { id: string; title: string; slug: string; status: string; updated_at: string; read_minutes: number; site_categories: { name: string; slug: string } | null }[];

  return (
    <AdminShell siteId={site.id} siteName={site.name} liveUrl={liveUrl} email={user.email} active="articles" title="Articles" intro={`Write, upload and publish articles for ${site.name}.`}>
        <Button asChild className="gap-2"><Link href={`/dashboard/${id}/articles/new`}><Plus className="h-4 w-4" /> New article</Link></Button>
        <div className="mt-6 divide-y divide-border rounded-2xl border border-border bg-card">
          {rows.length === 0 ? (
            <p className="p-10 text-center text-muted-foreground">No articles yet. Write your first, or upload a Word document.</p>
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
    </AdminShell>
  );
}
