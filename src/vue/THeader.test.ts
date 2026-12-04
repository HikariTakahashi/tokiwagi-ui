import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { THeader, THeaderSection, THeaderButton, THeaderLink, TIcon, THeaderButtonGroup, headerTones, type HeaderSectionPosition } from 'tokiwagi-ui/vue';

let window: Window;
const globals = new Map<string, PropertyDescriptor | undefined>();

// SSRのbase順でhydrateし、段が変わっても操作中の同じDOMと子の状態を保つ。
test('Vueヘッダーは幅に応じて段を移し、入力値と状態を保持する', async () => {
  const Editor = defineComponent({
    setup() {
      const count = ref(0);
      return () => [h('input', { value: '予定' }), h(THeaderButton, { onClick: () => count.value++ }, () => String(count.value))];
    },
  });
  const page = { render: () => h(THeader, { rowLabels: { 3: 'カレンダーの操作' } }, () => [
    h(THeaderSection, { position: 'right', row: { base: 3, sm: 2, lg: 1 }, id: 'editor' }, () => h(Editor)),
    h(THeaderSection, { position: 'right', id: 'settings' }, () => '設定'),
    h(THeaderSection, { position: 'left', id: 'brand' }, () => 'ブランド'),
    h(THeaderSection, { position: 'center', row: 3, id: 'calendar' }, () => '予定'),
  ]) };
  const width = window.innerWidth;
  window.happyDOM.setViewport({ width: 390 });
  const host = document.createElement('div');
  host.innerHTML = await renderToString(createSSRApp(page));
  document.body.append(host);
  expect([...host.querySelectorAll('.tkw-header-section')].map(section => section.id)).toEqual(['brand', 'settings', 'calendar', 'editor']);
  expect(host.querySelectorAll('.tkw-header__row-break')).toHaveLength(1);
  const input = host.querySelector('input')!;
  const button = host.querySelector('button')!;
  const app = createSSRApp(page);
  try {
    app.mount(host);
    const shadow = host.querySelector('.tkw-header__sections')!.shadowRoot!;
    const placement = (row: number) => [...shadow.querySelectorAll(`[data-tkw-header-row="${row}"] slot`)]
      .map(slot => (slot as HTMLSlotElement).assignedElements()[0]?.firstElementChild?.id);
    expect([...shadow.querySelectorAll('[role="region"][tabindex="0"]')].map(region => region.getAttribute('aria-label')))
      .toEqual(['ヘッダー操作', 'カレンダーの操作']);
    expect(placement(3)).toEqual(['calendar', 'editor']);
    button.click();
    await nextTick();
    input.value = '入力中';
    input.focus();
    for (const [width, row] of [[640, 2], [1024, 1], [390, 3]] as const) {
      window.happyDOM.setViewport({ width });
      await nextTick();
      expect(placement(row)).toContain('editor');
      if (row === 1) expect(placement(1)).toEqual(['brand', 'editor', 'settings']);
      expect(host.querySelector('input')).toBe(input);
      expect(host.querySelector('button')).toBe(button);
      expect(input.value).toBe('入力中');
      expect(document.activeElement).toBe(input);
      expect(button.textContent).toBe('1');
    }
  } finally {
    app.unmount();
    window.happyDOM.setViewport({ width });
    host.remove();
  }
});

