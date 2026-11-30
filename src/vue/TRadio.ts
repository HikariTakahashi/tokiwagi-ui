import { defineComponent, h, mergeProps, nextTick, useId, withDirectives,
  type InputHTMLAttributes, type ObjectDirective, type PropType } from 'vue';
import { radioState, type RadioOptions, type RadioTone } from '../lib/radio';

export type TRadioProps = Omit<InputHTMLAttributes,
  'type' | 'checked' | 'value' | 'defaultValue' | 'role' | 'aria-checked' | 'readonly'> & RadioOptions & {
  modelValue?: boolean;
  'onUpdate:modelValue'?: (checked: boolean) => void;
};

type RadioChecked = { initial: boolean; checked?: boolean };
const radioModels = new WeakMap<HTMLInputElement, RadioChecked>();

const radioProperties: ObjectDirective<HTMLInputElement, RadioChecked> = {
  getSSRProps({ value }) {
    return { checked: value.checked ?? value.initial };
  },
  mounted(input, { value }) {
    radioModels.set(input, value);
    input.defaultChecked = value.initial;
    if (value.checked !== undefined) input.checked = value.checked;
  },
  updated(input, { value }) {
    radioModels.set(input, value);
    if (value.checked !== undefined && input.checked !== value.checked) input.checked = value.checked;
  },
};

function restoreControlledRadio(input: HTMLInputElement) {
  // ブラウザーは新しく選択した入力だけにchangeを送る。親が変更を採用しなければ元の選択を戻す。
  const binding = radioModels.get(input);
  if (binding?.checked === undefined || input.checked === binding.checked) return;
  const root = input.getRootNode() as Document | DocumentFragment | HTMLElement;
  const radios = (input.form?.elements ?? root.querySelectorAll('input[type="radio"]')) as Iterable<HTMLInputElement>;
  for (const radio of radios) {
    if (radio.type !== 'radio' || radio.name !== input.name || radio.form !== input.form) continue;
    const checked = radioModels.get(radio)?.checked;
    if (checked !== undefined && radio.checked !== checked) radio.checked = checked;
  }
}

export const TRadio = defineComponent({
  name: 'TRadio',
  inheritAttrs: false,
  props: {
    name: { type: String, required: true },
    value: { type: String, required: true },
    label: { type: String, required: true },
    description: String, error: String, form: String,
    tone: String as PropType<RadioTone>,
    disabled: Boolean, required: Boolean,
    modelValue: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: undefined },
  },
  emits: { 'update:modelValue': (checked: boolean) => typeof checked === 'boolean' },
  setup(props, { attrs, emit }) {
    const generated = `tkw-radio-${useId()}`;
    const initial = props.modelValue ?? props.defaultChecked ?? false;
    return () => {
      const { id: providedId, type: _type, checked: _checked, role: _role, 'aria-checked': _ariaChecked,
        'aria-invalid': invalid, 'aria-describedby': describedBy, ...attributes } = attrs;
      const id = String(providedId ?? generated);
      const state = radioState(id, props, props.modelValue, describedBy as string | undefined);
      const input = withDirectives(h('input', mergeProps({
        onChange: (event: Event) => {
          const target = event.currentTarget as HTMLInputElement;
          emit('update:modelValue', target.checked);
          void nextTick(() => restoreControlledRadio(target));
        },
      }, attributes, {
        id, type: 'radio', class: 'tkw-radio__input',
        name: props.name, value: props.value, form: props.form, required: props.required, disabled: props.disabled,
        'aria-invalid': props.error ? 'true' : invalid, 'aria-describedby': state.describedBy,
      })), [[radioProperties, { initial, checked: props.modelValue }]]);
      return h('span', { class: 'tkw-radio-field' }, [
        h('label', { class: 'tkw-radio-field__label', for: id }, [
          input,
          h('span', { class: 'tkw-radio__circle', 'data-tone': state.tone, 'aria-hidden': 'true' }),
          h('span', { class: 'tkw-radio-field__name' }, props.label),
        ]),
        props.description ? h('span', { class: 'tkw-radio-field__description', id: state.descriptionId }, props.description) : null,
        props.error ? h('span', { class: 'tkw-radio-field__error', id: state.errorId }, `エラー：${props.error}`) : null,
      ]);
    };
  },
});
