import { TRadio, TRadioGroup, type TRadioProps, type TRadioGroupProps } from 'tokiwagi-ui/astro';

const radio: TRadioProps = { name: 'day', value: 'monday', label: '月曜日', defaultChecked: true };
const group: TRadioGroupProps = { name: 'day', label: '曜日', options: [radio], defaultValue: null, orientation: 'horizontal' };
// @ts-expect-error 既定値は文字列またはnullの単一値とする。
const invalid: TRadioGroupProps = { ...group, defaultValue: ['monday'] };
void [TRadio, TRadioGroup, group, invalid];
