import { createRenderer } from '@astrojs/runtime/render';
import ComponentDocPreview from '../components/ComponentDocPreview.astro';
import { initializeMixedCheckboxes, registerAstroCheckboxReset } from '../lib/astro-checkbox-dom';
import { registerAstroSlider } from '../lib/astro-slider-dom';
import { registerAstroHeaderRows } from '../lib/astro-header-rows';
import type { LiveDocNode } from '../lib/component-doc-live-code';

const renderer = createRenderer();

export async function mountAstroDocPreview(container: HTMLElement, node: LiveDocNode) {
  const template = container.ownerDocument.createElement('template');
  template.innerHTML = await renderer.renderToString(ComponentDocPreview, { props: { node }, partial: true });
  if (template.content.querySelector('input[data-tkw-checkbox-initial-mixed]')) {
    initializeMixedCheckboxes(template.content);
    registerAstroCheckboxReset(container.ownerDocument);
  }
  if (template.content.querySelector('tkw-slider')) registerAstroSlider();
  if (template.content.querySelector('tkw-header-rows-controller')) registerAstroHeaderRows();
  container.append(template.content);
  return () => container.replaceChildren();
}
