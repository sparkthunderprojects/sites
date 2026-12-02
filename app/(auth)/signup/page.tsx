import type { Metadata } from 'next';
import { signup } from '@/app/actions';
import { AuthForm } from '@/components/app/auth-form';

export const metadata: Metadata = { title: 'Create your account', robots: { index: false } };

export default function SignupPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Start building</h1>
      <p className="mb-8 mt-3 text-muted-foreground">Free to start. Your first site takes a few minutes.</p>
      <AuthForm action={signup} mode="signup" />
    </>
  );
}
