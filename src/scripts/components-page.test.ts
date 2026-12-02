import { expect, spyOn, test } from 'bun:test';
import { Window, type HTMLSelectElement } from 'happy-dom';
import { initializeComponentGallery } from './components-page';

// 分類内では全候補から上限まで表示し、分類を戻すと抽選済みの一覧と件数が復元される。
test('同じページ内で抽選結果を保持し、分類ごとの見本と件数を同期する', async () => {
  const window = new Window({ url: 'https://example.test/' });
  const { document } = window;
  const actions = ['buttons', 'links', 'selects', 'checkboxes', 'radios', 'switches', 'sliders'];
  document.body.innerHTML = `
    <div data-component-gallery data-component-limit="6">
      <p><strong data-component-total>9種類の見本を収録</strong> · <span data-component-count></span></p>
      <div data-component-filters hidden>
        <select data-component-filter>
          <option value="all">すべて</option>
          <option value="action">操作・入力</option>
          <option value="layout">レイアウト</option>
        </select>
      </div>
      ${actions.map(id => `<article id="${id}" data-component-category="action"></article>`).join('')}
      <article id="cards" data-component-category="layout" hidden></article>
      <article id="sidebars" data-component-category="layout" hidden>
        <a data-component-target="cards" href="/components/tcard/">カード</a>
      </article>
    </div>`;

  const filter = document.querySelector<HTMLSelectElement>('select')!;
  const count = document.querySelector('[data-component-count]')!;
  const cardLink = document.querySelector('[data-component-target]')!;
  const visible = () => [...document.querySelectorAll('article:not([hidden])')].map(entry => entry.id);
  const select = (category: string) => {
    filter.value = category;
    filter.dispatchEvent(new window.Event('change'));
  };

  const random = spyOn(Math, 'random').mockReturnValue(0);
  try {
    initializeComponentGallery(document as unknown as Document);
    expect(visible()).toEqual(actions.slice(1));
    expect(count.textContent).toBe('6種類を表示');
    expect(cardLink.getAttribute('href')).toBe('/components/tcard/');

    select('layout');
    expect(visible()).toEqual(['cards', 'sidebars']);
    expect(count.textContent).toBe('レイアウト：2種類を表示');
    expect(document.querySelector('[data-component-total]')!.textContent).toBe('9種類の見本を収録');
    expect(cardLink.getAttribute('href')).toBe('#cards');

    select('action');
    expect(visible()).toEqual(actions.slice(1));
    expect(count.textContent).toBe('操作・入力：6種類を表示');

    select('all');
    window.dispatchEvent(new window.Event('pageshow'));
    expect(visible()).toEqual(actions.slice(1));
    expect(count.textContent).toBe('6種類を表示');
    expect(cardLink.getAttribute('href')).toBe('/components/tcard/');
  } finally {
    random.mockRestore();
    await window.happyDOM.close();
  }
});
