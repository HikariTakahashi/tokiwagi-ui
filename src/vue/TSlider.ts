import { defineComponent, h, mergeProps, nextTick, onMounted, onUpdated, onUnmounted, useId, ref, withDirectives,
  type InputHTMLAttributes, type ObjectDirective, type PropType } from 'vue';
import { sliderState, sliderValueText, type SliderOptions, type SliderTone } from '../lib/slider';
import { connectSlider, updateSlider } from '../lib/slider-dom';

export type TSliderProps = Omit<InputHTMLAttributes,
  'type' | 'role' | 'value' | 'defaultValue' | 'min' | 'max' | 'step' | 'checked' |
  'defaultChecked' | 'required' | 'readonly' | 'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow' | 'aria-valuetext'>
  & SliderOptions & {
    modelValue?: number;
    'onUpdate:modelValue'?: (value: number) => void;
  };

const sliderProperties: ObjectDirective<HTMLInputElement, { initial: number; controlled: number | undefined }> = {
  getSSRProps({ value }) {
    return { value: value.controlled ?? value.initial };
  },
  mounted(input, { value }) {
    input.defaultValue = String(value.initial);
    if (value.controlled !== undefined) input.valueAsNumber = value.controlled;
  },
  updated(input, { value, oldValue }) {
    if (value.initial !== oldValue?.initial) input.defaultValue = String(value.initial);
    if (value.controlled !== undefined) input.valueAsNumber = value.controlled;
  },
};

export const TSlider = defineComponent({
  name: 'TSlider',
  inheritAttrs: false,
  props: {
    label: String, description: String, error: String, unit: String,
    tone: String as PropType<SliderTone>,
    min: Number, max: Number, step: [Number, String] as PropType<number | 'any'>,
    defaultValue: Number, modelValue: Number, validationMin: Number, validationMax: Number,
  },
  emits: { 'update:modelValue': (value: number) => Number.isFinite(value) },
  setup(props, { attrs, emit }) {
    const generated = `tkw-slider-${useId()}`;
    const root = ref<HTMLElement>();
    let controlled: number | undefined;
    let disconnect: (() => void) | undefined;
    onMounted(() => { disconnect = connectSlider(root.value!, () => controlled); });
    onUpdated(() => updateSlider(root.value!));
    onUnmounted(() => disconnect?.());

    return () => {
      const { id: providedId, value: _value, 'aria-invalid': invalid, 'aria-describedby': describedBy, ...attributes } = attrs;
      const id = String(providedId ?? generated);
      const state = sliderState(id, props, props.modelValue, describedBy as string | undefined);
      const { label, description, error, validationMin, validationMax } = props;
      const { min, max, step, view } = state;
      controlled = props.modelValue === undefined ? undefined : state.current;

      const input = withDirectives(h('input', mergeProps({
        onInput: (event: Event) => {
          const target = event.currentTarget as HTMLInputElement;
          emit('update:modelValue', target.valueAsNumber);
          void nextTick(() => {
            if (controlled !== undefined) target.valueAsNumber = controlled;
            if (root.value) updateSlider(root.value);
          });
        },
      }, attributes, {
        id, type: 'range', class: 'tkw-slider__input', min, max, step,
        'aria-valuetext': view.ariaValueText, 'aria-describedby': state.describedBy,
        'aria-invalid': view.message ? 'true' : invalid,
      })), [[sliderProperties, { initial: state.current, controlled }]]);

      return h('span', { ref: root, class: 'tkw-slider', dir: attributes.dir, 'data-tone': state.tone, 'data-unit': state.unit,
        'data-error': error, 'data-validation-min': validationMin, 'data-validation-max': validationMax,
        'data-invalid': invalid, 'data-description-ids': state.descriptions }, [
        h('span', { class: 'tkw-slider__heading' }, [
          h('label', { for: id, hidden: !label }, label),
          h('output', { for: id, 'aria-hidden': 'true' }, view.text),
        ]),
        h('span', { class: 'tkw-slider__rail', style: { '--tkw-slider-fraction': state.position / 100 } }, [
          ...state.labels.filter(mark => mark.kind === 'lower' || mark.kind === 'upper').map(mark => h('span', {
            key: mark.kind, class: 'tkw-slider__marker', 'data-slider-marker': mark.kind, 'aria-hidden': 'true',
            style: { '--tkw-slider-fraction': mark.position / 100 },
          })),
          input,
        ]),
        h('span', { class: 'tkw-slider__labels', 'aria-hidden': 'true' }, state.labels.map(mark => h('span', {
          key: mark.kind, 'data-slider-label': mark.kind, 'data-position': mark.position,
          style: { '--tkw-slider-fraction': mark.position / 100 },
        }, mark.text))),
        h('span', { class: 'tkw-slider__description', id: state.descriptionId, hidden: !description }, description),
        ...state.boundaries.map(boundary => h('span', {
          key: boundary.kind, class: 'tkw-slider__visually-hidden', id: boundary.id, 'data-slider-boundary': boundary.kind,
        }, `${boundary.title} ${sliderValueText(boundary.value, state.unit)}`)),
        h('span', { class: 'tkw-slider__error', id: state.errorId, role: 'alert', hidden: !view.message }, view.message),
      ]);
    };
  },
});
