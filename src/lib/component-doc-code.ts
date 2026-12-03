import type { DocFramework } from './component-doc-examples';

export function docExampleStyleImports(tags: ReadonlySet<string>, css?: string): string[] {
  const styles = new Set<string>();
  if (css) styles.add(css);
  if (tags.has('TLogo') || tags.has('TBrand')) styles.add('tokens/neutrals');
  if (tags.has('TBrand')) styles.add('tokens/typography');
  return [...styles].map(style => 'tokiwagi-ui/' + style + '.css');
}

export const docCodeTheme = 'github-light';
export const docCodeLanguages = { astro: 'astro', react: 'tsx', vue: 'vue' } as const satisfies Record<DocFramework, string>;
export const maxLiveCodeLength = 24000;

export class LiveCodeError extends Error {
  constructor(message: string, readonly offset: number) {
    super(message);
  }
}
