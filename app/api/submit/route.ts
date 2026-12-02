import { NextResponse } from 'next/server';
import { z } from 'zod';
import { clientIp } from '@/lib/auth';
import { createAnonClient } from '@/lib/supabase/server';

const body = z.object({
  siteId: z.string().uuid(),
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

  const supabase = await createAnonClient();
  const { data, error } = await supabase.rpc('submit_message', {
    p_site_id: siteId,
    p_page: page,
    p_name: fields.name,
    p_email: fields.email,
    p_message: fields.message,
    p_client: await clientIp(),
  });
  if (error) return NextResponse.json({ error: 'Could not send your message.' }, { status: 500 });
  if (data === 'rate_limited') return NextResponse.json({ error: 'Too many messages. Please try again later.' }, { status: 429 });
  if (data === 'not_found') return NextResponse.json({ error: 'This site is not accepting messages.' }, { status: 404 });
  if (data !== 'ok') return NextResponse.json({ error: 'Please check your details.' }, { status: 400 });
  return NextResponse.json({ ok: true });
}
