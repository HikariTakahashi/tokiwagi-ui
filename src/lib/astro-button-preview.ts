import { buttonState, type ButtonOptions } from './button';
import type { IconName } from './icon-sources';

type IconSize = ReturnType<typeof buttonState>['iconSize'];

/** ビルド済みのAstro実部品に、検証済みの設定とテキストを反映する。 */
export function updateAstroButtonPreview(
  button: HTMLButtonElement, options: ButtonOptions, text: string,
  renderIcon: (name: IconName, size: IconSize, side: 'leading' | 'trailing') => string,
) {
  const state = buttonState(options);
  const label = button.querySelector('.tkw-button__label');
  if (!label) throw new Error('AstroのTButton見本にラベルがありません');
  button.type = state.type;
  button.dataset.tone = state.tone;
  button.dataset.size = state.size;
  if (state.weight === undefined) delete button.dataset.weight;
  else button.dataset.weight = state.weight;
  button.disabled = state.disabled;
  label.textContent = text;
  for (const [side, name] of [['leading', state.leadingIcon], ['trailing', state.trailingIcon]] as const) {
    const icon = button.querySelector('.tkw-button__' + side + '-icon');
    if (!icon) throw new Error('AstroのTButton見本にアイコンの配置先がありません');
    if (name === undefined) icon.remove();
    else icon.innerHTML = renderIcon(name, state.iconSize, side);
  }
}
