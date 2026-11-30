import { expect, spyOn, test } from 'bun:test';
import { Window } from 'happy-dom';
import { renderToString } from 'react-dom/server';
import { TSwitch } from 'tokiwagi-ui/react';
import { act } from './test-act';

// SSRの入力をハイドレーションで再利用し、制御値の変更通知と非制御の初期値を確認する。
test('ReactのTSwitchはSSR後も状態・名前・フォームの初期値を維持する', async () => {
  const browser = new Window();
  const globals = new Map<string, PropertyDescriptor | undefined>();
  const errors = spyOn(console, 'error').mockImplementation(() => {});
  const recoveries: unknown[] = [];
  const changes: boolean[] = [];
  let root: ReturnType<typeof import('react-dom/client')['hydrateRoot']> | undefined;
  const page = (checked = false) => <form>
    <TSwitch label="通知を受け取る" description="新しい予定" error="設定を確認してください"
      aria-describedby="external" checked={checked} onChange={event => changes.push(event.currentTarget.checked)} />
    <TSwitch label="自動更新" name="refresh" value="enabled" defaultChecked />
    <TSwitch label="招待通知" name="invites" defaultChecked disabled />
  </form>;
  try {
    for (const [key, value] of Object.entries({
      window: browser, document: browser.document, navigator: browser.navigator,
      HTMLElement: browser.HTMLElement, Node: browser.Node, IS_REACT_ACT_ENVIRONMENT: true,
    })) {
      globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
      Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    }
    const { hydrateRoot } = await import('react-dom/client');
    const host = browser.document.createElement('div');
    browser.document.body.append(host);
    host.innerHTML = renderToString(page(), { identifierPrefix: 'settings' });
    const [controlled, uncontrolled, disabled] = host.querySelectorAll('input');
    const label = host.querySelector('label')!;
    expect(new Set([controlled!.id, uncontrolled!.id, disabled!.id]).size).toBe(3);
    expect(controlled!.type).toBe('checkbox');
    expect(controlled!.getAttribute('role')).toBe('switch');
    expect(controlled!.hasAttribute('aria-checked')).toBe(false);
    expect(label.htmlFor).toBe(controlled!.id);
    expect(controlled!.getAttribute('aria-describedby')).toBe(`external ${controlled!.id}-description ${controlled!.id}-error`);
    expect(controlled!.getAttribute('aria-invalid')).toBe('true');

    await act(async () => {
      root = hydrateRoot(host as unknown as HTMLElement, page(), { identifierPrefix: 'settings', onRecoverableError: error => recoveries.push(error) });
    });
    expect(host.querySelector('input')).toBe(controlled!);
    await act(async () => controlled!.click());
    expect(changes).toEqual([true]);
    expect(controlled!.checked).toBe(false);
    await act(async () => root!.render(page(true)));
    expect(controlled!.checked).toBe(true);
    expect(label.textContent).toBe('通知を受け取る');
    const form = host.querySelector('form')!;
    expect(new browser.FormData(form).get('refresh')).toBe('enabled');
    expect(new browser.FormData(form).has('invites')).toBe(false);
    uncontrolled!.click();
    expect(uncontrolled!.checked).toBe(false);
    form.reset();
    expect(uncontrolled!.checked).toBe(true);
    expect(recoveries).toEqual([]);
    expect(errors).not.toHaveBeenCalled();
  } finally {
    if (root) await act(async () => root!.unmount());
    errors.mockRestore();
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    await browser.happyDOM.close();
  }
});
