import { updateAstroButtonPreview } from '../lib/astro-button-preview';
import type { ButtonOptions } from '../lib/button';
import { renderIconSvg } from '../lib/icon-assets';
import { iconSources } from '../lib/icon-sources';
import type { LiveDocNode } from '../lib/component-doc-live-code';

let buttonId = 0;

export function mountAstroDocButton(container: HTMLElement, node: LiveDocNode, template: HTMLTemplateElement) {
  const button = template.content.querySelector('button')?.cloneNode(true) as HTMLButtonElement | undefined;
  if (!button) throw new Error('AstroのTButton見本がありません');
  const prefix = 'tkw-doc-button-' + ++buttonId;
  updateAstroButtonPreview(button, node.props as ButtonOptions, node.children.join(''), (name, size, side) =>
    renderIconSvg(iconSources[name], prefix + '-' + side, size));
  if (typeof node.props['aria-label'] === 'string') button.setAttribute('aria-label', node.props['aria-label']);
  container.append(button);
  return () => button.remove();
}
