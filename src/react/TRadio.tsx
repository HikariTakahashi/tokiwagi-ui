import { useId, type ComponentPropsWithoutRef } from 'react';
import { radioState, type RadioOptions } from '../lib/radio';

export type TRadioProps = Omit<ComponentPropsWithoutRef<'input'>,
  'type' | 'children' | 'value' | 'defaultValue' | 'role' | 'aria-checked' | 'readOnly'> & RadioOptions;

export function TRadio(props: TRadioProps) {
  const { label, description, error, tone, checked, defaultChecked, id, className,
    'aria-describedby': describedBy, 'aria-invalid': invalid, ...attributes } = props;
  const generated = useId();
  const inputId = id ?? `tkw-radio-${generated}`;
  const state = radioState(inputId, props, checked, describedBy);
  return <span className="tkw-radio-field">
    <label className="tkw-radio-field__label" htmlFor={inputId}>
      <input {...attributes} id={inputId} type="radio" className={['tkw-radio__input', className].filter(Boolean).join(' ')}
        checked={checked} defaultChecked={checked === undefined ? defaultChecked : undefined}
        role={undefined} aria-checked={undefined} aria-invalid={error ? true : invalid} aria-describedby={state.describedBy} />
      <span className="tkw-radio__circle" data-tone={state.tone} aria-hidden="true" />
      <span className="tkw-radio-field__name">{label}</span>
    </label>
    {description && <span className="tkw-radio-field__description" id={state.descriptionId}>{description}</span>}
    {error && <span className="tkw-radio-field__error" id={state.errorId}>エラー：{error}</span>}
  </span>;
}
