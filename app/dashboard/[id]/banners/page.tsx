import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/admin-shell';
import { BannerManager } from '@/components/admin/banner-manager';
import { adminSite } from '@/lib/admin-site';
import { readBanners } from '@/lib/banners';
import { parseDoc } from '@/lib/doc';
import { mediaConfig } from '@/lib/media-config';

export const metadata: Metadata = { title: 'Banners', robots: { index: false } };

export default async function BannersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, site, liveUrl } = await adminSite(id);
  const doc = parseDoc(site.published_json ?? site.draft_json);
  const hero = doc?.pages[0]?.sections.find((s) => s.type === 'hero');
  const main: Record<string, string> = {};
  if (hero) for (const [k, v] of Object.entries(hero.props)) if (typeof v === 'string' && /^(image(Url|Width|Height|Alt)|eyebrow|heading|subheading|(primary|secondary)(Label|Href))$/.test(k)) main[k] = v;
  return (
    <AdminShell siteId={site.id} siteName={site.name} liveUrl={liveUrl} email={user.email} active="banners" title="Banners" intro="The rotating banners at the top of your home page. Add, upload, reorder, hide or schedule them.">
      {doc && hero ? (
        <BannerManager siteId={site.id} doc={doc} initial={readBanners(hero.props)} initialMain={main} media={await mediaConfig(user.id)} />
      ) : (
        <p>Your home page has no top banner section yet. <Link className="underline" href={`/dashboard/${id}`}>Add a Hero section in Pages and settings</Link> first.</p>
      )}
    </AdminShell>
  );
}
