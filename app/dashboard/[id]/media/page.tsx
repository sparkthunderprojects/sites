import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/admin-shell';
import { MediaManager } from '@/components/admin/media-manager';
import { adminSite } from '@/lib/admin-site';
import { mediaConfig } from '@/lib/media-config';

export const metadata: Metadata = { title: 'Media', robots: { index: false } };

export default async function MediaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, site, liveUrl } = await adminSite(id);
  return (
    <AdminShell siteId={site.id} siteName={site.name} liveUrl={liveUrl} email={user.email} active="media" title="Media" intro="Your picture library. Use any of these on banners and articles.">
      <MediaManager media={await mediaConfig(user.id)} />
    </AdminShell>
  );
}
