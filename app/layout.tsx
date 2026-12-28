import './globals.css';
import './site.css';
import './slayerverse.css';
import type { Metadata } from 'next';
import { Fraunces, Inter } from 'next/font/google';

const display = Fraunces({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const ui = Inter({ subsets: ['latin'], variable: '--font-ui', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Sparksite — build your website, skip the shop', template: '%s · Sparksite' },
  description:
    'Sparksite is the simple way to build and publish a beautiful website: portfolios, businesses, launch pages and more. No shop, no clutter.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable}`}>
      <body>{children}</body>
    </html>
  );
}
