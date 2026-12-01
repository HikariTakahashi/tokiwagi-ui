import { expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { renderToString } from 'react-dom/server';
import { TSlider } from 'tokiwagi-ui/react';
import { act } from './test-act';

// SSR直後と操作後の表示を揃え、制御値の通知と非制御フォームのリセットを確認する。
test('ReactのTSliderはSSR後も値・読み上げ・フォームを同期する', async () => {
  const browser = new Window();
  const globals = new Map<string, PropertyDescriptor | undefined>();
  const recoveries: unknown[] = [];
  const changes: number[] = [];
  let root: ReturnType<typeof import('react-dom/client')['hydrateRoot']> | undefined;
  const page = (value: number) => <form>
    <TSlider label="表示倍率" value={value} unit="%" validationMin={80} max={200}
      onInput={event => changes.push(event.currentTarget.valueAsNumber)} />
    <TSlider label="音量" defaultValue={40} name="volume" description="補足" aria-describedby="external" />
    <TSlider aria-label="無効" defaultValue={30} name="disabled" disabled />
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
    host.innerHTML = renderToString(page(90), { identifierPrefix: 'settings' });
    const [controlled, uncontrolled, disabled] = host.querySelectorAll('input');
    const [readout, secondReadout] = host.querySelectorAll('output');
    expect(new Set([controlled!.id, uncontrolled!.id, disabled!.id]).size).toBe(3);
    expect(host.querySelector('label')!.htmlFor).toBe(controlled!.id);
    expect(controlled!.getAttribute('aria-describedby')).toBe(`${controlled!.id}-lower`);
    expect(uncontrolled!.getAttribute('aria-describedby')).toBe(`external ${uncontrolled!.id}-description`);
    await act(async () => {
      root = hydrateRoot(host as unknown as HTMLElement, page(90), {
        identifierPrefix: 'settings', onRecoverableError: error => recoveries.push(error),
      });
    });
    expect(host.querySelector('input')).toBe(controlled!);
    const setter = Object.getOwnPropertyDescriptor(browser.HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => {
      setter.call(controlled, '70');
      controlled!.dispatchEvent(new browser.Event('input', { bubbles: true }));
    });
    expect(changes).toEqual([70]);
    await act(async () => root!.render(page(70)));
    expect(readout!.textContent).toBe('70%');
    expect(controlled!.getAttribute('aria-invalid')).toBe('true');
    expect(controlled!.getAttribute('aria-valuetext')).toBe('70パーセント');

    const form = host.querySelector('form')!;
    uncontrolled!.value = '60';
    uncontrolled!.dispatchEvent(new browser.Event('input', { bubbles: true }));
    expect(secondReadout!.textContent).toBe('60');
    expect(new browser.FormData(form).get('volume')).toBe('60');
    expect(new browser.FormData(form).has('disabled')).toBe(false);
    form.reset();
    await Promise.resolve();
    expect(uncontrolled!.value).toBe('40');
    expect(secondReadout!.textContent).toBe('40');
    expect(controlled!.value).toBe('70');
    expect(recoveries).toEqual([]);
  } finally {
    if (root) await act(async () => root!.unmount());
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    await browser.happyDOM.close();
  }
});
