import { NextResponse } from 'next/server';
import { z } from 'zod';
import { clientIp } from '@/lib/auth';
import { getDb, rateLimit } from '@/lib/db';
import { newId } from '@/lib/blocks';

const body = z.object({
  siteId: z.string().min(1).max(40),
  page: z.string().max(40),
  hp: z.string().max(200).optional(),
  fields: z.object({
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().email().max(200),
    message: z.string().trim().min(1).max(4000),
  }),
});

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 12_000) return NextResponse.json({ error: 'Message too large.' }, { status: 413 });

  let json: unknown;
  try { json = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const parsed = body.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: 'Please fill in your name, a valid email and a message.' }, { status: 400 });
  const { siteId, page, hp, fields } = parsed.data;

  // Honeypot: pretend success so bots learn nothing.
  if (hp) return NextResponse.json({ ok: true });

  const ip = await clientIp();
  if (!(await rateLimit(`submit:${ip}:${siteId}`, 5, 600))) {
    return NextResponse.json({ error: 'Too many messages. Please try again later.' }, { status: 429 });
  }

  const db = await getDb();
  const site = await db.prepare('SELECT id FROM sites WHERE id = ? AND published_json IS NOT NULL').bind(siteId).first();
  if (!site) return NextResponse.json({ error: 'This site is not accepting messages.' }, { status: 404 });

  await db
    .prepare('INSERT INTO submissions (id, site_id, page, data_json, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(newId() + newId(), siteId, page.replace(/[^a-z0-9-]/g, ''), JSON.stringify(fields), Date.now())
    .run();
  return NextResponse.json({ ok: true });
}
