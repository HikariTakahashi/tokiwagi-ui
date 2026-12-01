import { TSlider, sliderTones, type SliderTone, type TSliderProps } from 'tokiwagi-ui/react';

const tone: SliderTone = sliderTones[0];
const props: TSliderProps = { validationMin: 80, max: 150, unit: '%', tone, step: 'any' };
export const slider = <TSlider {...props} label="表示倍率" value={120}
  onChange={event => { const value: number = event.currentTarget.valueAsNumber; return value; }} />;

// @ts-expect-error 操作する値には文字列を渡せない。
export const invalid = <TSlider value="120" />;
