import { cloneVNode, Comment, defineComponent, Fragment, h, onMounted, onUnmounted, onUpdated, ref, Text, type HTMLAttributes, type PropType, type VNode } from 'vue';

import { headerBackgroundState, type HeaderBackgroundColor } from '../lib/header-background';
import {
  fallbackHeaderRows, firstHeaderRow, groupHeaderSections, headerRowLabel, isResponsiveHeaderRow, resolveHeaderRow,
  type HeaderRowLabels,
} from '../lib/header-rows';
import { projectHeaderSections } from '../lib/header-projection';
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

const ResponsiveHeaderSections = defineComponent({
  name: 'ResponsiveHeaderSections',
  props: {
    sections: { type: Array as PropType<ReturnType<typeof headerSections>>, required: true },
    rowLabels: Object as PropType<HeaderRowLabels>,
    scrollLabel: String,
  },
  setup(props) {
    const host = ref<HTMLDivElement>();
    let projection: ReturnType<typeof projectHeaderSections>;
    const update = () => projection?.update(props.scrollLabel, props.rowLabels);
    onMounted(() => {
      projection = projectHeaderSections(host.value!);
      update();
    });
    onUpdated(update);
    onUnmounted(() => projection?.disconnect());
    return () => {
      const rows = fallbackHeaderRows(props.sections);
      return h('div', { class: 'tkw-header__fallback' }, [
        h('div', { ref: host, class: 'tkw-header__sections' }, rows.flatMap(({ row, contents }, index) => [
          ...(index > 0 ? [h('span', { key: 'row-' + row, class: 'tkw-header__row-break', 'aria-hidden': 'true' })] : []),
          ...contents.map(({ content, order, position, row: { base, sm, lg } }) =>
            h('div', { key: typeof content.key === 'string' ? 'section-' + content.key : content.key ?? undefined,
              class: 'tkw-header__section-slot',
              'data-tkw-header-rows': `${base},${sm},${lg}`, 'data-tkw-header-order': order, 'data-position': position }, [content])),
        ])),
      ]);
    };
  },
});

export const THeader = defineComponent({
  name: 'THeader', inheritAttrs: false,
  props: {
    backgroundColor: { type: String as PropType<HeaderBackgroundColor>, default: '--tkw-color-neutral-0' },
    rowLabels: Object as PropType<HeaderRowLabels>,
    scrollLabel: { type: String, default: 'ヘッダー操作' },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const background = headerBackgroundState(props.backgroundColor);
      const sections = headerSections(slots.default?.() ?? []);
      const responsive = sections.some(section => isResponsiveHeaderRow(section.row));
      return h('header', {
        ...attrs,
        class: ['tkw-header', attrs.class],
        'data-background': background.backgroundColor,
        style: [background.style, attrs.style as HTMLAttributes['style']],
      }, responsive ? [h(ResponsiveHeaderSections, { sections, rowLabels: props.rowLabels, scrollLabel: props.scrollLabel })]
        : groupHeaderSections(sections, 'base').map(({ row, contents }) => h('div', {
        key: row, class: 'tkw-header__scroll', 'data-tkw-header-row': row, role: 'region',
        'aria-label': headerRowLabel(row, props.scrollLabel, props.rowLabels), tabindex: 0,
      }, [h('div', { class: 'tkw-header__content' }, contents)])));
    };
  },
});
