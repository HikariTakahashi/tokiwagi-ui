import type { HTMLAttributes } from 'astro/types';
import type { RadioGroupOptions } from '../lib/radio';

export type TRadioGroupProps = HTMLAttributes<'fieldset'> & RadioGroupOptions;