// activeのSSRとhydrate後の切替でも同じDOMを保ち、選択や現在地のARIAは独立したままにする。
test('Vueヘッダーのactiveはボタンとリンクの選択状態から独立して更新できる', async () => {
  const active = ref<boolean | undefined>(undefined);
  const page = { render: () => h('div', [
    h(THeaderButton, { active: active.value }, () => '操作'),
    h(THeaderLink, { href: '#settings', active: active.value }, () => '設定'),
    h(THeaderButton, { active: active.value, selected: true }, () => '選択中'),
    h(THeaderLink, { href: '#calendar', active: active.value, 'aria-current': 'page' }, () => '現在地'),
  ]) };
  const host = document.createElement('div'); host.innerHTML = await renderToString(createSSRApp(page)); document.body.append(host);
  const nodes = [...host.firstElementChild!.children];
  const warnings = spyOn(console, 'warn').mockImplementation(() => {});
  const errors = spyOn(console, 'error').mockImplementation(() => {});
  const app = createSSRApp(page);
  try {
    app.mount(host);
    for (const value of [true, false, undefined]) {
      active.value = value; await nextTick();
      expect([...host.firstElementChild!.children]).toEqual(nodes);
      for (const node of nodes) {
        expect(node.hasAttribute('data-active')).toBe(value === true);
        expect(node.hasAttribute('active')).toBe(false);
      }
      expect(nodes[0]!.hasAttribute('aria-pressed')).toBe(false);
      expect(nodes[1]!.hasAttribute('aria-current')).toBe(false);
      expect(nodes[2]!.getAttribute('aria-pressed')).toBe('true');
      expect(nodes[3]!.getAttribute('aria-current')).toBe('page');
      expect(nodes[2]!.hasAttribute('data-selected')).toBe(true);
      expect(nodes[3]!.hasAttribute('data-selected')).toBe(true);
      (nodes[0] as HTMLButtonElement).click(); await nextTick();
      expect(nodes[0]!.hasAttribute('data-active')).toBe(value === true);
    }
    expect(warnings).not.toHaveBeenCalled(); expect(errors).not.toHaveBeenCalled();
  } finally { app.unmount(); warnings.mockRestore(); errors.mockRestore(); host.remove(); }
});

// 公開リンクをSSRし、全tone・現在地とリンク属性、既定slot、混在グループを検証する。
test('Vueヘッダーリンクはリンク属性と現在地を保持する', async () => {
  for (const tone of headerTones) for (const current of [undefined, false, 'false', true, 'page', 'location'] as const) {
    const host = document.createElement('div');
    host.innerHTML = await renderToString(createSSRApp({ render: () => h(THeaderButtonGroup, { 'aria-label': '操作と移動' }, () => [
      h(THeaderButton, {}, () => '操作'),
      h(THeaderLink, { href: '/settings?q=予定#top', tone, 'aria-current': current, target: '_blank', rel: 'external opener',
        iconOnly: true, 'aria-label': '設定', class: 'custom', id: 'settings', 'data-action': 'settings', title: '設定へ' }, () => h(TIcon, { name: 'setting' })),
    ]) }));
    const link = host.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/settings?q=予定#top');
    expect(link.getAttribute('rel')).toBe('external noopener');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('aria-current')).toBe(current === undefined ? null : String(current));
    expect(link.hasAttribute('data-selected')).toBe(current === true || current === 'page' || current === 'location');
    expect(link.getAttribute('data-tone')).toBe(tone);
    expect(link.getAttribute('aria-label')).toBe('設定');
    expect(link.classList.contains('custom')).toBe(true);
    expect(link.getAttribute('title')).toBe('設定へ');
    expect(link.getAttribute('data-action')).toBe('settings');
    expect(link.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(link.hasAttribute('aria-pressed')).toBe(false);
    expect([...host.querySelector('[role="group"]')!.children].map(node => node.tagName)).toEqual(['BUTTON', 'A']);
  }
  const warnings = spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const error = await renderToString(createSSRApp({ render: () => h(THeaderLink, { href: ' ' }) })).catch((error: Error) => error.message);
    expect(error).toContain('href');
  } finally { warnings.mockRestore(); }
});

