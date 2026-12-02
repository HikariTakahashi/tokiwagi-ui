import type { DocFramework } from './component-doc-examples';

export const docCodeTheme = 'github-light';
export const docCodeLanguages = { astro: 'astro', react: 'tsx', vue: 'vue' } as const satisfies Record<DocFramework, string>;
