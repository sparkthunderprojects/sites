import type { Metadata } from 'next';
import { login } from '@/app/actions';
import { AuthForm } from '@/components/app/auth-form';

export const metadata: Metadata = { title: 'Log in' };

export default function LoginPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Welcome back</h1>
      <p className="mb-8 mt-3 text-muted-foreground">Log in to keep building.</p>
      <AuthForm action={login} mode="login" />
    </>
  );
}
