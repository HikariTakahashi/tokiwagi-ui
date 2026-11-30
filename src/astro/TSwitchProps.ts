import type { HTMLAttributes } from 'astro/types';
import type { SwitchOptions } from '../lib/switch';

export type TSwitchProps = Omit<HTMLAttributes<'input'>,
  'type' | 'role' | 'aria-checked' | 'checked' | 'value' | 'defaultValue' | 'defaultChecked' | 'readonly'> & SwitchOptions & {
  checked?: boolean;
};
