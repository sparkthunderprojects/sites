'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FormState } from '@/app/actions';

type Action = (s: FormState, f: FormData) => Promise<FormState>;
type Mode = 'login' | 'signup' | 'forgot' | 'reset';

const COPY: Record<Mode, { button: string; busy: string }> = {
  login: { button: 'Log in', busy: 'One moment…' },
  signup: { button: 'Create account', busy: 'One moment…' },
  forgot: { button: 'Send reset link', busy: 'Sending…' },
  reset: { button: 'Set new password', busy: 'Saving…' },
};

export function AuthForm({ action, mode, initialError, next }: { action: Action; mode: Mode; initialError?: string; next?: string }) {
  const [state, formAction, pending] = useActionState(action, { error: initialError });
  const needsEmail = mode !== 'reset';
  const needsPassword = mode !== 'forgot';
  return (
    <form action={formAction} className="space-y-5">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {needsEmail ? (
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
        </div>
      ) : null}
      {needsPassword ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">{mode === 'reset' ? 'New password' : 'Password'}</Label>
            {mode === 'login' ? (
              <Link href="/forgot-password" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground">Forgot password?</Link>
            ) : null}
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={mode === 'login' ? undefined : 8}
            placeholder={mode === 'login' ? '••••••••' : 'At least 8 characters'}
          />
        </div>
      ) : null}
      {state.error ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.error}</p>
      ) : null}
      {state.notice ? (
        <p role="status" className="rounded-md bg-accent/25 px-3 py-2 text-sm">{state.notice}</p>
      ) : null}
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? COPY[mode].busy : COPY[mode].button}
      </Button>
      {mode === 'login' || mode === 'signup' ? (
        <p className="text-center text-sm text-muted-foreground">
          {mode === 'signup' ? 'Already have an account? ' : 'New to Sparksite? '}
          <Link className="font-medium text-foreground underline underline-offset-4" href={mode === 'signup' ? '/login' : '/signup'}>
            {mode === 'signup' ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      ) : mode === 'forgot' ? (
        <p className="text-center text-sm text-muted-foreground">
          <Link className="font-medium text-foreground underline underline-offset-4" href="/login">Back to log in</Link>
        </p>
      ) : null}
    </form>
  );
}
