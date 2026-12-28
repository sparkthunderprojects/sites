'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getUser, siteOrigin } from '@/lib/auth';
import { docSchema, slugify, validSubdomain, type SiteDoc } from '@/lib/doc';
import { buildTemplate, TEMPLATES } from '@/lib/templates';
import { readingMinutes, slugifyArticle } from '@/lib/articles';

export interface FormState {
  error?: string;
  notice?: string;
}

const email = z.string().trim().toLowerCase().email('Enter a valid email address.').max(200);
const password = z.string().min(8, 'Use at least 8 characters.').max(200);

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.object({ email, password }).safeParse({ email: formData.get('email'), password: formData.get('password') });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/confirm?next=/dashboard` },
  });
  if (error) return { error: error.message };
  if (data.session) redirect('/dashboard');
  return { notice: 'Check your email for a confirmation link, then log in.' };
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.object({ email, password: z.string().min(1).max(200) }).safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) return { error: 'Check your email and password.' };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: /confirm/i.test(error.message) ? 'Please confirm your email first. Check your inbox.' : 'Incorrect email or password.' };
  }
  // Only a same-site admin path is honoured, so the login page cannot be used to bounce people elsewhere.
  const next = String(formData.get('next') ?? '');
  const sub = next.match(/^\/admin\/([a-z0-9-]{1,63})$/)?.[1];
  if (sub) {
    const { data } = await supabase.from('sites').select('id').eq('subdomain', sub).eq('kind', 'builder').maybeSingle();
    if (data) redirect(`/dashboard/${data.id}/admin`);
  }
  redirect('/dashboard');
}

export async function forgotPassword(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = email.safeParse(formData.get('email'));
  if (!parsed.success) return { error: 'Enter a valid email address.' };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${await siteOrigin()}/auth/confirm?next=/reset-password`,
  });
  // Same message whether or not the account exists.
  return { notice: 'If that email has an account, a reset link is on its way.' };
}

export async function resetPassword(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = password.safeParse(formData.get('password'));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) return { error: error.message };
  redirect('/dashboard');
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/');
}

async function requireUser() {
  const user = await getUser();
  if (!user) redirect('/login');
  return user;
}

function subdomainCandidates(name: string): string[] {
  let root = slugify(name).slice(0, 24) || 'site';
  if (root.length < 3) root = `${root}-site`;
  const out = [root];
  for (let i = 0; i < 5; i++) out.push(`${root}-${Math.random().toString(36).slice(2, 6)}`);
  return out.filter((c) => !validSubdomain(c));
}

export async function createSite(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(formData.get('name') ?? '').trim().slice(0, 60);
  const template = String(formData.get('template') ?? 'blank');
  if (!name) return { error: 'Give your site a name.' };
  if (!TEMPLATES.some((t) => t.id === template)) return { error: 'Choose a template.' };

  const supabase = await createClient();
  const doc = buildTemplate(template, name);
  for (const subdomain of subdomainCandidates(name)) {
    const { data, error } = await supabase
      .from('sites')
      .insert({ user_id: user.id, kind: 'builder', name, subdomain, draft_json: doc })
      .select('id')
      .single();
    if (!error && data) {
      if (template === 'petty-society') await seedPettySociety(supabase, data.id);
      redirect(`/dashboard/${data.id}`);
    }
    if (error?.code === '23505') continue; // subdomain taken, try the next one
    if (error?.code === '42501') return { error: 'You have reached the limit of 10 sites.' };
    return { error: 'Could not create the site. Please try again.' };
  }
  return { error: 'Could not find a free address. Try a different name.' };
}

export async function linkExternalSite(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(formData.get('name') ?? '').trim().slice(0, 60);
  let url = String(formData.get('url') ?? '').trim();
  if (!name) return { error: 'Give the site a name.' };
  if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw new Error();
    url = u.toString();
  } catch {
    return { error: 'Enter a valid website address.' };
  }
  const supabase = await createClient();
  const { error } = await supabase.from('sites').insert({ user_id: user.id, kind: 'external', name, external_url: url });
  if (error) return { error: error.code === '42501' ? 'You have reached the limit of 10 sites.' : 'Could not link the site.' };
  redirect('/dashboard');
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
  await requireUser();
  const v = validateDoc(input);
  if ('error' in v) return { ok: false, error: v.error };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('sites')
    .update({ draft_json: v.doc, name: v.doc.brand.name })
    .eq('id', siteId)
    .eq('kind', 'builder')
    .select('id');
  if (error || !data?.length) return { ok: false, error: 'Could not save. Is this your site?' };
  return { ok: true, updatedAt: Date.now() };
}

