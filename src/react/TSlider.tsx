import { useEffect, useId, useRef, type ComponentPropsWithoutRef, type CSSProperties } from 'react';
import { sliderState, sliderValueText, type SliderOptions } from '../lib/slider';
import { connectSlider, updateSlider } from '../lib/slider-dom';

export type TSliderProps = Omit<ComponentPropsWithoutRef<'input'>,
  'children' | 'type' | 'role' | 'value' | 'defaultValue' | 'min' | 'max' | 'step' | 'checked' |
  'defaultChecked' | 'required' | 'readOnly' | 'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow' | 'aria-valuetext'>
  & SliderOptions & { value?: number };

export function TSlider({
  label, description, unit, error, tone, min, max, step, validationMin, validationMax, value, defaultValue,
  id: providedId, className, 'aria-describedby': describedBy, 'aria-invalid': invalid, ...attributes
}: TSliderProps) {
  const generatedId = useId();
  const id = providedId ?? `tkw-slider-${generatedId}`;
  const state = sliderState(id, {
    label, description, unit, error, tone, min, max, step, validationMin, validationMax, defaultValue,
  }, value, describedBy);
  const controlledValue = value === undefined ? undefined : state.current;
  const controlled = useRef(controlledValue);
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => connectSlider(root.current!, () => controlled.current), []);
  useEffect(() => {
    controlled.current = controlledValue;
    updateSlider(root.current!);
  });

  return <span ref={root} className="tkw-slider" dir={attributes.dir} data-tone={state.tone} data-unit={state.unit} data-error={error}
    data-validation-min={validationMin} data-validation-max={validationMax} data-invalid={invalid}
    data-description-ids={state.descriptions}>
    <span className="tkw-slider__heading">
      <label htmlFor={id} hidden={!label}>{label}</label>
      <output htmlFor={id} aria-hidden="true">{state.view.text}</output>
    </span>
    <span className="tkw-slider__rail" style={{ '--tkw-slider-fraction': state.position / 100 } as CSSProperties}>
      {state.labels.filter(mark => mark.kind === 'lower' || mark.kind === 'upper').map(mark =>
        <span key={mark.kind} className="tkw-slider__marker" data-slider-marker={mark.kind} aria-hidden="true"
          style={{ '--tkw-slider-fraction': mark.position / 100 } as CSSProperties} />)}
      <input {...attributes} id={id} type="range" className={['tkw-slider__input', className].filter(Boolean).join(' ')}
        min={state.min} max={state.max} step={state.step} value={controlledValue}
        defaultValue={controlledValue === undefined ? state.current : undefined}
        aria-valuetext={state.view.ariaValueText} aria-describedby={state.describedBy}
        aria-invalid={state.view.message ? true : invalid} />
    </span>
    <span className="tkw-slider__labels" aria-hidden="true">
      {state.labels.map(mark => <span key={mark.kind} data-slider-label={mark.kind} data-position={mark.position}
        style={{ '--tkw-slider-fraction': mark.position / 100 } as CSSProperties}>{mark.text}</span>)}
    </span>
    <span className="tkw-slider__description" id={state.descriptionId} hidden={!description}>{description}</span>
    {state.boundaries.map(boundary => <span key={boundary.kind} className="tkw-slider__visually-hidden"
      id={boundary.id} data-slider-boundary={boundary.kind}>{boundary.title} {sliderValueText(boundary.value, state.unit)}</span>)}
    <span className="tkw-slider__error" id={state.errorId} role="alert" hidden={!state.view.message}>{state.view.message}</span>
  </span>;
}
