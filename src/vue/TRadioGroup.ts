import { defineComponent, h, mergeProps, useId, type FieldsetHTMLAttributes, type PropType } from 'vue';
import { radioGroupState, radioSelection, type RadioGroupOptions, type RadioOption, type RadioOrientation, type RadioTone } from '../lib/radio';
import { TRadio } from './TRadio';

export type TRadioGroupProps = FieldsetHTMLAttributes & RadioGroupOptions & {
  modelValue?: string | null;
  'onUpdate:modelValue'?: (value: string) => void;
};

export const TRadioGroup = defineComponent({
  name: 'TRadioGroup',
  inheritAttrs: false,
  props: {
    name: { type: String, required: true },
    label: { type: String, required: true },
    options: { type: Array as PropType<readonly RadioOption[]>, required: true },
    tone: String as PropType<RadioTone>,
    orientation: String as PropType<RadioOrientation>,
    description: String, error: String, form: String,
    disabled: Boolean, required: Boolean,
    modelValue: String as PropType<string | null>,
    defaultValue: String as PropType<string | null>,
  },
  emits: { 'update:modelValue': (value: string) => typeof value === 'string' },
  setup(props, { attrs, emit }) {
    const generated = `tkw-radio-group-${useId()}`;
    const initial = radioSelection(props.options, props.defaultValue);
    return () => {
      const { id: providedId, 'aria-invalid': invalid, 'aria-describedby': describedBy, ...attributes } = attrs;
      const id = String(providedId ?? generated);
      const state = radioGroupState(id, props, describedBy as string | undefined);
      const selected = radioSelection(props.options, props.modelValue);
      const invalidState = props.error ? 'true' : invalid as FieldsetHTMLAttributes['aria-invalid'];
      return h('fieldset', mergeProps(attributes, {
        id, form: props.form, disabled: props.disabled, class: 'tkw-radio-group', 'data-orientation': state.orientation,
        'aria-invalid': invalidState, 'aria-describedby': state.describedBy,
      }), [
        h('legend', { class: 'tkw-radio-group__label' }, [
          props.label,
          props.required ? h('span', { class: 'tkw-radio-group__required', 'aria-hidden': 'true' }, '必須') : null,
        ]),
        props.description ? h('p', { class: 'tkw-radio-group__description', id: state.descriptionId }, props.description) : null,
        h('div', { class: 'tkw-radio-group__options' }, props.options.map(option => h(TRadio, {
          ...option, key: option.value, name: props.name, tone: state.tone, form: props.form,
          required: props.required && !option.disabled, defaultChecked: !option.disabled && initial === option.value,
          modelValue: props.modelValue === undefined ? undefined : selected === option.value,
          'aria-invalid': invalidState, 'aria-describedby': state.errorId,
          'onUpdate:modelValue': checked => { if (checked) emit('update:modelValue', option.value); },
        }))),
        props.error ? h('p', { class: 'tkw-radio-group__error', id: state.errorId }, `エラー：${props.error}`) : null,
      ]);
    };
  },
});
