import { TSlider, sliderTones, type TSliderProps } from 'tokiwagi-ui/astro';

export const component = TSlider;
export const options: TSliderProps = { id: 'zoom', label: '表示倍率', value: 120, max: 200,
  validationMin: 80, validationMax: 150, unit: '%', tone: sliderTones[0] };

// @ts-expect-error 刻みは正の数値またはanyを指定する。
export const invalid: TSliderProps = { step: '10' };
