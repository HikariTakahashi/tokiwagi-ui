import { useId, useState, type ComponentPropsWithoutRef } from 'react';
import { radioGroupState, radioSelection, type RadioGroupOptions } from '../lib/radio';
import { TRadio } from './TRadio';

export type TRadioGroupProps = Omit<ComponentPropsWithoutRef<'fieldset'>, 'children' | 'defaultValue'> & RadioGroupOptions & {
  value?: string | null;
  onValueChange?: (value: string) => void;
};

export function TRadioGroup({ id, name, label, options, tone, orientation, description, error, form, disabled, required,
  value, defaultValue, onValueChange, className, 'aria-invalid': invalid, 'aria-describedby': describedBy,
  ...attributes }: TRadioGroupProps) {
  const generated = useId();
  const groupId = id ?? `tkw-radio-group-${generated}`;
  const state = radioGroupState(groupId, { name, label, options, tone, orientation, description, error, required, disabled }, describedBy);
  const [initial] = useState(() => radioSelection(options, defaultValue));
  const selected = radioSelection(options, value);
  const invalidState = error ? true : invalid;
  return <fieldset {...attributes} id={groupId} form={form} disabled={disabled}
    className={['tkw-radio-group', className].filter(Boolean).join(' ')} data-orientation={state.orientation}
    aria-describedby={state.describedBy} aria-invalid={invalidState}>
    <legend className="tkw-radio-group__label">{label}{required && <span className="tkw-radio-group__required" aria-hidden="true">必須</span>}</legend>
    {description && <p className="tkw-radio-group__description" id={state.descriptionId}>{description}</p>}
    <div className="tkw-radio-group__options">
      {options.map(option => <TRadio key={option.value} {...option} name={name} tone={state.tone} form={form}
        required={required && !option.disabled} checked={value === undefined ? undefined : selected === option.value}
        defaultChecked={!option.disabled && initial === option.value} aria-invalid={invalidState} aria-describedby={state.errorId}
        onChange={event => { if (event.currentTarget.checked) onValueChange?.(event.currentTarget.value); }} />)}
    </div>
    {error && <p className="tkw-radio-group__error" id={state.errorId}>エラー：{error}</p>}
  </fieldset>;
}
