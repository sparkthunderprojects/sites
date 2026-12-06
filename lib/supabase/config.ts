import { getCloudflareContext } from '@opennextjs/cloudflare';

/** Sparksite lives in its own schema inside the shared Supabase project. */
export const DB_SCHEMA = 'sparksite';

/** Supabase URL and publishable (public) key. Read from process.env, falling back to Worker vars. */
export async function supabaseConfig(): Promise<{ url: string; key: string }> {
  let url = process.env.SUPABASE_URL;
  let key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    const { env } = await getCloudflareContext({ async: true });
    url = env.SUPABASE_URL;
    key = env.SUPABASE_PUBLISHABLE_KEY;
  }
  if (!url || !key) throw new Error('Supabase is not configured.');
  return { url, key };
}

/** ROOT_DOMAIN (e.g. "sparksite.app") when wildcard subdomains are enabled, otherwise "". */
export async function rootDomain(): Promise<string> {
  if (process.env.ROOT_DOMAIN) return process.env.ROOT_DOMAIN;
  const { env } = await getCloudflareContext({ async: true });
  return env.ROOT_DOMAIN ?? '';
}
