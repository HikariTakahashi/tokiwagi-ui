import type { StorybookConfig } from '@storybook/html-vite';
import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import remarkGfm from 'remark-gfm';
import { astroPreviewsPlugin } from './astro-previews.ts';
import { astroLogoPreviewsPlugin } from './astro-logo-previews.ts';
import { astroBrandPreviewsPlugin } from './astro-brand-previews.ts';
import { astroHeaderPreviewsPlugin } from './astro-header-previews.ts';
import { astroTextPreviewsPlugin } from './astro-text-previews.ts';
import { astroLinkButtonPreviewsPlugin } from './astro-link-button-previews.ts';
import { astroLinkPreviewsPlugin } from './astro-link-previews.ts';
import { astroButtonPreviewsPlugin } from './astro-button-previews.ts';
import { astroSidebarPreviewsPlugin } from './astro-sidebar-previews.ts';
import { astroCardPreviewsPlugin } from './astro-card-previews.ts';
import { astroRadioPreviewsPlugin } from './astro-radio-previews.ts';
import { astroSwitchPreviewsPlugin } from './astro-switch-previews.ts';
import { astroSliderPreviewsPlugin } from './astro-slider-previews.ts';
import { astroCheckboxPreviewsPlugin } from './astro-checkbox-previews.ts';
import { astroSelectPreviewsPlugin } from './astro-select-previews.ts';
import { iconSearchIndexPlugin } from './icon-search-index.ts';

const config: StorybookConfig = {
  framework: '@storybook/html-vite',
  // The manager runs outside the preview iframe; inject the same token source there.
  managerHead: head => `${head}<style>${readFileSync(new URL('../tokens/typography.css', import.meta.url), 'utf8')}</style>`,
  staticDirs: [{ from: '../icons', to: '/icon-assets' }],
  stories: ['../src/stories/**/*.mdx', '../src/icons/*.mdx', '../src/stories/**/*.stories.@(ts|tsx)'],
  addons: [{
    name: '@storybook/addon-docs',
    options: {
      mdxPluginOptions: {
        mdxCompileOptions: { remarkPlugins: [remarkGfm] },
      },
    },
  }, '@storybook/addon-vitest', '@storybook/addon-a11y', '@chromatic-com/storybook'],
  async viteFinal(config) {
    config.plugins = [...(config.plugins ?? []), tailwindcss(), iconSearchIndexPlugin(), astroPreviewsPlugin(), astroLogoPreviewsPlugin(), astroBrandPreviewsPlugin(), astroHeaderPreviewsPlugin(), astroTextPreviewsPlugin(), astroButtonPreviewsPlugin(), astroLinkPreviewsPlugin(), astroLinkButtonPreviewsPlugin(), astroSelectPreviewsPlugin(), astroCheckboxPreviewsPlugin(), astroSwitchPreviewsPlugin(), astroSliderPreviewsPlugin(), astroRadioPreviewsPlugin(), astroCardPreviewsPlugin(), astroSidebarPreviewsPlugin()];
    // HTML版StorybookでVueを直接マウントするため、Vueプラグインが設定する既定フラグを明示する。
    config.define = {
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
      ...config.define,
      'import.meta.env.PUBLIC_TOKIWAGI_SITE_URL': JSON.stringify(process.env.PUBLIC_TOKIWAGI_SITE_URL ?? ''),
    };
    return config;
  },
};

export default config;
