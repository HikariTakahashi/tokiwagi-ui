import type { HeaderBackgroundColor } from '../lib/header-background';
import { headerPreviewKey, type HeaderPreviewOptions, type AstroHeaderPreviews } from './header-preview';

export const headerBackgroundPreviewKey = (backgroundColor: HeaderBackgroundColor = '--tkw-color-neutral-0') => `THeaderBackground:${backgroundColor}`;

/** 実Astroの見本に背景設定を反映し、背景×状態の直積を収録せずに表示する。 */
export function astroHeaderPreviewHtml(previews: AstroHeaderPreviews, options: HeaderPreviewOptions): string {
  const html = previews[headerPreviewKey(options)];
  if (!html) throw new Error('Astroヘッダー見本がありません');
  if (options.component !== 'THeader') return html;
  const frame = previews[headerBackgroundPreviewKey(options.backgroundColor)];
  if (!frame) throw new Error('Astroヘッダー背景見本がありません');
  const source = document.createElement('template'); source.innerHTML = html;
  const target = document.createElement('template'); target.innerHTML = frame;
  const header = source.content.querySelector('header');
  const background = target.content.querySelector('header');
  const color = background?.getAttribute('data-background');
  const style = background?.getAttribute('style');
  if (!header || !color || !style) {
    throw new Error('Astroヘッダー見本に背景設定がありません');
  }
  header.setAttribute('data-background', color);
  header.setAttribute('style', style);
  return source.innerHTML;
}
