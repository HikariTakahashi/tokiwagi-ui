import { expect, test } from 'bun:test';
import { plugin } from 'bun';
import { transform } from '@astrojs/compiler-rs';
import { experimental_AstroContainer } from 'astro/container';
import { Window } from 'happy-dom';

plugin({ name: 'astro-radio-test', setup(build) {
  build.onLoad({ filter: /\.astro$/ }, async args => ({
    contents: transform(await Bun.file(args.path).text(), {
      filename: args.path, internalURL: 'astro/compiler-runtime', resolvePath: specifier => specifier,
    }).code,
    loader: 'js',
  }));
} });
const { TRadio, TRadioGroup } = await import('tokiwagi-ui/astro');
const container = await experimental_AstroContainer.create();

const options = [
  { value: 'sun', label: '日曜日' },
  { value: 'mon', label: '月曜日', description: '候補の補足' },
  { value: 'sat', label: '土曜日', disabled: true },
];

// 公開入口の実出力をJSなしで操作し、外部フォームへの関連付け、初期値、独立性、通知と送信を確認する。
test('AstroのTRadioGroupは標準HTMLで送信・変更通知・リセットを扱う', async () => {
  const browser = new Window();
  try {
    const render = (name: string, defaultValue?: string) => container.renderToString(TRadioGroup, { props: {
      name, defaultValue, label: '<曜日>', description: '週の先頭', error: '曜日を確認',
      required: true, orientation: 'horizontal', form: 'editor', options, class: 'custom',
    } });
    const standalone = await container.renderToString(TRadio, { props: { name: 'individual', value: 'a', label: '候補A' } });
    const html = `<form id="editor"></form>${await render('first', 'mon')}${await render('second')}${standalone}`;
    expect(html).not.toContain('<script');
    const { document } = browser;
    document.body.innerHTML = html;
    const form = document.querySelector('form')!;
    const fieldsets = document.querySelectorAll('fieldset');
    const [sunday, monday, saturday, otherSunday] = document.querySelectorAll('input');
    expect(fieldsets[0]!.classList.contains('custom')).toBe(true);
    expect(fieldsets[0]!.dataset.orientation).toBe('horizontal');
    expect(document.querySelector('legend')!.textContent).toContain('<曜日>');
    expect(new Set([...document.querySelectorAll('[id]')].map(element => element.id)).size).toBe(document.querySelectorAll('[id]').length);
    expect(monday!.getAttribute('aria-describedby')).toBe(`${fieldsets[0]!.id}-error ${monday!.id}-description`);
    expect(sunday!.form).toBe(form);
    expect(monday!.checked).toBe(true);
    expect(saturday!.disabled).toBe(true);
    expect(form.checkValidity()).toBe(false);

    const changes: string[] = [];
    fieldsets[0]!.addEventListener('change', event => changes.push((event.target as unknown as HTMLInputElement).value));
    saturday!.click();
    expect(changes).toEqual([]);
    sunday!.click();
    otherSunday!.click();
    expect(changes).toEqual(['sun']);
    expect(monday!.checked).toBe(false);
    expect(form.checkValidity()).toBe(true);
    expect(Object.fromEntries(new browser.FormData(form))).toEqual({ first: 'sun', second: 'sun' });
    form.reset();
    expect(Object.fromEntries(new browser.FormData(form))).toEqual({ first: 'mon' });
  } finally {
    await browser.happyDOM.close();
  }
});
