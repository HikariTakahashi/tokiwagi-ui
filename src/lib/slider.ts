export const sliderTones = ['green', 'teal', 'blue', 'violet', 'rose', 'coral', 'amber'] as const;
export type SliderTone = typeof sliderTones[number];
export type SliderOptions = {
  label?: string;
  description?: string;
  error?: string;
  unit?: string;
  tone?: SliderTone;
  min?: number;
  max?: number;
  step?: number | 'any';
  defaultValue?: number;
  validationMin?: number;
  validationMax?: number;
};

// 10進の刻みを整数で計算し、SSRの初期値をブラウザーの丸め規則に揃える。
function decimal(value: number) {
  const [coefficient, exponent = '0'] = String(value).split('e');
  const [integer, fraction = ''] = coefficient!.split('.');
  return { digits: BigInt(`${integer}${fraction}`), places: fraction.length - Number(exponent) };
}

function normalizeSliderValue(value: number, min: number, max: number, step: number | 'any'): number {
  const clamped = Math.min(max, Math.max(min, value));
  if (step === 'any' || min === max) return clamped;

  const lower = decimal(min);
  const upper = decimal(max);
  const width = decimal(step);
  const current = decimal(clamped);
  const places = Math.max(0, lower.places, upper.places, width.places, current.places);
  const scaled = ({ digits, places: digitsPlaces }: ReturnType<typeof decimal>) =>
    digits * 10n ** BigInt(places - digitsPlaces);
  const base = scaled(lower);
  const stride = scaled(width);
  const offset = scaled(current) - base;
  const rounded = (offset * 2n + stride) / (2n * stride);
  const last = (scaled(upper) - base) / stride;
  return Number(`${base + stride * (rounded < last ? rounded : last)}e-${places}`);
}

export function sliderPercent(value: number, min: number, max: number): number {
  if (min === max) return 0;
  const width = max - min;
  return 100 * (Number.isFinite(width)
    ? (value - min) / width
    : (value / 2 - min / 2) / (max / 2 - min / 2));
}

export function sliderValueText(value: number, unit: string): string {
  return `${value}${unit}`;
}

type SliderValidation = Pick<SliderOptions, 'validationMin' | 'validationMax' | 'error' | 'unit'>;

export function sliderValueView(value: number, options: SliderValidation) {
  const { validationMin, validationMax, error, unit = '' } = options;
  let message = error?.trim() || '';
  if (!message && validationMin !== undefined && value < validationMin) {
    message = `${sliderValueText(validationMin, unit)}以上にしてください。`;
  }
  if (!message && validationMax !== undefined && value > validationMax) {
    message = `${sliderValueText(validationMax, unit)}以下にしてください。`;
  }
  return {
    text: sliderValueText(value, unit),
    ariaValueText: unit ? sliderValueText(value, unit === '%' ? 'パーセント' : unit) : undefined,
    message,
  };
}

export function sliderDescription(base: string | undefined, errorId?: string): string | undefined {
  const ids = [base, errorId].filter(Boolean).join(' ').split(/\s+/).filter(Boolean);
  return [...new Set(ids)].join(' ') || undefined;
}

export function sliderState(id: string, options: SliderOptions, value?: number, describedBy?: string | null) {
  const { min = 0, max = 100, step = 1, tone = 'blue', defaultValue, validationMin, validationMax,
    label, description, error, unit = '' } = options;
  for (const [name, entry] of Object.entries({ min, max, value, defaultValue, validationMin, validationMax })) {
    if (entry !== undefined && !Number.isFinite(entry)) throw new Error(`TSliderの${name}には有限の数値を指定してください`);
  }
  if (min > max) throw new Error('TSliderのminはmax以下にしてください');
  if (step !== 'any' && (!Number.isFinite(step) || step <= 0)) {
    throw new Error('TSliderのstepには正の有限の数値またはanyを指定してください');
  }
  if (!sliderTones.includes(tone)) throw new Error('TSliderのtoneには7色のプライマリーを指定してください');
  for (const [name, entry] of Object.entries({ label, description, error, unit })) {
    if (entry !== undefined && typeof entry !== 'string') throw new Error(`TSliderの${name}には文字列を指定してください`);
  }
  if ((validationMin !== undefined && (validationMin < min || validationMin > max)) ||
      (validationMax !== undefined && (validationMax < min || validationMax > max)) ||
      (validationMin !== undefined && validationMax !== undefined && validationMin > validationMax)) {
    throw new Error('TSliderのvalidationMinとvalidationMaxは操作範囲内で、下限が上限以下になるように指定してください');
  }

  const current = normalizeSliderValue(value ?? defaultValue ?? (min / 2 + max / 2), min, max, step);
  const view = sliderValueView(current, options);
  const marks = [
    { kind: 'min', value: min, position: 0 },
    ...(min === max ? [] : [{ kind: 'max', value: max, position: 100 }]),
  ];
  const boundaries = [
    { kind: 'lower', value: validationMin, id: `${id}-lower`, title: '下限' },
    { kind: 'upper', value: validationMax, id: `${id}-upper`, title: '上限' },
  ].flatMap(boundary => boundary.value === undefined ? [] : [{
    ...boundary, value: boundary.value, position: sliderPercent(boundary.value, min, max),
  }]);
  const labels = [
    ...marks.filter(mark => !boundaries.some(boundary => boundary.value === mark.value)),
    ...boundaries.filter((boundary, index) => index === 0 || boundary.value !== boundaries[0]?.value),
  ].map(mark => ({ ...mark, text: sliderValueText(mark.value, unit) }));
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const descriptions = sliderDescription([describedBy, description ? descriptionId : '', ...boundaries.map(boundary => boundary.id)].join(' '));
  return {
    min, max, step, unit, tone, current, position: sliderPercent(current, min, max), view, labels, boundaries,
    descriptionId, errorId, descriptions, describedBy: sliderDescription(descriptions, view.message ? errorId : undefined),
  };
}

export type SliderState = ReturnType<typeof sliderState>;
