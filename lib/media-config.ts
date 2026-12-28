import { supabaseConfig } from './supabase/config';

export async function mediaConfig(userId: string) {
  return { ...(await supabaseConfig()), userId };
}
