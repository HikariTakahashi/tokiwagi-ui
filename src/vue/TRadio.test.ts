import { expect, spyOn, test } from 'bun:test';
import { renderToString } from '@vue/server-renderer';
import { Window } from 'happy-dom';
import { createSSRApp, h, nextTick, ref } from 'vue';
import { TRadio, TRadioGroup } from 'tokiwagi-ui/vue';

const options = [{ value: 'sun', label: '日曜日' }, { value: 'mon', label: '月曜日' }, { value: 'sat', label: '土曜日', disabled: true }];

// 同じSSRノードで操作し、親が変更を取り込む場合と拒否する場合の両方を確認する。
test('VueのTRadioGroupはハイドレーション後にv-modelとネイティブの状態を揃える', async () => {
  const browser = new Window();
  const globals = new Map<string, PropertyDescriptor | undefined>();
  const warning = spyOn(console, 'warn').mockImplementation(() => {});
  const model = ref<string | null>('mon');
  const updates: string[] = [];
  let accept = true;
  const page = { render: () => h('form', { onReset: () => { model.value = 'mon'; } }, [
    h(TRadioGroup, { name: 'first', label: '開始曜日', options, modelValue: model.value, required: true,
      description: '週の先頭', error: '確認してください', 'aria-describedby': 'extra',
      'onUpdate:modelValue': (value: string) => { updates.push(value); if (accept) model.value = value; },
    }),
    h(TRadioGroup, { name: 'second', label: '終了曜日', options, defaultValue: 'sun' }),
    h('fieldset', [
      h('legend', '個別の設定'),
      h(TRadio, { name: 'individual', value: 'a', label: '候補A', defaultChecked: true }),
      h(TRadio, { name: 'individual', value: 'b', label: '候補B' }),
    ]),
  ]) };
  const app = createSSRApp(page);
  let mounted = false;
  try {
    for (const [key, value] of Object.entries({
      window: browser, document: browser.document, HTMLElement: browser.HTMLElement,
      Element: browser.Element, SVGElement: browser.SVGElement, Node: browser.Node,
    })) {
      globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
      Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    }
    const host = browser.document.createElement('div');
    browser.document.body.append(host);
    host.innerHTML = await renderToString(createSSRApp(page));
    const form = host.querySelector('form')!;
    const [sunday, monday, saturday, otherSunday, otherMonday] = host.querySelectorAll('input');
    const group = host.querySelector('fieldset')!;
    expect(sunday!.getAttribute('aria-describedby')).toBe(`${group.id}-error`);
    expect(group.getAttribute('aria-describedby')).toBe(`extra ${group.id}-description ${group.id}-error`);
    expect(monday!.checked).toBe(true);
    expect(otherSunday!.checked).toBe(true);
    expect(new Set([...host.querySelectorAll('[id]')].map(element => element.id)).size).toBe(host.querySelectorAll('[id]').length);

    app.mount(host as unknown as Element);
    mounted = true;
    expect(host.querySelector('input')).toBe(sunday!);
    saturday!.click();
    await nextTick();
    expect(updates).toEqual([]);
    accept = false;
    sunday!.click();
    await nextTick();
    expect(updates).toEqual(['sun']);
    expect(sunday!.checked).toBe(false);
    expect(monday!.checked).toBe(true);
    accept = true;
    sunday!.click();
    await nextTick();
    otherMonday!.click();
    await nextTick();
    expect(model.value).toBe('sun');
    expect(updates).toEqual(['sun', 'sun']);
    expect(Object.fromEntries(new browser.FormData(form))).toEqual({ first: 'sun', second: 'mon', individual: 'a' });
    form.reset();
    await nextTick();
    expect(Object.fromEntries(new browser.FormData(form))).toEqual({ first: 'mon', second: 'sun', individual: 'a' });
    expect(warning).not.toHaveBeenCalled();
  } finally {
    if (mounted) app.unmount();
    warning.mockRestore();
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    await browser.happyDOM.close();
  }
});
