import { expect, test } from 'bun:test';
import { plugin } from 'bun';
import { transform } from '@astrojs/compiler-rs';
import { experimental_AstroContainer } from 'astro/container';
import { Window } from 'happy-dom';

plugin({ name: 'astro-switch-test', setup(build) {
  build.onLoad({ filter: /\.astro$/ }, async args => ({
    contents: transform(await Bun.file(args.path).text(), {
      filename: args.path, internalURL: 'astro/compiler-runtime', resolvePath: specifier => specifier,
    }).code,
    loader: 'js',
  }));
} });
const { TSwitch } = await import('tokiwagi-ui/astro');
const container = await experimental_AstroContainer.create();

// 公開部品の出力をそのままフォームに置き、関連付けと送信・変更・リセットを確認する。
test('AstroのTSwitchはクライアントコードなしで変更とフォーム送信を扱う', async () => {
  const browser = new Window();
  try {
    const render = (name: string, checked?: boolean, disabled?: boolean) => container.renderToString(TSwitch, { props: {
      label: '<通知>', description: '新しい予定', error: '設定を確認してください',
      defaultChecked: true, checked, disabled, tone: 'teal', name, value: 'enabled',
      form: 'settings', class: 'custom', 'aria-describedby': 'external external',
    } });
    const { document } = browser;
    document.body.innerHTML = '<form id="settings"></form>' +
      await render('notifications') + await render('refresh', false) + await render('disabled', true, true);
    const [first, second, disabled] = document.querySelectorAll('input');
    const form = document.querySelector('form')!;
    const label = document.querySelector('label')!;
    expect(new Set([first!.id, second!.id, disabled!.id]).size).toBe(3);
    expect(label.htmlFor).toBe(first!.id);
    expect(label.textContent).toContain('<通知>');
    expect(first!.type).toBe('checkbox');
    expect(first!.getAttribute('role')).toBe('switch');
    expect(first!.hasAttribute('aria-checked')).toBe(false);
    expect(first!.getAttribute('aria-invalid')).toBe('true');
    expect(first!.getAttribute('aria-describedby')).toBe(`external ${first!.id}-description ${first!.id}-error`);
    expect(first!.classList.contains('custom')).toBe(true);
    expect(first!.nextElementSibling!.getAttribute('data-tone')).toBe('teal');
    expect(first!.defaultChecked).toBe(true);
    expect(second!.defaultChecked).toBe(false);
    expect([...new browser.FormData(form).entries()]).toEqual([['notifications', 'enabled']]);

    const changes: boolean[] = [];
    first!.addEventListener('change', () => changes.push(first!.checked));
    label.click();
    expect(first!.checked).toBe(false);
    disabled!.click();
    expect(disabled!.checked).toBe(true);
    expect(changes).toEqual([false]);
    expect([...new browser.FormData(form).entries()]).toEqual([]);
    form.reset();
    expect(first!.checked).toBe(true);
    expect(changes).toEqual([false]);
    expect(document.querySelector('script')).toBeNull();
  } finally {
    await browser.happyDOM.close();
  }
});
