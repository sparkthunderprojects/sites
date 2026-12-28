import Link from 'next/link';
import { ExternalLink, FileText, Images, LayoutDashboard, LayoutTemplate, Mail, PanelsTopLeft } from 'lucide-react';
import { DashboardHeader } from '@/components/app/dashboard-header';

const ITEMS = [
  { key: 'admin', label: 'Admin home', icon: LayoutDashboard },
  { key: 'banners', label: 'Banners', icon: PanelsTopLeft },
  { key: 'articles', label: 'Articles', icon: FileText },
  { key: 'media', label: 'Media', icon: Images },
  { key: '', label: 'Pages and settings', icon: LayoutTemplate },
  { key: 'submissions', label: 'Messages', icon: Mail },
] as const;

export function AdminShell({ siteId, siteName, liveUrl, email, active, title, intro, children }: {
  siteId: string; siteName: string; liveUrl: string; email: string; active: string; title: string; intro?: string; children: React.ReactNode;
}) {
  return (
    <>
      <DashboardHeader email={email} />
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-8 md:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:flex-col">
          <p className="hidden px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground md:block">{siteName}</p>
          {ITEMS.map((i) => (
            <Link key={i.key} href={`/dashboard/${siteId}${i.key ? `/${i.key}` : ''}`} aria-current={active === i.key ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm ${active === i.key ? 'bg-secondary font-medium' : 'text-muted-foreground hover:bg-secondary/60'}`}>
              <i.icon className="h-4 w-4" />{i.label}
            </Link>
          ))}
          {liveUrl ? <a href={liveUrl} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary/60"><ExternalLink className="h-4 w-4" />View site</a> : null}
        </nav>
        <main className="min-w-0">
          <h1 className="text-3xl font-semibold">{title}</h1>
          {intro ? <p className="mb-6 mt-2 text-muted-foreground">{intro}</p> : <div className="mb-6" />}
          {children}
        </main>
      </div>
    </>
  );
}
