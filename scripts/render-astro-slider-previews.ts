import { plugin } from 'bun';
import { transform } from '@astrojs/compiler-rs';
import { experimental_AstroContainer } from 'astro/container';

const output = Bun.argv[2];
if (!output) throw new Error('Astroスライダー見本の出力先を指定してください');
plugin({ name: 'astro-slider-preview-compiler', setup(build) {
  build.onLoad({ filter: /\.astro$/ }, async args => ({
    contents: transform(await Bun.file(args.path).text(), {
      filename: args.path, internalURL: 'astro/compiler-runtime', resolvePath: specifier => specifier,
    }).code,
    loader: 'js',
  }));
} });
const { TSlider } = await import('tokiwagi-ui/astro');
const container = await experimental_AstroContainer.create();
const html = await container.renderToString(TSlider, {
  props: { label: '表示倍率', id: 'tkw-slider-preview', min: 50, max: 200, value: 180,
    unit: '%', validationMin: 80, validationMax: 150 },
});
await Bun.write(output, JSON.stringify(html));
