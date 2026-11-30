import { h } from 'vue';
import { TSwitch, switchTones, type TSwitchProps } from 'tokiwagi-ui/vue';

const props: TSwitchProps = {
  modelValue: false, tone: switchTones[0], value: 'enabled', name: 'notifications', label: '通知を受け取る',
  'onUpdate:modelValue': value => { const checked: boolean = value; void checked; },
};
const example = h(TSwitch, props);
// @ts-expect-error モデル値は真偽値に限定する。
const invalidModel: TSwitchProps = { modelValue: 'mixed' };
// @ts-expect-error 入力の型はコンポーネントが決める。
const invalidType: TSwitchProps = { type: 'radio' };
void [example, invalidModel, invalidType];
