import { h } from 'vue';
import { TRadio, TRadioGroup, radioOrientations, type TRadioProps, type TRadioGroupProps } from 'tokiwagi-ui/vue';

const radio: TRadioProps = { name: 'day', value: 'monday', label: '月曜日',
  'onUpdate:modelValue': value => { const checked: boolean = value; void checked; } };
const group: TRadioGroupProps = { name: 'day', label: '曜日', options: [radio], modelValue: null,
  orientation: radioOrientations[1], 'onUpdate:modelValue': value => { const selected: string = value; void selected; } };
const valid = [h(TRadio, radio), h(TRadioGroup, group)];
// @ts-expect-error モデル値は文字列またはnullの単一値とする。
const invalid: TRadioGroupProps = { ...group, modelValue: false };
void [valid, invalid];