// SSRのaをhydrateし、外部からの属性更新で同じDOMとリンクのイベント対象を維持する。
test('Vueヘッダーリンクはhydrate後もネイティブイベントと属性更新に対応する', async () => {
  const href = ref('/settings'); const current = ref(false); const target = ref('_blank');
  const clicked: EventTarget[] = [];
  const page = { render: () => h(THeaderLink, { href: href.value, 'aria-current': current.value ? 'page' : false,
    target: target.value, rel: 'opener external', onClick: (event: MouseEvent) => { event.preventDefault(); clicked.push(event.currentTarget!); },
  }, () => '設定') };
  const host = document.createElement('div'); host.innerHTML = await renderToString(createSSRApp(page)); document.body.append(host);
  const link = host.querySelector('a')!;
  const warnings = spyOn(console, 'warn').mockImplementation(() => {});
  const errors = spyOn(console, 'error').mockImplementation(() => {});
  const app = createSSRApp(page);
  try {
    app.mount(host); link.click(); expect(clicked).toEqual([link]);
    expect(link.hasAttribute('data-selected')).toBe(false);
    href.value = '#next'; current.value = true; target.value = '_self'; await nextTick();
    expect(host.querySelector('a')).toBe(link);
    expect(link.getAttribute('href')).toBe('#next');
    expect(link.getAttribute('rel')).toBe('opener external');
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(link.hasAttribute('data-selected')).toBe(true);
    current.value = false; target.value = '_blank'; await nextTick();
    expect(link.hasAttribute('data-selected')).toBe(false);
    expect(link.getAttribute('rel')).toBe('external noopener');
    expect(warnings).not.toHaveBeenCalled(); expect(errors).not.toHaveBeenCalled();
  } finally { app.unmount(); warnings.mockRestore(); errors.mockRestore(); host.remove(); }
});
beforeAll(() => {
  window = new Window();
  for (const [key, value] of Object.entries({ window, document: window.document, HTMLElement: window.HTMLElement,
    Element: window.Element, SVGElement: window.SVGElement, Node: window.Node })) {
    globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
});
afterAll(async () => {
  await window.happyDOM.close();
  for (const [key, descriptor] of globals) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor); else Reflect.deleteProperty(globalThis, key);
  }
});

// Vueのセクションと既定slot、ネイティブ属性、全toneを公開入口のSSRで確認する。
test('Vueヘッダーは3セクションと操作属性を保持する', async () => {
  const html = await renderToString(createSSRApp({ render: () => h(THeader, { id: 'header', class: ['custom'], scrollLabel: '操作' }, () => [
    h(THeaderSection, { position: 'left' }, () => h('a', { href: '/' }, 'ホーム')),
    h(THeaderSection, { position: 'center' }, () => h(THeaderButton, { iconOnly: true, 'aria-label': 'メニュー', 'aria-expanded': false, 'aria-controls': 'menu' }, () => '図柄')),
    h(THeaderSection, { position: 'right' }, () => h(THeaderButtonGroup, { 'aria-label': '表示形式' }, () => h(THeaderButton, { selected: true }, () => '月'))),
  ]) }));
  const host = document.createElement('div'); host.innerHTML = html;
  expect(host.querySelector('header')?.className).toBe('tkw-header custom');
  expect(host.querySelector('[data-position="left"] a')?.getAttribute('href')).toBe('/');
  expect(host.querySelector('[role="region"]')?.getAttribute('tabindex')).toBe('0');
  expect(host.querySelector('[role="region"]')?.getAttribute('aria-label')).toBe('操作');
  expect(host.querySelector('[data-position="center"] button')?.hasAttribute('aria-pressed')).toBe(false);
  expect(host.querySelector('[aria-controls="menu"]')?.getAttribute('aria-expanded')).toBe('false');
  expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('表示形式');
  for (const tone of headerTones) {
    const button = await renderToString(createSSRApp({ render: () => h(THeaderButton, { tone, selected: false }, () => '月') }));
    expect(button).toContain(`data-tone="${tone}"`); expect(button).toContain('aria-pressed="false"');
  }
});

