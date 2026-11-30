import type { RadioOption, RadioOrientation, RadioTone } from '../lib/radio';

type RadioPreviewField = {
  label: string;
  description: string;
  error: string;
  tone: RadioTone;
  disabled: boolean;
  required: boolean;
};

export type RadioPreviewOptions = RadioPreviewField & {
  component: 'TRadio';
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

export const radioPreviewValues = ['unset', 'sunday', 'monday', 'saturday'] as const;
export type RadioPreviewValue = typeof radioPreviewValues[number];

export type RadioGroupPreviewOptions = RadioPreviewField & {
  component: 'TRadioGroup';
  value: RadioPreviewValue;
  orientation: RadioOrientation;
  disableSaturday: boolean;
  onValueChange?: (value: RadioPreviewValue) => void;
};

export type RadioPreviews = Record<'TRadio' | 'TRadioGroup', string>;

export function radioExampleOptions(disableSaturday: boolean): readonly RadioOption[] {
  return [
    { value: 'sunday', label: '日曜日' },
    { value: 'monday', label: '月曜日' },
    { value: 'saturday', label: '土曜日', disabled: disableSaturday },
  ];
}
