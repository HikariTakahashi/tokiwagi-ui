import type { IconSize } from '../astro/TIconProps';
import { filterIcons, iconSizes, type IconCategory } from '../lib/icon-assets';
import { loadSiteIconPreviews } from './site-icon-previews';

export function initializeAstroIconGallery(gallery: HTMLElement) {
  const search = gallery.querySelector<HTMLInputElement>('input[type="search"]')!;
  const clear = gallery.querySelector<HTMLButtonElement>('[data-preview-clear]')!;
  const size = gallery.querySelector<HTMLSelectElement>('select[name="size"]')!;
  const color = gallery.querySelector<HTMLSelectElement>('select[name="color"]')!;
  const count = gallery.querySelector<HTMLElement>('[data-preview-count]')!;
  const status = gallery.querySelector<HTMLElement>('[data-preview-size-status]')!;
  const items = Array.from(gallery.querySelectorAll<HTMLElement>('[data-preview-name]'), card => ({
    card,
    glyph: card.querySelector<HTMLElement>('[data-preview-glyph]')!,
    name: card.dataset.previewName!,
    category: card.dataset.previewCategory as IconCategory,
    searchLabels: JSON.parse(card.dataset.searchLabels!) as string[],
  }));
  const initialPreviews = new Map(items.map(item => [item.name, item.glyph.querySelector('svg')!]));
  let displayedSize: IconSize = 24;
  let sizeRequest = 0;

  function filter() {
    const matches = new Set(filterIcons(items, search.value, 'all'));
    for (const item of items) item.card.hidden = !matches.has(item);
    count.textContent = matches.size ? `${matches.size} / ${items.length}件` : '該当する図柄がありません（0件）';
    clear.disabled = search.value === '';
  }

  async function applySize() {
    const nextSize = Number(size.value) as IconSize;
    if (!iconSizes.includes(nextSize)) return;

    const request = ++sizeRequest;
    status.textContent = '';
    if (nextSize === displayedSize) return;

    status.textContent = '図柄を読み込んでいます';
    try {
      const previews = nextSize === 24 ? initialPreviews : await loadSiteIconPreviews(nextSize);
      if (request !== sizeRequest) return;
      // 全件揃っていることを確認してから一括で表示を切り替える。
      const symbols = items.map(({ name }) => {
        const svg = previews.get(name);
        if (!svg) throw new Error(`図柄がありません: ${name}`);
        return gallery.ownerDocument.importNode(svg, true);
      });
      items.forEach((item, index) => item.glyph.replaceChildren(symbols[index]!));
      displayedSize = nextSize;
      status.textContent = `${nextSize}pxで表示しています`;
    } catch {
      if (request !== sizeRequest) return;
      size.value = String(displayedSize);
      status.textContent = '図柄を読み込めませんでした。サイズを選び直してください。';
    }
  }

  search.value = '';
  size.value = String(displayedSize);
  color.value = 'currentColor';
  search.addEventListener('input', filter);
  clear.addEventListener('click', () => {
    search.value = '';
    search.focus();
    filter();
  });
  size.addEventListener('change', applySize);
  color.addEventListener('change', () => gallery.style.setProperty('--astro-icon-preview-color', color.value));
  filter();
  gallery.querySelector<HTMLElement>('[data-preview-controls]')!.hidden = false;
}
