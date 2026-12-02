'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FormState } from '@/app/actions';

export function AuthForm({
  action,
  mode,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  mode: 'login' | 'signup';
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const signup = mode === 'signup';
  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={signup ? 'new-password' : 'current-password'}
          required
          minLength={8}
          placeholder={signup ? 'At least 8 characters' : '••••••••'}
        />
      </div>
      {state.error ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending ? 'One moment…' : signup ? 'Create account' : 'Log in'}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {signup ? 'Already have an account? ' : 'New to Sparksite? '}
        <Link className="font-medium text-foreground underline underline-offset-4" href={signup ? '/login' : '/signup'}>
          {signup ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </form>
  );
}
