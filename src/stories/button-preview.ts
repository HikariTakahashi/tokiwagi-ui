import type { ButtonOptions } from '../lib/button';
import { updateAstroButtonPreview } from '../lib/astro-button-preview';
import { astroPreviewSvg, type AstroIconPreviews } from './components/astro-preview';

export type ButtonPreviewOptions = Required<Pick<ButtonOptions, 'tone' | 'disabled'>> &
  Pick<ButtonOptions, 'size' | 'weight' | 'leadingIcon' | 'trailingIcon'> & { component: 'TButton'; text: string };
export type AstroButtonPreviews = { button: string };

/** 実Astro部品の出力を使い、Controlsの文言をテキストとして反映する。 */
export function astroButtonPreviewHtml(
  previews: AstroButtonPreviews, icons: AstroIconPreviews, options: ButtonPreviewOptions, prefix: string,
): string {
  const template = document.createElement('template');
  template.innerHTML = previews.button;
  const button = template.content.querySelector('button');
  if (!button) throw new Error('AstroのTButton見本に必要な要素がありません');
  updateAstroButtonPreview(button, options, options.text, (name, size, side) =>
    astroPreviewSvg(icons, name, size, prefix + '-' + side));
  return template.innerHTML;
}
