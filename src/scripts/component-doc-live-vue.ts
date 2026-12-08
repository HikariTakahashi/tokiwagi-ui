import { createApp, h, type Component, type VNodeChild } from 'vue';
import * as components from 'tokiwagi-ui/vue';
import type { LiveDocNode } from '../lib/component-doc-live-code';
import { docPreviewProps } from '../lib/site-links';

let nextVuePreviewId = 0;

function preview(node: LiveDocNode): VNodeChild {
  const Component = components[node.tag] as Component;
  return h(Component, docPreviewProps(node.props), { default: () => node.children.map(child => typeof child === 'string' ? child : preview(child)) });
}

export function mountVueDocPreview(container: HTMLElement, node: LiveDocNode) {
  let error: unknown;
  const app = createApp({ render: () => preview(node) });
  app.config.idPrefix = 'tkw-doc-vue-' + ++nextVuePreviewId;
  app.config.errorHandler = cause => { error = cause; };
  app.mount(container);
  if (error) {
    app.unmount();
    throw error;
  }
  return () => app.unmount();
}
