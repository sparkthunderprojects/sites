import type { Metadata } from 'next';
import { login } from '@/app/actions';
import { AuthForm } from '@/components/app/auth-form';

export const metadata: Metadata = { title: 'Log in', robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Welcome back</h1>
      <p className="mb-8 mt-3 text-muted-foreground">Log in to keep building.</p>
      <AuthForm action={login} mode="login" next={next} initialError={error === 'link' ? 'That link has expired. Request a new one.' : undefined} />
    </>
  );
}
