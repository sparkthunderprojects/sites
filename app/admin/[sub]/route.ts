import { NextResponse, type NextRequest } from 'next/server';
import { getUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

// <site domain>/admin ends up here on the app's own address, where the sign-in lives.
export async function GET(req: NextRequest, { params }: { params: Promise<{ sub: string }> }) {
  const { sub } = await params;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? req.nextUrl.host;
  const proto = req.headers.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  const go = (path: string) => NextResponse.redirect(new URL(path, `${proto}://${host}`), 302);
  if (!(await getUser())) return go(`/login?next=${encodeURIComponent(`/admin/${sub}`)}`);
  const supabase = await createClient();
  const { data } = await supabase.from('sites').select('id').eq('subdomain', sub.slice(0, 63)).eq('kind', 'builder').maybeSingle();
  return go(data ? `/dashboard/${data.id}/admin` : '/dashboard');
}
