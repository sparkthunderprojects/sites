/**
 * The universes listed in the Slayerverse header dropdown. A row with a url can be clicked;
 * one without is shown as coming soon. When a universe gets its own site, change its url here.
 */
export interface Subverse {
  name: string;
  logo?: string;
  url?: string;
  badge: string;
  here?: boolean;
}

export const SUBVERSES: Subverse[] = [
  { name: 'The Slayerverse', logo: '/slayerverse/logo.png', url: '/', badge: 'You are here', here: true },
  { name: 'The Assassinverse', url: 'https://knightverge.com/the-assassinverse', badge: 'On Knightverge' },
  { name: 'The Roninverse', badge: 'Coming soon' },
];
