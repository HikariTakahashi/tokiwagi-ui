import { switchTones, type TSwitchProps } from 'tokiwagi-ui/astro';

const props: TSwitchProps = {
  checked: false, tone: switchTones[0], value: 'enabled', name: 'notifications', label: '通知を受け取る',
};
// @ts-expect-error 初期値のチェック状態には真偽値を指定する。
const invalidChecked: TSwitchProps = { checked: 'mixed' };
// @ts-expect-error 読み上げのチェック状態にはネイティブ入力を用いる。
const invalidAria: TSwitchProps = { 'aria-checked': 'mixed' };
void [props, invalidChecked, invalidAria];
