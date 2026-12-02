import Link from 'next/link';
import { ArrowRight, Check, LayoutTemplate, MailCheck, Palette, Rocket } from 'lucide-react';
import { Brand } from '@/components/app/brand';
import { TemplatePreview } from '@/components/app/template-preview';
import { Button } from '@/components/ui/button';
import { getUser } from '@/lib/auth';
import { TEMPLATES } from '@/lib/templates';

const FEATURES = [
  { icon: LayoutTemplate, title: 'Sections that snap together', text: 'Heroes, galleries, testimonials, FAQs and more. Add, reorder and edit with a live preview beside you.' },
  { icon: Palette, title: 'Themes with taste', text: 'Six considered palettes and font pairings, or tune the colours and corners yourself.' },
  { icon: MailCheck, title: 'A contact form that works', text: 'Messages from your visitors land in your inbox inside Sparksite. Nothing to wire up.' },
  { icon: Rocket, title: 'Live in one click', text: 'Publish to your own address instantly, and keep editing a private draft until you are ready.' },
];

export default async function HomePage() {
  const user = await getUser();
  const showcase = TEMPLATES.filter((t) => t.id !== 'blank');
  return (
    <div className="overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Brand />
          <nav className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#templates" className="hover:text-foreground">Templates</a>
            <a href="#how" className="hover:text-foreground">How it works</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Button asChild><Link href="/dashboard">Open dashboard</Link></Button>
            ) : (
              <>
                <Button asChild variant="ghost" className="hidden sm:inline-flex"><Link href="/login">Log in</Link></Button>
                <Button asChild><Link href="/signup">Get started</Link></Button>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative">
        <div className="grain absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="absolute -top-24 left-1/2 -z-10 h-[520px] w-[720px] -translate-x-1/2 rounded-full bg-accent/30 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-20 lg:grid-cols-[1.05fr_1fr] lg:pt-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Websites. No shop attached.
            </span>
            <h1 className="mt-6 text-5xl font-semibold leading-[1.02] sm:text-6xl lg:text-7xl">
              The easy way to build a <em className="font-semibold not-italic text-[#6d5efc]">beautiful</em> website.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Sparksite is for portfolios, studios, local businesses and launch pages. Choose a template, change the words,
              and publish. No cart, no checkout, no clutter.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-12 px-7 text-base">
                <Link href={user ? '/dashboard' : '/signup'}>Build your site <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-7 text-base">
                <a href="#templates">See templates</a>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {['Free to start', 'No code', 'Your own address'].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 text-foreground" />{t}</li>
              ))}
            </ul>
          </div>

          <div className="relative min-w-0">
            <div className="absolute -inset-4 -z-10 rotate-2 rounded-[2rem] bg-[#6d5efc]/15" />
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_40px_80px_-30px_rgba(30,20,0,0.35)]">
              <div className="flex items-center gap-1.5 border-b border-border bg-secondary/60 px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                <span className="ml-3 truncate rounded-md bg-background px-3 py-1 text-xs text-muted-foreground">yourname.sparksite.app</span>
              </div>
              <TemplatePreview id="studio" name="Northlight" height={430} />
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-border bg-card/60 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-2xl text-4xl font-semibold sm:text-5xl">Everything a website needs. Nothing it does not.</h2>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl border border-border bg-background p-7">
                <div className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="text-xl font-semibold">{f.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="templates" className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-xl text-4xl font-semibold sm:text-5xl">Start from something lovely.</h2>
          <p className="mt-4 max-w-xl text-muted-foreground">Every template is fully editable: words, colours, fonts and sections.</p>
          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {showcase.map((t) => (
              <div key={t.id} className="group min-w-0">
                <div className="overflow-hidden rounded-2xl border border-border bg-card transition-transform duration-300 group-hover:-translate-y-1.5">
                  <TemplatePreview id={t.id} name={t.name === 'Launch page' ? 'Plume' : t.name === 'Creative studio' ? 'Northlight' : 'Hartley & Sons'} height={340} />
                </div>
                <h3 className="mt-5 text-xl font-semibold">{t.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t.blurb}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="border-t border-border bg-primary py-24 text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-xl text-4xl font-semibold sm:text-5xl">Three steps. Maybe ten minutes.</h2>
          <ol className="mt-14 grid gap-10 md:grid-cols-3">
            {[
              ['Pick a template', 'Choose the closest starting point. You can change everything later.'],
              ['Make it yours', 'Edit the words, swap the sections, tune the theme and watch it update live.'],
              ['Publish', 'One click puts it online at your own address. Keep editing; publish again when ready.'],
            ].map(([t, d], i) => (
              <li key={t}>
                <span className="font-display text-6xl text-accent">{i + 1}</span>
                <h3 className="mt-4 text-2xl font-semibold">{t}</h3>
                <p className="mt-3 text-primary-foreground/70">{d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-16">
            <Button asChild size="lg" variant="secondary" className="h-12 px-7 text-base">
              <Link href={user ? '/dashboard' : '/signup'}>Start for free <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="py-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-sm text-muted-foreground">
          <Brand />
          <span>© {new Date().getFullYear()} Sparksite</span>
        </div>
      </footer>
    </div>
  );
}
