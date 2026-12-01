import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { useEffect, useMemo } from 'storybook/preview-api';
import { ComponentPreview, type ComponentPreviewProps } from './ComponentPreview';

export const frameworkControl = {
  options: ['react', 'vue', 'astro'],
  control: { type: 'select' as const, labels: { react: 'React', vue: 'Vue', astro: 'Astro' } },
};

export function componentStoryParameters(controls: string[]) {
  return {
    layout: 'centered',
    controls: { disable: false, include: controls, disableSaveFromUI: true },
    options: { layout: { showPanel: true } },
  };
}

// args更新では同じrootを使い、離脱時にReactと内部Vueをまとめて解放する。
export function renderComponentStory(props: ComponentPreviewProps) {
  const preview = useMemo(() => {
    const isRadio = props.component === 'TRadio' || props.component === 'TRadioGroup';
    const block = props.component.startsWith('TSidebar') || props.component === 'TText' || props.component === 'TCard'
      || props.component === 'TSlider' || isRadio;
    const host = document.createElement(block || props.component.startsWith('THeader') ? 'div' : 'span');
    host.style.display = block ? 'block' : 'inline-flex';
    if (isRadio) host.style.maxWidth = 'min(32rem, calc(100vw - 2rem))';
    if (props.component.startsWith('TSidebar')) host.style.width = 'min(960px, calc(100vw - 2rem))';
    if (props.component === 'TCard') host.style.width = 'min(414px, calc(100vw - 2rem))';
    if (props.component === 'TText') host.style.width = 'min(32rem, calc(100vw - 2rem))';
    if (props.component === 'TSlider') host.style.width = 'min(26rem, calc(100vw - 2rem))';
    return { host, root: createRoot(host) };
  }, []);
  useEffect(() => () => preview.root.unmount(), [preview]);
  // Storybookのeffectはplay完了後に走るため、検証開始前に実コンポーネントを描画する。
  flushSync(() => preview.root.render(createElement(ComponentPreview, props)));
  return preview.host;
}
