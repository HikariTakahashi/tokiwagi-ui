import { TRadio, TRadioGroup, radioTones, type RadioOption, type TRadioProps, type TRadioGroupProps } from 'tokiwagi-ui/react';

const options: readonly RadioOption[] = [{ value: 'monday', label: '月曜日' }];
const radio: TRadioProps = { name: 'day', value: 'monday', label: '月曜日', tone: radioTones[0],
  onChange: event => { const checked: boolean = event.currentTarget.checked; void checked; } };
const group: TRadioGroupProps = { name: 'day', label: '曜日', options, value: null,
  onValueChange: value => { const selected: string = value; void selected; } };
const valid = [<TRadio {...radio} />, <TRadioGroup {...group} />];
// @ts-expect-error ネイティブ入力のtypeはラジオに固定する。
const invalidType = <TRadio {...radio} type="checkbox" />;
// @ts-expect-error 選択値は文字列またはnullの単一値とする。
const invalidValue = <TRadioGroup {...group} value={['monday']} />;
// @ts-expect-error 対応する既定色は7色のプライマリー。
const invalidTone = <TRadioGroup {...group} tone="neutral" />;
void [valid, invalidType, invalidValue, invalidTone];
