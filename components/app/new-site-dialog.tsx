'use client';

import { useActionState, useState } from 'react';
import { Plus } from 'lucide-react';
import { createSite, type FormState } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TEMPLATES } from '@/lib/templates';
import { cn } from '@/lib/utils';

export function NewSiteDialog({ children }: { children?: React.ReactNode }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createSite, {});
  const [template, setTemplate] = useState('launch');
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children ?? (
          <Button className="gap-2">
            <Plus className="h-4 w-4" /> New site
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Create a site</DialogTitle>
          <DialogDescription>Pick a starting point. You can change everything afterwards.</DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="site-name">Site name</Label>
            <Input id="site-name" name="name" required maxLength={60} placeholder="Northlight Studio" autoFocus />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium leading-none">Template</legend>
            <div className="grid gap-2 pt-1 sm:grid-cols-2">
              {TEMPLATES.map((t) => (
                <label
                  key={t.id}
                  className={cn(
                    'cursor-pointer rounded-lg border p-3.5 text-left transition-colors',
                    template === t.id ? 'border-foreground bg-secondary' : 'border-border hover:border-foreground/40',
                  )}
                >
                  <input
                    type="radio"
                    name="template"
                    value={t.id}
                    className="sr-only"
                    checked={template === t.id}
                    onChange={() => setTemplate(t.id)}
                  />
                  <span className="block text-sm font-semibold">{t.name}</span>
                  <span className="mt-1 block text-xs leading-snug text-muted-foreground">{t.blurb}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {state.error ? (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{state.error}</p>
          ) : null}
          <Button type="submit" className="h-11 w-full" disabled={pending}>
            {pending ? 'Creating…' : 'Create site'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
