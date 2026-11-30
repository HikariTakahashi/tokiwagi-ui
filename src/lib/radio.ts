export const radioTones = ['green', 'teal', 'blue', 'violet', 'rose', 'coral', 'amber'] as const;
export const radioOrientations = ['vertical', 'horizontal'] as const;
export type RadioTone = typeof radioTones[number];
export type RadioOrientation = typeof radioOrientations[number];

export type RadioOption = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
};

export type RadioOptions = RadioOption & {
  name: string;
  tone?: RadioTone;
  error?: string;
  required?: boolean;
  form?: string;
  defaultChecked?: boolean;
};

export type RadioGroupOptions = {
  name: string;
  label: string;
  options: readonly RadioOption[];
  tone?: RadioTone;
  orientation?: RadioOrientation;
  description?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  form?: string;
  defaultValue?: string | null;
};

export function radioReferences(...ids: (string | null | undefined)[]) {
  return [...new Set(ids.filter(Boolean).join(' ').split(/\s+/).filter(Boolean))].join(' ') || undefined;
}

function requireText(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field}には空白だけではない文字列を指定してください`);
}

function checkOption(option: RadioOption) {
  if (!option || typeof option.value !== 'string') throw new Error('TRadioのvalueには文字列を指定してください');
  requireText(option.label, 'TRadioのlabel');
  if (option.disabled !== undefined && typeof option.disabled !== 'boolean') {
    throw new Error('TRadioのdisabledにはbooleanを指定してください');
  }
}

function radioFieldState(id: string, { name, tone = 'blue', description, error, required, disabled }: Pick<RadioOptions,
  'name' | 'tone' | 'description' | 'error' | 'required' | 'disabled'>, describedBy?: string | null) {
  requireText(name, 'ラジオグループのname');
  if (!radioTones.includes(tone)) throw new Error('ラジオボタンのtoneには7色のプライマリーを指定してください');
  for (const [key, value] of Object.entries({ description, error })) {
    if (value !== undefined && typeof value !== 'string') throw new Error(`${key}には文字列を指定してください`);
  }
  for (const [key, value] of Object.entries({ required, disabled })) {
    if (value !== undefined && typeof value !== 'boolean') throw new Error(`${key}にはbooleanを指定してください`);
  }
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return { tone, descriptionId, errorId, describedBy: radioReferences(describedBy, descriptionId, errorId) };
}

export function radioState(id: string, options: RadioOptions, checked?: boolean, describedBy?: string | null) {
  checkOption(options);
  for (const [key, value] of Object.entries({ checked, defaultChecked: options.defaultChecked })) {
    if (value !== undefined && typeof value !== 'boolean') throw new Error(`${key}にはbooleanを指定してください`);
  }
  return radioFieldState(id, options, describedBy);
}

export function radioGroupState(id: string, props: RadioGroupOptions, describedBy?: string | null) {
  const { label, options, orientation = 'vertical' } = props;
  requireText(label, 'TRadioGroupのlabel');
  if (!radioOrientations.includes(orientation)) throw new Error('TRadioGroupのorientationにはverticalまたはhorizontalを指定してください');
  if (!Array.isArray(options)) throw new Error('TRadioGroupのoptionsには候補の配列を指定してください');
  const values = new Set<string>();
  for (const option of options) {
    checkOption(option);
    if (values.has(option.value)) throw new Error(`TRadioGroupの候補のvalueが重複しています: ${option.value}`);
    values.add(option.value);
  }
  return { ...radioFieldState(id, props, describedBy), orientation };
}

export function radioSelection(options: readonly RadioOption[], value: string | null | undefined) {
  if (value == null) return null;
  if (typeof value !== 'string') throw new Error('TRadioGroupの選択値には文字列またはnullを指定してください');
  return options.some(option => !option.disabled && option.value === value) ? value : null;
}
