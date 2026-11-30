import { plugin } from 'bun';
import { transform } from '@astrojs/compiler-rs';
import { experimental_AstroContainer } from 'astro/container';
import { radioExampleOptions, type RadioPreviews } from '../src/stories/radio-preview';

const output = Bun.argv[2];
if (!output) throw new Error('Astroラジオボタン見本の出力先を指定してください');
plugin({ name: 'astro-radio-preview-compiler', setup(build) {
  build.onLoad({ filter: /\.astro$/ }, async args => ({
    contents: transform(await Bun.file(args.path).text(), {
      filename: args.path, internalURL: 'astro/compiler-runtime', resolvePath: specifier => specifier,
    }).code,
    loader: 'js',
  }));
} });
const { TRadio, TRadioGroup } = await import('tokiwagi-ui/astro');
const container = await experimental_AstroContainer.create();
const description = '補足';
const error = 'エラー';
const name = 'tkw-radio-example';
const previews = {
  TRadio: await container.renderToString(TRadio, { props: { name, value: 'monday', label: '月曜日', description, error } }),
  TRadioGroup: await container.renderToString(TRadioGroup, {
    props: { name, label: '週の開始曜日', description, error, required: true, options: radioExampleOptions(false) },
  }),
} satisfies RadioPreviews;
await Bun.write(output, JSON.stringify(previews));