// SSR出力をhydrateしてクリックを通知し、更新後も同じDOMを保ち無効時に操作を抑止する。
test('Vueヘッダーはhydrateと外部状態更新に対応し、無効ボタンから通知しない', async () => {
  let clicks = 0;
  const backgroundColor = ref<HeaderBackgroundColor>('--tkw-color-neutral-0');
  const selected = ref(false); const disabled = ref(false); const position = ref<HeaderSectionPosition>('center');
  const page = { render: () => h(THeader, { backgroundColor: backgroundColor.value }, { default: () => h(THeaderSection, { position: position.value }, () => h(THeaderButton, {
    selected: selected.value, disabled: disabled.value, onClick: () => { clicks++; },
  }, () => '月')) }) };
  const host = document.createElement('div'); host.innerHTML = await renderToString(createSSRApp(page)); document.body.append(host);
  const button = host.querySelector('button')!;
  const warnings = spyOn(console, 'warn').mockImplementation(() => {});
  const errors = spyOn(console, 'error').mockImplementation(() => {});
  const app = createSSRApp(page);
  try {
    app.mount(host); button.click();
    expect(clicks).toBe(1); expect(button.getAttribute('aria-pressed')).toBe('false');
    const section = host.querySelector('.tkw-header-section');
    selected.value = true; position.value = 'right'; await nextTick();
    expect(host.querySelector('.tkw-header-section')).toBe(section);
    expect(section?.getAttribute('data-position')).toBe('right');
    expect(host.querySelector('button')).toBe(button); expect(button.getAttribute('aria-pressed')).toBe('true');
    disabled.value = true; backgroundColor.value = '--tkw-color-secondary-navy'; await nextTick(); button.click();
    expect(host.querySelector('header')?.getAttribute('data-background')).toBe('--tkw-color-secondary-navy');
    expect(button.disabled).toBe(true); expect(clicks).toBe(1);
    expect(warnings).not.toHaveBeenCalled(); expect(errors).not.toHaveBeenCalled();
  } finally { app.unmount(); warnings.mockRestore(); errors.mockRestore(); host.remove(); }
});

// 子セクションだけを残し、全配置・属性・操作通知をSSRで確認する。不正な配置は描画を拒否する。
test('VueのTHeaderSectionは全配置・領域の省略に対応し、不正なpositionを拒否する', async () => {
  const positions = ['left', 'center', 'right'] as const;
  for (let mask = 0; mask < 8; mask++) {
    const selected = positions.filter((_, i) => mask & (1 << i));
    const html = await renderToString(createSSRApp({ render: () => h(THeader, {}, () => selected.map(position =>
      h(THeaderSection, { position, id: position, class: 'custom', 'data-region': position }, () => position))) }));
    const host = document.createElement('div'); host.innerHTML = html;
    expect([...host.querySelectorAll('.tkw-header-section')].map(el => el.getAttribute('data-position'))).toEqual(selected);
    expect(host.querySelector('.tkw-header__content')?.children.length).toBe(selected.length);
    expect([...host.querySelectorAll('.tkw-header-section')].every(el => el.classList.contains('custom') && el.id === el.getAttribute('data-region'))).toBe(true);
  }
  const warnings = spyOn(console, 'warn').mockImplementation(() => {});
  try {
    for (const position of [undefined, null, '', 'start', 'unknown', 1]) {
      const error = await renderToString(createSSRApp({ render: () => h(THeaderSection, { position: position as HeaderSectionPosition }) })).catch((error: Error) => error.message);
      expect(error).toContain('left/center/right');
    }
  } finally { warnings.mockRestore(); }
});

import { headerBackgroundColors, type HeaderBackgroundColor } from 'tokiwagi-ui/vue';
// 全背景色のSSR出力で、設定と利用側styleを保持し、独自propsをHTMLへ漏らさない。
test('vueヘッダーは全93色とネイティブstyleに対応する', async () => {
  const local = new Window();
  try {
    for (const backgroundColor of [undefined, ...headerBackgroundColors]) {
      const html = await renderToString(createSSRApp({ render: () => h(THeader, { backgroundColor, style: [{ marginTop: '2px' }] }) }));
      local.document.body.innerHTML = html;
      const header = local.document.querySelector('header')!;
      expect(header.getAttribute('data-background')).toBe(backgroundColor ?? '--tkw-color-neutral-0');
      expect(header.style.getPropertyValue('--tkw-header-background')).toBe(`var(${backgroundColor ?? '--tkw-color-neutral-0'})`);
      expect(header.style.marginTop).toBe('2px');
      expect(header.hasAttribute('backgroundcolor')).toBe(false);
    }
  } finally { await local.happyDOM.close(); }
  const warnings = spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const error = await renderToString(createSSRApp({ render: () => h(THeader, { backgroundColor: 'red' as HeaderBackgroundColor }) })).catch((error: Error) => error.message);
    expect(error).toContain('93カラートークン');
  } finally { warnings.mockRestore(); }
});
