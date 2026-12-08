import { sitePath } from './site-links';

export const homeIconLimit = 12;

export function homeIconHref(name: string): string {
  return sitePath('/icons/?q=' + encodeURIComponent(name));
}
