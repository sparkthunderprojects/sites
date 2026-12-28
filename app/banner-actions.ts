'use server';

import { z } from 'zod';
import { BANNER_KEYS, BANNER_KINDS, type Banner } from '@/lib/banners';
import { docSchema, safeImage, type SiteDoc } from '@/lib/doc';
import { getUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

const MAIN_KEYS = ['imageUrl', 'imageWidth', 'imageHeight', 'imageAlt', 'eyebrow', 'heading', 'subheading', 'primaryLabel', 'primaryHref', 'secondaryLabel', 'secondaryHref'] as const;

const text = z.record(z.string().max(40), z.string().max(3000));
const input = z.object({ banners: z.array(text).min(1, 'Keep at least one banner.').max(30, 'You can have up to 30 banners.'), main: text });

/** Saves the home banners to the live site (and the editor's draft) without publishing other unpublished edits. */
export async function saveBanners(siteId: string, raw: { banners: Banner[]; main: Record<string, string> }): Promise<{ ok: boolean; error?: string }> {
  if (!(await getUser())) return { ok: false, error: 'Please log in again.' };
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const banners: Record<string, string>[] = [];
  for (const b of parsed.data.banners) {
    if (!(b.kind in BANNER_KINDS)) return { ok: false, error: 'Unknown banner type.' };
    const clean: Record<string, string> = {};
    for (const k of BANNER_KEYS) if (b[k]) clean[k] = b[k];
    for (const k of ['image', 'mobileImage', 'bg']) if (clean[k] && !safeImage(clean[k])) return { ok: false, error: `"${clean.name || 'A banner'}" has a picture address that is not allowed.` };
    if (b.kind !== 'main' && !clean.image) return { ok: false, error: `Add a picture to "${clean.name || 'your new banner'}" before saving.` };
    if (clean.startsAt && clean.endsAt && Date.parse(clean.endsAt) <= Date.parse(clean.startsAt)) return { ok: false, error: `"${clean.name || 'A banner'}" ends before it starts.` };
    banners.push(clean);
  }

  const supabase = await createClient();
  const { data: site } = await supabase.from('sites').select('draft_json, published_json').eq('id', siteId).eq('kind', 'builder').maybeSingle();
  if (!site) return { ok: false, error: 'Site not found.' };

  const apply = (json: unknown): SiteDoc | null => {
    if (!json) return null;
    const doc = structuredClone(json) as SiteDoc;
    const hero = doc.pages?.[0]?.sections.find((s) => s.type === 'hero');
    if (!hero) return null;
    hero.props.style = 'banner';
    hero.props.slides = banners;
    for (const k of MAIN_KEYS) if (k in parsed.data.main) hero.props[k] = parsed.data.main[k];
    for (const k of Object.keys(hero.props)) if (/^slide[2-6]/.test(k)) delete hero.props[k];
    return docSchema.safeParse(doc).success ? doc : null;
  };

  const draft_json = apply(site.draft_json);
  if (!draft_json) return { ok: false, error: 'Could not save. Check the home page still has its top banner section.' };
  const published_json = apply(site.published_json);
  const { data, error } = await supabase.from('sites').update(published_json ? { draft_json, published_json } : { draft_json }).eq('id', siteId).select('id');
  if (error || !data?.length) return { ok: false, error: 'Could not save. Is this your site?' };
  return { ok: true };
}
