import { redirect } from 'next/navigation';
import { Brand } from '@/components/app/brand';
import { getUser } from '@/lib/auth';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getUser()) redirect('/dashboard');
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Brand />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</div>
      </div>
      <aside className="grain relative hidden overflow-hidden bg-primary text-primary-foreground lg:block">
        <div className="absolute -right-32 -top-32 h-[520px] w-[520px] rounded-full bg-accent/80 blur-3xl" />
        <div className="absolute -bottom-40 -left-24 h-[420px] w-[420px] rounded-full bg-[#6d5efc]/50 blur-3xl" />
        <div className="relative flex h-full flex-col justify-end p-14">
          <p className="max-w-md font-display text-4xl leading-tight">
            A website is a small, honest thing. It should be easy to make.
          </p>
          <p className="mt-6 text-sm text-primary-foreground/70">Pick a template, change the words, press publish.</p>
        </div>
      </aside>
    </main>
  );
}
