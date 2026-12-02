import type { Metadata } from 'next';
import { forgotPassword } from '@/app/actions';
import { AuthForm } from '@/components/app/auth-form';

export const metadata: Metadata = { title: 'Reset your password', robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">Reset password</h1>
      <p className="mb-8 mt-3 text-muted-foreground">We will email you a link to choose a new one.</p>
      <AuthForm action={forgotPassword} mode="forgot" />
    </>
  );
}
