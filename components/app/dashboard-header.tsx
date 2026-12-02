import { LogOut } from 'lucide-react';
import { logout } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Brand } from './brand';

export function DashboardHeader({ email }: { email: string }) {
  return (
    <header className="border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Brand href="/dashboard" />
        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-muted-foreground sm:inline">{email}</span>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="sm" className="gap-2">
              <LogOut className="h-4 w-4" /> Log out
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
