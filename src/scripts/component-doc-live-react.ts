import { createElement, type ComponentType, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import * as components from 'tokiwagi-ui/react';
import type { LiveDocNode } from '../lib/component-doc-live-code';
import { docPreviewProps } from '../lib/site-links';

let nextReactPreviewId = 0;

function preview(node: LiveDocNode, key = 0): ReactNode {
  const children = node.children.map((child, index) => typeof child === 'string' ? child : preview(child, index));
  const Component = components[node.tag] as ComponentType<Record<string, unknown>>;
  return createElement(Component, { ...docPreviewProps(node.props), key }, ...children);
}

export function mountReactDocPreview(container: HTMLElement, node: LiveDocNode) {
  let error: unknown;
  const root = createRoot(container, {
    identifierPrefix: 'tkw-doc-react-' + ++nextReactPreviewId,
    onUncaughtError: cause => { error = cause; },
  });
  try {
    flushSync(() => root.render(preview(node)));
    if (error) throw error;
  } catch (cause) {
    root.unmount();
    throw cause;
  }
  return () => root.unmount();
}
