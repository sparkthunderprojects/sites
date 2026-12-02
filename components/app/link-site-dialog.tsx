'use client';

import { useActionState } from 'react';
import { Link2 } from 'lucide-react';
import { linkExternalSite, type FormState } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function LinkSiteDialog() {
  const [state, action, pending] = useActionState<FormState, FormData>(linkExternalSite, {});
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2"><Link2 className="h-4 w-4" /> Link a site</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Link an existing site</DialogTitle>
          <DialogDescription>Add a site you already run elsewhere to this dashboard. It stays exactly as it is.</DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="link-name">Name</Label>
            <Input id="link-name" name="name" required maxLength={60} placeholder="Moneybrink" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="link-url">Website address</Label>
            <Input id="link-url" name="url" required placeholder="https://example.com" />
          </div>
          {state.error ? <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.error}</p> : null}
          <Button type="submit" className="h-11 w-full" disabled={pending}>{pending ? 'Linking…' : 'Link site'}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
