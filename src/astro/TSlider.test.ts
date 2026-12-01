import { expect, test } from 'bun:test';
import { plugin } from 'bun';
import { transform } from '@astrojs/compiler-rs';
import { experimental_AstroContainer } from 'astro/container';
import { Window } from 'happy-dom';
import { connectSlider } from '../lib/slider-dom';

plugin({ name: 'astro-slider-test', setup(build) {
  build.onLoad({ filter: /\.astro$/ }, async args => ({
    contents: transform(await Bun.file(args.path).text(), {
      filename: args.path, internalURL: 'astro/compiler-runtime', resolvePath: specifier => specifier,
    }).code,
    loader: 'js',
  }));
} });
const { TSlider } = await import('tokiwagi-ui/astro');
const container = await experimental_AstroContainer.create();

// 公開部品のHTMLで初期値とIDを確認し、操作中の判定と外部フォームのリセットを確かめる。
test('AstroのTSliderは片側の境界と外部フォームを扱う', async () => {
  const browser = new Window();
  try {
    const render = (validationMin?: number, validationMax?: number) => container.renderToString(TSlider, { props: {
      label: '<表示倍率>', unit: '%', min: 50, max: 200, step: 10, defaultValue: 120,
      validationMin, validationMax, name: 'zoom', form: 'settings', disabled: validationMax !== undefined,
    } });
    const { document } = browser;
    document.body.innerHTML = '<form id="settings"></form>' + await render(80) + await render(undefined, 150);
    const [first, disabled] = document.querySelectorAll('input');
    const [output] = document.querySelectorAll('output');
    expect(first!.id).not.toBe(disabled!.id);
    expect(document.querySelector('label')!.textContent).toBe('<表示倍率>');
    expect(document.querySelector('label')!.htmlFor).toBe(first!.id);
    expect(first!.getAttribute('aria-describedby')).toBe(`${first!.id}-lower`);
    expect(disabled!.getAttribute('aria-describedby')).toBe(`${disabled!.id}-upper`);
    expect(document.querySelectorAll('[data-slider-marker]').length).toBe(2);
    const disconnect = connectSlider(first!.closest('tkw-slider')! as unknown as HTMLElement);
    try {
      first!.value = '70';
      first!.dispatchEvent(new browser.Event('input', { bubbles: true }));
      expect(output!.textContent).toBe('70%');
      expect(first!.getAttribute('aria-invalid')).toBe('true');
      expect(first!.getAttribute('aria-valuetext')).toBe('70パーセント');
      const form = document.querySelector('form')!;
      expect([...new browser.FormData(form).entries()]).toEqual([['zoom', '70']]);
      form.reset();
      await Promise.resolve();
      expect(output!.textContent).toBe('120%');
      expect(first!.hasAttribute('aria-invalid')).toBe(false);
    } finally {
      disconnect();
    }
  } finally {
    await browser.happyDOM.close();
  }
});
