/**
 * A glass pop-up's pages have addresses of their own (#heating's Schedule page: #schedule). A dock's
 * button for the pop-up stays lit on any of them: each pop-up says here which hashes are its pages'.
 */
const owners = new Map<string, string>();

/** The pop-up `own` (its #hash) has these pages' hashes (the ones it had before are forgotten). */
export function setPageHashes(own: string, hashes: (string | undefined)[]) {
  for (const [h, o] of owners) if (o === own) owners.delete(h);
  for (const h of hashes) if (h && h !== own) owners.set(h, own);
}

/** The pop-up's own hash a page's hash belongs to (the hash itself when it is no page's). */
export const popupOfHash = (hash: string): string => owners.get(decodeURIComponent(hash)) ?? hash;
