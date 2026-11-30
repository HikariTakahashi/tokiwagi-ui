import { useId, type ComponentPropsWithoutRef } from 'react';
import { switchState, type SwitchOptions } from '../lib/switch';

export type TSwitchProps = Omit<ComponentPropsWithoutRef<'input'>,
  'children' | 'type' | 'role' | 'aria-checked' | 'value' | 'defaultValue' | 'readOnly'> & SwitchOptions;

export function TSwitch({
  label, description, error, tone, checked, defaultChecked, value,
  id, className, 'aria-describedby': describedBy, 'aria-invalid': invalid, ...attributes
}: TSwitchProps) {
  const generated = useId();
  const inputId = id ?? `tkw-switch-${generated}`;
  const state = switchState(inputId, { label, description, error, tone, defaultChecked, value }, checked, describedBy);

  return <span className="tkw-switch-field">
    <label className="tkw-switch-field__label" htmlFor={inputId}>
      <input {...attributes} id={inputId} type="checkbox" role="switch" aria-checked={undefined}
        className={['tkw-switch__input', className].filter(Boolean).join(' ')} value={value}
        checked={checked} defaultChecked={checked === undefined ? defaultChecked : undefined}
        aria-invalid={error ? true : invalid} aria-describedby={state.describedBy} />
      <span className="tkw-switch__track" data-tone={state.tone} aria-hidden="true" />
      {label && <span className="tkw-switch-field__name">{label}</span>}
    </label>
    {description && <span className="tkw-switch-field__description" id={state.descriptionId}>{description}</span>}
    {error && <span className="tkw-switch-field__error" id={state.errorId}>エラー：{error}</span>}
  </span>;
}
