import { h } from 'vue';
import { TSlider, sliderTones, type TSliderProps } from 'tokiwagi-ui/vue';

const props: TSliderProps = {
  label: '表示倍率', unit: '%', modelValue: 120, validationMax: 150, max: 200, tone: sliderTones[1],
  'onUpdate:modelValue': (value: number) => value,
};
export const slider = h(TSlider, props);

// @ts-expect-error 判定値には数値を渡す。
export const invalid: TSliderProps = { validationMin: '80' };
