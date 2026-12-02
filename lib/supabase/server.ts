import { createServerClient } from '@supabase/ssr';
import { createClient as createPlainClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { supabaseConfig } from './config';

/** Client acting as the signed-in user (cookie session). Row level security applies. */
export async function createClient() {
  const { url, key } = await supabaseConfig();
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options);
        } catch {
          // Called from a Server Component: the middleware refreshes the session instead.
        }
      },
    },
  });
}

/** Anonymous client for public RPC calls (published sites, contact form). */
export async function createAnonClient() {
  const { url, key } = await supabaseConfig();
  return createPlainClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
