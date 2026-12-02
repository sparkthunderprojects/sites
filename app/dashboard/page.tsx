import type { Metadata } from 'next';
import Link from 'next/link';
import { ExternalLink, Globe, Inbox, Pencil, Sparkles } from 'lucide-react';
import { DashboardHeader } from '@/components/app/dashboard-header';
import { NewSiteDialog } from '@/components/app/new-site-dialog';
import { DocPreview } from '@/components/app/template-preview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getUser } from '@/lib/auth';
import { getDb, getEnv } from '@/lib/db';
import { parseDoc } from '@/lib/doc';
import { siteUrl } from '@/lib/site-url';

export const metadata: Metadata = { title: 'Your sites' };

interface Row {
  id: string;
  name: string;
  subdomain: string;
  draft_json: string;
  published_at: number | null;
  updated_at: number;
  inbox: number;
}

export default async function DashboardPage() {
  const user = (await getUser())!;
  const db = await getDb();
  const env = await getEnv();
  const { results } = await db
    .prepare(
      `SELECT s.id, s.name, s.subdomain, s.draft_json, s.published_at, s.updated_at,
              (SELECT COUNT(*) FROM submissions WHERE site_id = s.id) AS inbox
       FROM sites s WHERE s.user_id = ? ORDER BY s.updated_at DESC`,
    )
    .bind(user.id)
    .all<Row>();

  return (
    <>
      <DashboardHeader email={user.email} />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-semibold">Your sites</h1>
            <p className="mt-2 text-muted-foreground">Build, publish and keep an eye on messages.</p>
          </div>
          {results.length > 0 ? <NewSiteDialog /> : null}
        </div>

        {results.length === 0 ? (
          <div className="mt-12 grid place-items-center rounded-3xl border border-dashed border-border bg-card/60 px-6 py-24 text-center">
            <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-3xl font-semibold">Make your first site</h2>
            <p className="mt-3 max-w-md text-muted-foreground">Choose a template, change the words and publish. It takes about ten minutes.</p>
            <div className="mt-8"><NewSiteDialog /></div>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((s) => {
              const doc = parseDoc(s.draft_json);
              const live = !!s.published_at;
              return (
                <article key={s.id} className="group overflow-hidden rounded-2xl border border-border bg-card">
                  <div className="relative border-b border-border">
                    {doc ? <DocPreview doc={doc} height={210} /> : <div className="h-[210px] bg-secondary" />}
                    <Link href={`/dashboard/${s.id}`} className="absolute inset-0 z-10" aria-label={`Edit ${s.name}`} />
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="truncate font-sans text-lg font-semibold tracking-normal">{s.name}</h2>
                      <Badge variant={live ? 'default' : 'secondary'}>{live ? 'Live' : 'Draft'}</Badge>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                      <Globe className="h-3.5 w-3.5 shrink-0" /> {env.ROOT_DOMAIN ? `${s.subdomain}.${env.ROOT_DOMAIN}` : `/s/${s.subdomain}`}
                    </p>
                    <div className="mt-5 flex items-center gap-2">
                      <Button asChild size="sm" className="gap-1.5"><Link href={`/dashboard/${s.id}`}><Pencil className="h-3.5 w-3.5" /> Edit</Link></Button>
                      {live ? (
                        <Button asChild size="sm" variant="outline" className="gap-1.5">
                          <a href={siteUrl(s.subdomain, env.ROOT_DOMAIN)} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" /> View</a>
                        </Button>
                      ) : null}
                      <Button asChild size="sm" variant="ghost" className="ml-auto gap-1.5">
                        <Link href={`/dashboard/${s.id}/submissions`}><Inbox className="h-3.5 w-3.5" /> {s.inbox}</Link>
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
