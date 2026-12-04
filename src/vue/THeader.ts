import { cloneVNode, Comment, defineComponent, Fragment, h, onMounted, onUnmounted, ref, Text, type HTMLAttributes, type PropType, type VNode } from 'vue';

import { headerBackgroundState, type HeaderBackgroundColor } from '../lib/header-background';
import {
  firstHeaderRow, groupHeaderSections, headerRowLabel, isResponsiveHeaderRow, observeHeaderBreakpoint, resolveHeaderRow,
  type HeaderBreakpoint, type HeaderRowLabels,
} from '../lib/header-rows';
import { THeaderSection, type THeaderSectionProps } from './THeaderSection';

export type THeaderProps = HTMLAttributes & {
  backgroundColor?: HeaderBackgroundColor;
  rowLabels?: HeaderRowLabels;
  scrollLabel?: string;
};

function headerSections(children: VNode[], prefix = ''): { content: VNode; position?: THeaderSectionProps['position']; row: typeof firstHeaderRow }[] {
  return children.flatMap((child, index) => {
    if (child.type === Comment || (child.type === Text && !String(child.children ?? '').trim())) return [];
    const key = prefix + String(child.key ?? index);
    if (child.type === Fragment && Array.isArray(child.children)) return headerSections(child.children as VNode[], key + '/');
    const content = child.key == null || prefix ? cloneVNode(child, { key }) : child;
    if (child.type !== THeaderSection) return [{ content, row: firstHeaderRow }];
    const { position, row } = (child.props ?? {}) as THeaderSectionProps;
    return [{ content, position, row: resolveHeaderRow(row) }];
  });
}

export const THeader = defineComponent({
  name: 'THeader', inheritAttrs: false,
  props: {
    backgroundColor: { type: String as PropType<HeaderBackgroundColor>, default: '--tkw-color-neutral-0' },
    rowLabels: Object as PropType<HeaderRowLabels>,
    scrollLabel: { type: String, default: 'ヘッダー操作' },
  },
  setup(props, { attrs, slots }) {
    const breakpoint = ref<HeaderBreakpoint>('base');
    let unsubscribe: (() => void) | undefined;
    onMounted(() => {
      if (typeof window.matchMedia === 'function') unsubscribe = observeHeaderBreakpoint(window, value => { breakpoint.value = value; });
    });
    onUnmounted(() => unsubscribe?.());
    return () => {
      const background = headerBackgroundState(props.backgroundColor);
      const sections = headerSections(slots.default?.() ?? []);
      const activeBreakpoint = sections.some(section => isResponsiveHeaderRow(section.row)) ? breakpoint.value : 'base';
      const rows = groupHeaderSections(sections, activeBreakpoint);
      return h('header', {
        ...attrs,
        class: ['tkw-header', attrs.class],
        'data-background': background.backgroundColor,
        style: [background.style, attrs.style as HTMLAttributes['style']],
      }, rows.map(({ row, contents }) => h('div', {
        key: row, class: 'tkw-header__scroll', 'data-tkw-header-row': row, role: 'region',
        'aria-label': headerRowLabel(row, props.scrollLabel, props.rowLabels), tabindex: 0,
      }, [h('div', { class: 'tkw-header__content' }, contents)])));
    };
  },
});
