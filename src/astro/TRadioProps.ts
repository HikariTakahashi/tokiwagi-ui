import type { HTMLAttributes } from 'astro/types';
import type { RadioOptions } from '../lib/radio';

export type TRadioProps = Omit<HTMLAttributes<'input'>,
  'type' | 'checked' | 'value' | 'defaultValue' | 'defaultChecked' | 'role' | 'aria-checked' | 'readonly'> & RadioOptions;
