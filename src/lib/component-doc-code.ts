import type { DocFramework } from './component-doc-examples';

export const docCodeTheme = 'github-light';
export const docCodeLanguages = { astro: 'astro', react: 'tsx', vue: 'vue' } as const satisfies Record<DocFramework, string>;
export const maxLiveCodeLength = 24000;

export class LiveCodeError extends Error {
  constructor(message: string, readonly offset: number) {
    super(message);
  }
}
