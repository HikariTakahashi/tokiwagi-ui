import { expect, spyOn, test } from 'bun:test';
import { renderToString } from '@vue/server-renderer';
import { Window } from 'happy-dom';
import { createSSRApp, h, nextTick, ref } from 'vue';
import { TSwitch } from 'tokiwagi-ui/vue';

// SSRで作った入力と関連付けを維持し、v-modelと標準changeに真偽値を伝えることを確認する。
test('VueのTSwitchはSSR後もv-modelとフォームの初期値を維持する', async () => {
  const browser = new Window();
  const globals = new Map<string, PropertyDescriptor | undefined>();
  const warning = spyOn(console, 'warn').mockImplementation(() => {});
  const model = ref(false);
  const changes: boolean[] = [];
  const page = { render: () => h('form', { onReset: () => { model.value = false; } }, [
    h(TSwitch, {
      label: '通知を受け取る', description: '新しい予定', error: '設定を確認してください',
      modelValue: model.value, 'aria-describedby': 'external',
      'onUpdate:modelValue': (checked: boolean) => { model.value = checked; },
      onChange: (event: Event) => changes.push((event.target as HTMLInputElement).checked),
    }),
    h(TSwitch, { label: '自動更新', name: 'refresh', defaultChecked: true }),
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
    const host = document.createElement('div');
    document.body.append(host);
    host.innerHTML = await renderToString(createSSRApp(page));
    const [controlled, uncontrolled] = host.querySelectorAll('input');
    expect(controlled!.id).not.toBe(uncontrolled!.id);
    expect(controlled!.getAttribute('role')).toBe('switch');
    expect(controlled!.hasAttribute('aria-checked')).toBe(false);
    expect(controlled!.getAttribute('aria-describedby')).toBe(`external ${controlled!.id}-description ${controlled!.id}-error`);
    expect(controlled!.getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector('label')!.htmlFor).toBe(controlled!.id);
    expect(uncontrolled!.defaultChecked).toBe(true);
    app.mount(host);
    mounted = true;

    expect(host.querySelector('input')).toBe(controlled!);
    controlled!.click();
    await nextTick();
    expect(changes).toEqual([true]);
    expect(model.value).toBe(true);
    expect(controlled!.checked).toBe(true);
    uncontrolled!.click();
    expect(uncontrolled!.checked).toBe(false);
    host.querySelector('form')!.reset();
    await nextTick();
    expect(model.value).toBe(false);
    expect(controlled!.checked).toBe(false);
    expect(uncontrolled!.checked).toBe(true);
    expect(changes).toEqual([true]);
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
