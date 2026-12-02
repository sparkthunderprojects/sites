import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { DashboardHeader } from '@/components/app/dashboard-header';
import { getUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const metadata: Metadata = { title: 'Messages' };

export default async function SubmissionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = (await getUser())!;
  const db = await getDb();
  const site = await db.prepare('SELECT id, name FROM sites WHERE id = ? AND user_id = ?').bind(id, user.id).first<{ id: string; name: string }>();
  if (!site) notFound();
  const { results } = await db
    .prepare('SELECT id, page, data_json, created_at FROM submissions WHERE site_id = ? ORDER BY created_at DESC LIMIT 200')
    .bind(id)
    .all<{ id: string; page: string; data_json: string; created_at: number }>();

  return (
    <>
      <DashboardHeader email={user.email} />
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Link href={`/dashboard/${id}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to editor
        </Link>
        <h1 className="mt-4 text-4xl font-semibold">Messages</h1>
        <p className="mt-2 text-muted-foreground">Everything visitors have sent through {site.name}.</p>
        <div className="mt-10 space-y-4">
          {results.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">No messages yet.</p>
          ) : (
            results.map((r) => {
              let d: Record<string, string> = {};
              try { d = JSON.parse(r.data_json); } catch {}
              return (
                <article key={r.id} className="rounded-2xl border border-border bg-card p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-sans text-base font-semibold tracking-normal">{d.name || 'Anonymous'}</h2>
                    <time className="text-xs text-muted-foreground" dateTime={new Date(r.created_at).toISOString()}>
                      {new Date(r.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC
                    </time>
                  </div>
                  {d.email ? <a className="text-sm text-muted-foreground underline underline-offset-4" href={`mailto:${d.email}`}>{d.email}</a> : null}
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{d.message}</p>
                  <p className="mt-4 text-xs text-muted-foreground">From /{r.page}</p>
                </article>
              );
            })
          )}
        </div>
      </main>
    </>
  );
}