export async function publishSite(siteId: string, input: unknown): Promise<SaveResult> {
  await requireUser();
  const v = validateDoc(input);
  if ('error' in v) return { ok: false, error: v.error };
  const supabase = await createClient();
  const now = new Date();
  const { data, error } = await supabase
    .from('sites')
    .update({ draft_json: v.doc, published_json: v.doc, published_at: now.toISOString(), name: v.doc.brand.name })
    .eq('id', siteId)
    .eq('kind', 'builder')
    .select('id');
  if (error || !data?.length) return { ok: false, error: 'Could not publish. Is this your site?' };
  return { ok: true, updatedAt: now.getTime() };
}

export async function unpublishSite(siteId: string): Promise<{ ok: boolean }> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from('sites').update({ published_json: null, published_at: null }).eq('id', siteId);
  return { ok: !error };
}

export async function changeSubdomain(siteId: string, value: string): Promise<{ ok: boolean; error?: string; subdomain?: string }> {
  await requireUser();
  const sub = value.trim().toLowerCase();
  const problem = validSubdomain(sub);
  if (problem) return { ok: false, error: problem };
  const supabase = await createClient();
  const { data, error } = await supabase.from('sites').update({ subdomain: sub }).eq('id', siteId).eq('kind', 'builder').select('id');
  if (error?.code === '23505') return { ok: false, error: 'That address is already taken.' };
  if (error || !data?.length) return { ok: false, error: 'Could not update the address.' };
  return { ok: true, subdomain: sub };
}

export async function deleteSite(siteId: string): Promise<void> {
  await requireUser();
  const supabase = await createClient();
  await supabase.from('sites').delete().eq('id', siteId);
  redirect('/dashboard');
}

type Supa = Awaited<ReturnType<typeof createClient>>;

/** Loads the Petty Society stories into a new site. Fully written articles are published; summaries become drafts. */
async function seedPettySociety(supabase: Supa, siteId: string): Promise<void> {
  const seed = (await import('@/lib/petty-seed.json')).default as {
    articles: { slug: string; title: string; category: string; excerpt: string; author: string; date: string; image: string; imageAlt: string; body: string; authorBio: string; draft: boolean }[];
  };
  const names = [...new Set(seed.articles.map((a) => a.category))];
  const { data: cats } = await supabase
    .from('site_categories')
    .insert(names.map((name, i) => ({ site_id: siteId, name, slug: slugifyArticle(name), sort: i })))
    .select('id, name');
  const byName = new Map((cats ?? []).map((c) => [c.name, c.id]));
  const rows = seed.articles.map((a) => ({
    site_id: siteId,
    category_id: byName.get(a.category),
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    body: a.body,
    cover_url: a.image,
    cover_alt: a.imageAlt,
    author_name: a.author,
    author_bio: a.authorBio,
    read_minutes: readingMinutes(a.body),
    status: a.draft ? 'draft' : 'published',
    published_at: a.draft ? null : a.date,
  }));
  await supabase.from('site_articles').insert(rows);
}

export async function setCustomDomain(siteId: string, value: string): Promise<{ ok: boolean; error?: string; domain?: string }> {
  await requireUser();
  let d = value.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0].replace(/^www\./, '');
  if (d && !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(d)) return { ok: false, error: 'Enter a domain like example.com.' };
  if (d.endsWith('.workers.dev') || d.endsWith('.localhost')) return { ok: false, error: 'That domain cannot be used.' };
  const supabase = await createClient();
  const { data, error } = await supabase.from('sites').update({ custom_domain: d || null }).eq('id', siteId).eq('kind', 'builder').select('id');
  if (error?.code === '23505') return { ok: false, error: 'That domain is already connected to another site.' };
  if (error || !data?.length) return { ok: false, error: 'Could not save the domain.' };
  return { ok: true, domain: d };
}
