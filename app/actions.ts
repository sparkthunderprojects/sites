'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { clientIp, createSession, destroySession, getUser, hashPassword, verifyPassword } from '@/lib/auth';
import { getDb, rateLimit } from '@/lib/db';
import { docSchema, slugify, validSubdomain, type SiteDoc } from '@/lib/doc';
import { newId } from '@/lib/blocks';
import { buildTemplate, TEMPLATES } from '@/lib/templates';

export interface FormState {
  error?: string;
}

const credentials = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(200),
  password: z.string().min(8, 'Use at least 8 characters.').max(200),
});

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = credentials.safeParse({ email: formData.get('email'), password: formData.get('password') });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!(await rateLimit(`signup:${await clientIp()}`, 8, 3600))) return { error: 'Too many attempts. Try again later.' };

  const db = await getDb();
  const exists = await db.prepare('SELECT 1 FROM users WHERE email = ?').bind(parsed.data.email).first();
  if (exists) return { error: 'An account with that email already exists.' };

  const id = newId() + newId();
  await db
    .prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
    .bind(id, parsed.data.email, await hashPassword(parsed.data.password), Date.now())
    .run();
  await createSession(id);
  redirect('/dashboard');
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = credentials.safeParse({ email: formData.get('email'), password: formData.get('password') });
  if (!parsed.success) return { error: 'Check your email and password.' };
  if (!(await rateLimit(`login:${await clientIp()}`, 10, 900))) return { error: 'Too many attempts. Try again in a few minutes.' };

  const db = await getDb();
  const user = await db
    .prepare('SELECT id, password_hash FROM users WHERE email = ?')
    .bind(parsed.data.email)
    .first<{ id: string; password_hash: string }>();
  const ok = user ? await verifyPassword(parsed.data.password, user.password_hash) : false;
  if (!user || !ok) return { error: 'Incorrect email or password.' };
  await createSession(user.id);
  redirect('/dashboard');
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect('/');
}

async function requireUser() {
  const user = await getUser();
  if (!user) redirect('/login');
  return user;
}

async function uniqueSubdomain(base: string): Promise<string> {
  const db = await getDb();
  let root = slugify(base).slice(0, 24) || 'site';
  if (root.length < 3) root = `${root}-site`;
  for (let i = 0; i < 6; i++) {
    const candidate = i === 0 ? root : `${root}-${Math.random().toString(36).slice(2, 6)}`;
    if (validSubdomain(candidate)) continue;
    const taken = await db.prepare('SELECT 1 FROM sites WHERE subdomain = ?').bind(candidate).first();
    if (!taken) return candidate;
  }
  return `site-${newId()}`;
}

export async function createSite(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(formData.get('name') ?? '').trim().slice(0, 60);
  const template = String(formData.get('template') ?? 'blank');
  if (!name) return { error: 'Give your site a name.' };
  if (!TEMPLATES.some((t) => t.id === template)) return { error: 'Choose a template.' };

  const db = await getDb();
  const count = await db.prepare('SELECT COUNT(*) AS n FROM sites WHERE user_id = ?').bind(user.id).first<{ n: number }>();
  if ((count?.n ?? 0) >= 10) return { error: 'You have reached the limit of 10 sites.' };

  const doc = buildTemplate(template, name);
  const id = newId() + newId();
  const now = Date.now();
  await db
    .prepare('INSERT INTO sites (id, user_id, name, subdomain, draft_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(id, user.id, name, await uniqueSubdomain(name), JSON.stringify(doc), now, now)
    .run();
  redirect(`/dashboard/${id}`);
}

export type SaveResult = { ok: true; updatedAt: number } | { ok: false; error: string };

function validateDoc(input: unknown): { doc: SiteDoc } | { error: string } {
  const res = docSchema.safeParse(input);
  if (!res.success) {
    const issue = res.error.issues[0];
    return { error: `${issue.path.join('.') || 'Site'}: ${issue.message}` };
  }
  return { doc: res.data as SiteDoc };
}

export async function saveDraft(siteId: string, input: unknown): Promise<SaveResult> {
  const user = await requireUser();
  const v = validateDoc(input);
  if ('error' in v) return { ok: false, error: v.error };
  const db = await getDb();
  const now = Date.now();
  const res = await db
    .prepare('UPDATE sites SET draft_json = ?, name = ?, updated_at = ? WHERE id = ? AND user_id = ?')
    .bind(JSON.stringify(v.doc), v.doc.brand.name, now, siteId, user.id)
    .run();
  if (!res.meta.changes) return { ok: false, error: 'Site not found.' };
  return { ok: true, updatedAt: now };
}

export async function publishSite(siteId: string, input: unknown): Promise<SaveResult> {
  const user = await requireUser();
  const v = validateDoc(input);
  if ('error' in v) return { ok: false, error: v.error };
  const db = await getDb();
  const now = Date.now();
  const json = JSON.stringify(v.doc);
  const res = await db
    .prepare('UPDATE sites SET draft_json = ?, published_json = ?, published_at = ?, name = ?, updated_at = ? WHERE id = ? AND user_id = ?')
    .bind(json, json, now, v.doc.brand.name, now, siteId, user.id)
    .run();
  if (!res.meta.changes) return { ok: false, error: 'Site not found.' };
  return { ok: true, updatedAt: now };
}

export async function unpublishSite(siteId: string): Promise<{ ok: boolean }> {
  const user = await requireUser();
  const db = await getDb();
  await db
    .prepare('UPDATE sites SET published_json = NULL, published_at = NULL WHERE id = ? AND user_id = ?')
    .bind(siteId, user.id)
    .run();
  return { ok: true };
}

export async function changeSubdomain(siteId: string, value: string): Promise<{ ok: boolean; error?: string; subdomain?: string }> {
  const user = await requireUser();
  const sub = value.trim().toLowerCase();
  const problem = validSubdomain(sub);
  if (problem) return { ok: false, error: problem };
  const db = await getDb();
  const taken = await db.prepare('SELECT id FROM sites WHERE subdomain = ? AND id != ?').bind(sub, siteId).first();
  if (taken) return { ok: false, error: 'That address is already taken.' };
  const res = await db.prepare('UPDATE sites SET subdomain = ? WHERE id = ? AND user_id = ?').bind(sub, siteId, user.id).run();
  if (!res.meta.changes) return { ok: false, error: 'Site not found.' };
  return { ok: true, subdomain: sub };
}

export async function deleteSite(siteId: string): Promise<void> {
  const user = await requireUser();
  const db = await getDb();
  await db.prepare('DELETE FROM submissions WHERE site_id IN (SELECT id FROM sites WHERE id = ? AND user_id = ?)').bind(siteId, user.id).run();
  await db.prepare('DELETE FROM sites WHERE id = ? AND user_id = ?').bind(siteId, user.id).run();
  redirect('/dashboard');
}
