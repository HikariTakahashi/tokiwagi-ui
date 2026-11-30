import { expect, spyOn, test } from 'bun:test';
import { Window } from 'happy-dom';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { TRadio, TRadioGroup } from 'tokiwagi-ui/react';
import { act } from './test-act';

const options = [
  { value: 'sun', label: '日曜日' },
  { value: 'mon', label: '月曜日', description: '利用可能' },
  { value: 'sat', label: '土曜日', disabled: true },
];

// SSRのノードとIDを再利用し、選択の独立性、通知、送信と両方式のリセットを確認する。
test('ReactのTRadioGroupはSSRからフォームの選択を維持する', async () => {
  const browser = new Window();
  const globals = new Map<string, PropertyDescriptor | undefined>();
  const errors = spyOn(console, 'error').mockImplementation(() => {});
  const recoveries: unknown[] = [];
  const changes: string[] = [];
  let root: ReturnType<typeof import('react-dom/client')['hydrateRoot']> | undefined;
  function Page() {
    const [value, setValue] = useState<string | null>(null);
    return <form id="editor" onReset={() => setValue(null)}>
      <TRadioGroup name="first" label="開始曜日" options={options} value={value} required form="editor"
        description="週の先頭の曜日" error="曜日を確認" className="custom"
        onValueChange={selected => { changes.push(selected); setValue(selected); }} />
      <TRadioGroup name="second" label="終了曜日" options={options} defaultValue="mon" />
      <fieldset><legend>単体の入力</legend>
        <TRadio name="third" value="a" label="候補A" id="custom-radio" className="custom" />
        <TRadio name="third" value="b" label="候補B" defaultChecked />
      </fieldset>
    </form>;
  }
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
    host.innerHTML = renderToString(<Page />, { identifierPrefix: 'radio' });
    const form = host.querySelector('form')!;
    const inputs = [...host.querySelectorAll('input')];
    const [sunday, monday, saturday, otherSunday, otherMonday] = inputs;
    expect(new Set(inputs.map(input => input.id)).size).toBe(inputs.length);
    expect(host.querySelector('label')!.htmlFor).toBe(sunday!.id);
    const group = host.querySelector('fieldset')!;
    expect(group.classList.contains('custom')).toBe(true);
    const errorId = `${group.id}-error`;
    expect(group.getAttribute('aria-describedby')).toBe(`${group.id}-description ${errorId}`);
    expect(monday!.getAttribute('aria-describedby')).toBe(`${errorId} ${monday!.id}-description`);
    expect(sunday!.required).toBe(true);
    expect(saturday!.disabled).toBe(true);
    expect(form.checkValidity()).toBe(false);
    expect(sunday!.form).toBe(form);
    expect(host.querySelector('input#custom-radio')!.classList.contains('custom')).toBe(true);

    await act(async () => {
      root = hydrateRoot(host as unknown as HTMLElement, <Page />, { identifierPrefix: 'radio', onRecoverableError: error => recoveries.push(error) });
    });
    expect(host.querySelector('input')).toBe(sunday!);
    await act(async () => saturday!.click());
    expect(changes).toEqual([]);
    await act(async () => monday!.click());
    expect(changes).toEqual(['mon']);
    expect(monday!.checked).toBe(true);
    expect(otherMonday!.checked).toBe(true);
    await act(async () => sunday!.click());
    expect(monday!.checked).toBe(false);
    expect(form.checkValidity()).toBe(true);
    expect(Object.fromEntries(new browser.FormData(form))).toEqual({ first: 'sun', second: 'mon', third: 'b' });
    await act(async () => otherSunday!.click());
    expect(otherSunday!.checked).toBe(true);
    await act(async () => form.reset());
    expect(sunday!.checked).toBe(false);
    expect(otherMonday!.checked).toBe(true);
    expect(Object.fromEntries(new browser.FormData(form))).toEqual({ second: 'mon', third: 'b' });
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
