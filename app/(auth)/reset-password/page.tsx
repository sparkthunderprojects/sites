import type { Metadata } from 'next';
import { resetPassword } from '@/app/actions';
import { AuthForm } from '@/components/app/auth-form';

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-semibold">New password</h1>
      <p className="mb-8 mt-3 text-muted-foreground">Choose something you have not used elsewhere.</p>
      <AuthForm action={resetPassword} mode="reset" />
    </>
  );
}
