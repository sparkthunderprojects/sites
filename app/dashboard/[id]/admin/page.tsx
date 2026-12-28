import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/admin-shell';
import { adminSite } from '@/lib/admin-site';
import { bannerStatus, readBanners } from '@/lib/banners';
import { parseDoc } from '@/lib/doc';

export const metadata: Metadata = { title: 'Admin', robots: { index: false } };

export default async function AdminHome({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, site, supabase, liveUrl } = await adminSite(id);
  const doc = parseDoc(site.published_json ?? site.draft_json);
  const hero = doc?.pages[0]?.sections.find((s) => s.type === 'hero');
  const live = hero ? readBanners(hero.props).filter((b) => bannerStatus(b) === 'live').length : 0;
  const count = async (status: string) => (await supabase.from('site_articles').select('id', { count: 'exact', head: true }).eq('site_id', id).eq('status', status)).count ?? 0;
  const [published, drafts] = await Promise.all([count('published'), count('draft')]);
  const messages = (await supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('site_id', id)).count ?? 0;
  const cards = [
    { href: 'banners', label: 'Banners showing', value: live, action: 'Change banners' },
    { href: 'articles', label: 'Articles live', value: published, action: 'Manage articles' },
    { href: 'articles/new', label: 'Drafts', value: drafts, action: 'Write or upload an article' },
    { href: 'submissions', label: 'Messages', value: messages, action: 'Read messages' },
  ];
  return (
    <AdminShell siteId={site.id} siteName={site.name} liveUrl={liveUrl} email={user.email} active="admin" title={`${site.name} admin`} intro="Banners, articles, pictures and pages in one place.">
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <Link key={c.label} href={`/dashboard/${id}/${c.href}`} className="rounded-2xl border border-border bg-card p-5 hover:bg-secondary/60">
            <p className="text-sm text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-4xl font-semibold">{c.value}</p>
            <p className="mt-3 text-sm underline underline-offset-4">{c.action}</p>
          </Link>
        ))}
      </div>
    </AdminShell>
  );
}
