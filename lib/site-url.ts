/** Where a published site is reachable. With ROOT_DOMAIN set it's a subdomain, otherwise a path. */
export function siteUrl(subdomain: string, rootDomain?: string): string {
  return rootDomain ? `https://${subdomain}.${rootDomain}` : `/s/${subdomain}`;
}
