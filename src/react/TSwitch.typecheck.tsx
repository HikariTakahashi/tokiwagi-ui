import { TSwitch, switchTones, type TSwitchProps } from 'tokiwagi-ui/react';

const props: TSwitchProps = {
  checked: false, tone: switchTones[0], value: 'enabled', name: 'notifications', label: '通知を受け取る',
  onChange: event => { const checked: boolean = event.currentTarget.checked; void checked; },
};
const example = <TSwitch {...props} />;
// @ts-expect-error スイッチのチェック状態には真偽値を指定する。
const invalidChecked = <TSwitch checked="mixed" />;
// @ts-expect-error 既存の7色以外は指定できない。
const invalidTone = <TSwitch tone="neutral" />;
// @ts-expect-error 役割はスイッチに固定する。
const invalidRole = <TSwitch role="checkbox" />;
void [example, invalidChecked, invalidTone, invalidRole];
