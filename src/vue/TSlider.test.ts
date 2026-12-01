import { expect, spyOn, test } from 'bun:test';
import { renderToString } from '@vue/server-renderer';
import { Window } from 'happy-dom';
import { createSSRApp, h, nextTick, ref } from 'vue';
import { TSlider } from 'tokiwagi-ui/vue';

// VueのSSRから同じ入力を再利用し、v-model、標準イベント、フォームのリセットを確認する。
test('VueのTSliderは数値を通知しSSRとリセットで表示を揃える', async () => {
  const browser = new Window();
  const globals = new Map<string, PropertyDescriptor | undefined>();
  const warning = spyOn(console, 'warn').mockImplementation(() => {});
  const value = ref(120);
  const inputs: number[] = [];
  const page = { render: () => h('form', { onReset: () => { value.value = 120; } }, [
    h(TSlider, { label: '表示倍率', modelValue: value.value, unit: '%', name: 'zoom', max: 200, validationMax: 150,
      'onUpdate:modelValue': (number: number) => { value.value = number; },
      onInput: (event: Event) => inputs.push((event.target as HTMLInputElement).valueAsNumber) }),
    h(TSlider, { label: '音量', defaultValue: 40, name: 'volume' }),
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
    expect(host.querySelector('label')!.htmlFor).toBe(controlled!.id);
    expect(controlled!.getAttribute('aria-describedby')).toBe(`${controlled!.id}-upper`);
    expect(controlled!.value).toBe('120');
    app.mount(host);
    mounted = true;
    expect(host.querySelector('input')).toBe(controlled!);
    controlled!.value = '170';
    controlled!.dispatchEvent(new browser.Event('input', { bubbles: true }) as unknown as Event);
    await nextTick();
    expect(inputs).toEqual([170]);
    expect(value.value).toBe(170);
    expect(controlled!.getAttribute('aria-invalid')).toBe('true');
    expect(controlled!.getAttribute('aria-valuetext')).toBe('170パーセント');
    expect(host.querySelector('output')!.textContent).toBe('170%');

    const form = host.querySelector('form')!;
    uncontrolled!.value = '60';
    expect(new browser.FormData(form as unknown as InstanceType<typeof browser.HTMLFormElement>).get('volume')).toBe('60');
    form.reset();
    await nextTick();
    expect(uncontrolled!.value).toBe('40');
    expect(controlled!.value).toBe('120');
    expect(controlled!.hasAttribute('aria-invalid')).toBe(false);
    expect(host.querySelector('output')!.textContent).toBe('120%');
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
