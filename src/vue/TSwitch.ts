import { defineComponent, h, mergeProps, nextTick, useId, withDirectives,
  type InputHTMLAttributes, type ObjectDirective, type PropType } from 'vue';
import { switchState, type SwitchOptions, type SwitchTone } from '../lib/switch';

export type TSwitchProps = Omit<InputHTMLAttributes,
  'type' | 'role' | 'aria-checked' | 'checked' | 'value' | 'defaultValue' | 'readonly'> & SwitchOptions & {
  modelValue?: boolean;
  'onUpdate:modelValue'?: (checked: boolean) => void;
};

const switchProperties: ObjectDirective<HTMLInputElement, { initial: boolean; checked: boolean | undefined }> = {
  getSSRProps({ value }) {
    return { checked: value.checked ?? value.initial };
  },
  mounted(input, { value }) {
    input.defaultChecked = value.initial;
    if (value.checked !== undefined) input.checked = value.checked;
  },
  updated(input, { value }) {
    if (value.checked !== undefined) input.checked = value.checked;
  },
};

export const TSwitch = defineComponent({
  name: 'TSwitch',
  inheritAttrs: false,
  props: {
    modelValue: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: undefined },
    label: String,
    description: String,
    error: String,
    tone: String as PropType<SwitchTone>,
    value: String,
  },
  emits: { 'update:modelValue': (checked: boolean) => typeof checked === 'boolean' },
  setup(props, { attrs, emit }) {
    const generated = `tkw-switch-${useId()}`;
    const initial = props.modelValue ?? props.defaultChecked ?? false;

    return () => {
      const { id: providedId, checked: _checked, 'aria-checked': _ariaChecked,
        'aria-invalid': invalid, 'aria-describedby': describedBy, ...attributes } = attrs;
      const id = String(providedId ?? generated);
      const state = switchState(id, props, props.modelValue, describedBy as string | undefined);
      const input = withDirectives(h('input', mergeProps({
        onChange: (event: Event) => {
          const target = event.currentTarget as HTMLInputElement;
          emit('update:modelValue', target.checked);
          void nextTick(() => {
            if (props.modelValue !== undefined) target.checked = props.modelValue;
          });
        },
      }, attributes, {
        id, type: 'checkbox', role: 'switch', value: props.value, class: 'tkw-switch__input',
        'aria-invalid': props.error ? 'true' : invalid,
        'aria-describedby': state.describedBy,
      })), [[switchProperties, { initial, checked: props.modelValue }]]);

      return h('span', { class: 'tkw-switch-field' }, [
        h('label', { class: 'tkw-switch-field__label', for: id }, [
          input,
          h('span', { class: 'tkw-switch__track', 'data-tone': state.tone, 'aria-hidden': 'true' }),
          props.label ? h('span', { class: 'tkw-switch-field__name' }, props.label) : null,
        ]),
        props.description ? h('span', { class: 'tkw-switch-field__description', id: state.descriptionId }, props.description) : null,
        props.error ? h('span', { class: 'tkw-switch-field__error', id: state.errorId }, `エラー：${props.error}`) : null,
      ]);
    };
  },
});
