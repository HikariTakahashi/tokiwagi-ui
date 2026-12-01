import { useLayoutEffect, useMemo, useRef } from 'react';
import { sliderState, sliderValueText, type SliderTone } from '../../lib/slider';
import { connectSlider, updateSlider } from '../../lib/slider-dom';

export type SliderPreviewOptions = {
  component: 'TSlider';
  min: number;
  max: number;
  step: number;
  value: number;
  validationMin?: number;
  validationMax?: number;
  unit: string;
  label: string;
  description: string;
  error: string;
  tone: SliderTone;
  disabled: boolean;
  onValueChange?: (value: number) => void;
};

export function AstroSliderPreview({ html, options, id }: { html: string; options: SliderPreviewOptions; id: string }) {
  const host = useRef<HTMLDivElement>(null);
  const markup = useMemo(() => ({ __html: html }), [html]);
  useLayoutEffect(() => connectSlider(host.current!.querySelector<HTMLElement>('tkw-slider')!), [html]);
  useLayoutEffect(() => {
    const root = host.current!.querySelector<HTMLElement>('tkw-slider')!;
    const input = root.querySelector('input')!;
    const label = root.querySelector('label')!;
    const description = root.querySelector<HTMLElement>('.tkw-slider__description')!;
    const error = root.querySelector<HTMLElement>('.tkw-slider__error')!;
    const state = sliderState(id, options, options.value);
    root.dataset.tone = state.tone;
    root.dataset.unit = state.unit;
    root.dataset.error = options.error;
    root.dataset.descriptionIds = state.descriptions ?? '';
    for (const name of ['validationMin', 'validationMax'] as const) {
      const value = options[name];
      if (value === undefined) delete root.dataset[name];
      else root.dataset[name] = String(value);
    }
    input.id = label.htmlFor = id;
    root.querySelector('output')!.htmlFor.value = id;
    input.min = String(state.min);
    input.max = String(state.max);
    input.step = String(state.step);
    input.valueAsNumber = state.current;
    input.disabled = options.disabled;
    if (options.label.trim()) input.removeAttribute('aria-label');
    else input.setAttribute('aria-label', '表示倍率');
    label.textContent = options.label;
    label.hidden = !options.label;
    description.textContent = options.description;
    description.id = state.descriptionId;
    description.hidden = !options.description;
    error.id = state.errorId;
    for (const element of root.querySelectorAll<HTMLElement>('[data-slider-label], [data-slider-marker]')) {
      const mark = state.labels.find(mark => mark.kind === (element.dataset.sliderLabel ?? element.dataset.sliderMarker));
      element.hidden = !mark;
      if (mark) {
        element.style.setProperty('--tkw-slider-fraction', String(mark.position / 100));
        if (element.hasAttribute('data-slider-label')) {
          element.textContent = mark.text;
          element.dataset.position = String(mark.position);
        }
      }
    }
    for (const element of root.querySelectorAll<HTMLElement>('[data-slider-boundary]')) {
      const boundary = state.boundaries.find(boundary => boundary.kind === element.dataset.sliderBoundary);
      element.hidden = !boundary;
      element.id = boundary?.id ?? '';
      element.textContent = boundary ? `${boundary.title} ${sliderValueText(boundary.value, state.unit)}` : '';
    }
    updateSlider(root);

    const onInput = () => options.onValueChange?.(input.valueAsNumber);
    input.addEventListener('input', onInput);
    return () => input.removeEventListener('input', onInput);
  }, [html, id, options]);
  return <div ref={host} dangerouslySetInnerHTML={markup} />;
}
