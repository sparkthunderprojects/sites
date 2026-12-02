import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ExternalLink, Globe, Inbox, Pencil, Sparkles } from 'lucide-react';
import { DashboardHeader } from '@/components/app/dashboard-header';
import { NewSiteDialog } from '@/components/app/new-site-dialog';
import { LinkSiteDialog } from '@/components/app/link-site-dialog';
import { DocPreview } from '@/components/app/template-preview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { rootDomain } from '@/lib/supabase/config';
import { parseDoc } from '@/lib/doc';
import { siteUrl } from '@/lib/site-url';

export const metadata: Metadata = { title: 'Your sites' };

interface Row {
  id: string;
  kind: 'builder' | 'external';
  name: string;
  subdomain: string | null;
  external_url: string | null;
  draft_json: unknown;
  published_at: string | null;
  inbox: number;
}

export default async function DashboardPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const root = await rootDomain();
  const [{ data: sites }, { data: counts }] = await Promise.all([
    supabase
      .from('sites')
      .select('id, kind, name, subdomain, external_url, draft_json, published_at')
      .order('updated_at', { ascending: false }),
    supabase.rpc('my_site_message_counts'),
  ]);
  const countMap = new Map<string, number>((counts ?? []).map((c: { site_id: string; n: number }) => [c.site_id, Number(c.n)]));
  const results: Row[] = (sites ?? []).map((s) => ({ ...(s as Omit<Row, 'inbox'>), inbox: countMap.get(s.id) ?? 0 }));

  return (
    <>
      <DashboardHeader email={user.email} />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-semibold">Your sites</h1>
            <p className="mt-2 text-muted-foreground">Build, publish and keep an eye on messages.</p>
          </div>
          {results.length > 0 ? <div className="flex gap-2"><LinkSiteDialog /><NewSiteDialog /></div> : null}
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
              if (s.kind === 'external') {
                return (
                  <article key={s.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                    <div className="grid h-[210px] place-items-center border-b border-border bg-secondary text-center">
                      <div>
                        <Globe className="mx-auto h-8 w-8 text-muted-foreground" />
                        <p className="mt-3 text-sm text-muted-foreground">Linked site</p>
                      </div>
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="truncate font-sans text-lg font-semibold tracking-normal">{s.name}</h2>
                        <Badge variant="secondary">Linked</Badge>
                      </div>
                      <p className="mt-1 truncate text-sm text-muted-foreground">{s.external_url?.replace(/^https?:\/\//, '')}</p>
                      <div className="mt-5">
                        <Button asChild size="sm" variant="outline" className="gap-1.5">
                          <a href={s.external_url ?? '#'} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" /> Open site</a>
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              }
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
                      <Globe className="h-3.5 w-3.5 shrink-0" /> {root ? `${s.subdomain}.${root}` : `/s/${s.subdomain}`}
                    </p>
                    <div className="mt-5 flex items-center gap-2">
                      <Button asChild size="sm" className="gap-1.5"><Link href={`/dashboard/${s.id}`}><Pencil className="h-3.5 w-3.5" /> Edit</Link></Button>
                      {live ? (
                        <Button asChild size="sm" variant="outline" className="gap-1.5">
                          <a href={siteUrl(s.subdomain ?? '', root)} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" /> View</a>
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
