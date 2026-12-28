export interface Theme {
  preset: string;
  primary: string; // buttons, links, accents
  accent: string; // highlights, gradients
  background: string;
  foreground: string;
  headingFont: FontKey;
  bodyFont: FontKey;
  radius: 'sharp' | 'soft' | 'round';
}

export type FontKey =
  | 'fraunces'
  | 'inter'
  | 'space-grotesk'
  | 'dm-serif'
  | 'playfair'
  | 'sora'
  | 'manrope'
  | 'lora'
  | 'dm-sans';

export const FONTS: Record<FontKey, { label: string; css: string; google: string }> = {
  fraunces: { label: 'Fraunces', css: "'Fraunces', Georgia, serif", google: 'Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700' },
  inter: { label: 'Inter', css: "'Inter', system-ui, sans-serif", google: 'Inter:wght@400;500;600;700' },
  'space-grotesk': { label: 'Space Grotesk', css: "'Space Grotesk', system-ui, sans-serif", google: 'Space+Grotesk:wght@400;500;700' },
  'dm-serif': { label: 'DM Serif Display', css: "'DM Serif Display', Georgia, serif", google: 'DM+Serif+Display' },
  playfair: { label: 'Playfair Display', css: "'Playfair Display', Georgia, serif", google: 'Playfair+Display:wght@400;600;700' },
  sora: { label: 'Sora', css: "'Sora', system-ui, sans-serif", google: 'Sora:wght@400;600;700' },
  manrope: { label: 'Manrope', css: "'Manrope', system-ui, sans-serif", google: 'Manrope:wght@400;500;700' },
  lora: { label: 'Lora', css: "'Lora', Georgia, serif", google: 'Lora:wght@400;500;600' },
  'dm-sans': { label: 'DM Sans', css: "'DM Sans', system-ui, sans-serif", google: 'DM+Sans:wght@400;500;700' },
};

export const RADIUS: Record<Theme['radius'], string> = {
  sharp: '2px',
  soft: '10px',
  round: '999px',
};

export const THEME_PRESETS: Theme[] = [
  { preset: 'ink-spark', primary: '#16130f', accent: '#f5a524', background: '#fbf8f3', foreground: '#16130f', headingFont: 'fraunces', bodyFont: 'inter', radius: 'soft' },
  { preset: 'linen', primary: '#b4472b', accent: '#e8b99a', background: '#f6efe6', foreground: '#2b1d16', headingFont: 'dm-serif', bodyFont: 'dm-sans', radius: 'sharp' },
  { preset: 'forest', primary: '#1f5d46', accent: '#c7e36f', background: '#f4f7f1', foreground: '#12261d', headingFont: 'playfair', bodyFont: 'manrope', radius: 'soft' },
  { preset: 'midnight', primary: '#8b7bff', accent: '#3ee0c5', background: '#0e0f1a', foreground: '#eeeef8', headingFont: 'space-grotesk', bodyFont: 'inter', radius: 'round' },
  { preset: 'coral-pop', primary: '#ff5a4f', accent: '#ffd23f', background: '#fffaf5', foreground: '#1d1a2f', headingFont: 'sora', bodyFont: 'manrope', radius: 'round' },
  { preset: 'ocean', primary: '#0b5fa5', accent: '#7fd6e8', background: '#f3f8fb', foreground: '#0d2233', headingFont: 'lora', bodyFont: 'inter', radius: 'soft' },
  { preset: 'villain', primary: '#e11d2e', accent: '#c9ced6', background: '#08080a', foreground: '#f2f3f5', headingFont: 'sora', bodyFont: 'inter', radius: 'sharp' },
  { preset: 'slayerverse', primary: '#d51b23', accent: '#c9ced6', background: '#0c0f15', foreground: '#f2f3f5', headingFont: 'playfair', bodyFont: 'inter', radius: 'sharp' },
  { preset: 'grace', primary: '#e0087f', accent: '#ffffff', background: '#050505', foreground: '#f5f2f4', headingFont: 'space-grotesk', bodyFont: 'inter', radius: 'sharp' },
  { preset: 'relic', primary: '#c8963e', accent: '#8fae58', background: '#080c09', foreground: '#efe6d2', headingFont: 'playfair', bodyFont: 'inter', radius: 'sharp' },
  { preset: 'editorial', primary: '#231e1b', accent: '#a65973', background: '#fbf9f6', foreground: '#231e1b', headingFont: 'playfair', bodyFont: 'inter', radius: 'sharp' },
];

export const PRESET_LABELS: Record<string, string> = {
  'ink-spark': 'Ink & Spark',
  linen: 'Linen',
  forest: 'Forest',
  midnight: 'Midnight',
  'coral-pop': 'Coral Pop',
  ocean: 'Ocean',
  editorial: 'Editorial',
  villain: 'Villain',
  grace: 'Grace',
  slayerverse: 'Slayerverse',
  relic: 'Relic',
};

export function themeStyle(t: Theme): Record<string, string> {
  return {
    '--s-primary': t.primary,
    '--s-accent': t.accent,
    '--s-bg': t.background,
    '--s-fg': t.foreground,
    '--s-radius': RADIUS[t.radius] ?? RADIUS.soft,
    '--s-heading': (FONTS[t.headingFont] ?? FONTS.fraunces).css,
    '--s-body': (FONTS[t.bodyFont] ?? FONTS.inter).css,
  };
}

export function googleFontsHref(t: Theme): string {
  const keys = Array.from(new Set([t.headingFont, t.bodyFont])).filter((k) => FONTS[k]);
  const families = (t.preset === 'slayerverse'
    ? ['Cinzel:wght@700;900', 'Oswald:wght@500;600;700', 'Barlow:wght@400;500;600;700']
    : keys.map((k) => FONTS[k].google)
  ).map((f) => `family=${f}`).join('&');
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

/** Pick readable text colour (black/white) for a given background hex. */
export function readableOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#ffffff';
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? '#111111' : '#ffffff';
}
