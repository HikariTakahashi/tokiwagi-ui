export const homeIconLimit = 12;

export function homeIconHref(name: string): string {
  return '/icons/?q=' + encodeURIComponent(name);
}
