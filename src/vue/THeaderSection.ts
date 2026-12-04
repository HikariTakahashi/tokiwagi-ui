import { defineComponent, h, type HTMLAttributes, type PropType } from 'vue';
import { resolveHeaderSectionPosition, type HeaderSectionPosition } from '../lib/header';
import { resolveHeaderRow, type HeaderSectionRow } from '../lib/header-rows';

export type THeaderSectionProps = HTMLAttributes & { position: HeaderSectionPosition; row?: HeaderSectionRow };

export const THeaderSection = defineComponent({
  name: 'THeaderSection', inheritAttrs: false,
  props: {
    position: { type: String as PropType<HeaderSectionPosition>, required: true },
    row: [Number, Object] as PropType<HeaderSectionRow>,
  },
  setup(props, { attrs, slots }) {
    return () => {
      resolveHeaderRow(props.row);
      return h('div', { ...attrs, class: ['tkw-header-section', attrs.class],
        'data-position': resolveHeaderSectionPosition(props.position),
      }, slots.default?.());
    };
  },
});
