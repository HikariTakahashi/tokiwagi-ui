import type { HTMLAttributes } from 'astro/types';
import type { SliderOptions } from '../lib/slider';

export type TSliderProps = Omit<HTMLAttributes<'input'>,
  'type' | 'role' | 'value' | 'defaultValue' | 'min' | 'max' | 'step' | 'checked' |
  'defaultChecked' | 'required' | 'readonly' | 'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow' | 'aria-valuetext'>
  & SliderOptions & { value?: number };
