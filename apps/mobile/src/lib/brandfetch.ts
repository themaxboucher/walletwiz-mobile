/**
 * Logos and brand search from Brandfetch. Both are free and need only a client ID, which is
 * public. Their terms: show logos straight from their address, don't keep search results,
 * and save nothing but the domain of the brand you picked.
 */
const CLIENT_ID = process.env.EXPO_PUBLIC_BRANDFETCH_CLIENT_ID;

/** Without a client ID there are no logos, and merchants are typed by hand. */
export const canSearchBrands = !!CLIENT_ID;

/** Always the same size, so the phone downloads each logo only once. */
export function logoUrl(domain: string) {
  return CLIENT_ID
    ? `https://cdn.brandfetch.io/domain/${encodeURIComponent(domain)}/w/128/h/128/fallback/404/icon?c=${CLIENT_ID}`
    : null;
}

export interface Brand {
  name: string;
  domain: string;
}

/** Up to five brands by name or website, best match first. */
export async function searchBrands(search: string, signal: AbortSignal): Promise<Brand[]> {
  const response = await fetch(
    `https://api.brandfetch.io/v2/search/${encodeURIComponent(search)}?c=${CLIENT_ID}`,
    { signal },
  );
  if (!response.ok) {
    throw new Error(`Brandfetch answered ${response.status}`);
  }
  const found: { name: string | null; domain: string }[] = await response.json();
  return found.map(({ name, domain }) => ({ name: (name?.trim() || domain).slice(0, 60), domain }));
}
