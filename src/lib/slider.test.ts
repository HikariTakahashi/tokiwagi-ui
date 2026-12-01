import { expect, test } from 'bun:test';
import { sliderState } from './slider';

// 上下限を片方ずつ設定し、境界を含めて判定する。
test('TSliderは設定した側だけに目盛りとエラーを出す', () => {
  const lower = { min: 50, max: 200, step: 10, unit: '%', validationMin: 80 };
  const upper = { min: 50, max: 200, step: 10, unit: '%', validationMax: 150 };
  expect(sliderState('lower', lower, 190).boundaries.map(mark => mark.kind)).toEqual(['lower']);
  expect(sliderState('lower', lower, 70).view.message).toBe('80%以上にしてください。');
  expect(sliderState('lower', lower, 80).view.message).toBe('');
  expect(sliderState('lower', lower, 190).view.message).toBe('');
  expect(sliderState('upper', upper, 60).boundaries.map(mark => mark.kind)).toEqual(['upper']);
  expect(sliderState('upper', upper, 60).view.message).toBe('');
  expect(sliderState('upper', upper, 150).view.message).toBe('');
  expect(sliderState('upper', upper, 160).view.message).toBe('150%以下にしてください。');
  expect(sliderState('default', {}).boundaries).toEqual([]);
});

// 小数の同距離は大きい方に揃え、有効な刻みが最大値に届かない場合も範囲内に収める。
test('TSliderは初期値を操作範囲と刻みに合わせる', () => {
  expect(sliderState('initial', {}).current).toBe(50);
  expect(sliderState('decimal', { min: -0.3, max: 0.31, step: 0.2 }, 0.2).current).toBe(0.3);
  expect(sliderState('step', { min: 0.1, max: 0.48, step: 0.2 }, 1).current).toBe(0.3);
  expect(sliderState('exact', { min: 0.1, max: 0.48, step: 'any' }, 1).current).toBe(0.48);
  expect(sliderState('fixed', { min: -2, max: -2 }, 10).position).toBe(0);
  expect(() => sliderState('bad-step', { step: 0 })).toThrow('step');
  expect(() => sliderState('bad-limits', { validationMin: 70, validationMax: 50 })).toThrow('validationMin');
  expect(() => sliderState('bad-limits', { validationMax: 101 })).toThrow('validationMax');
});

// 目盛りの値が一致しても読み上げ用の境界は両方残し、明示したエラーを優先する。
test('TSliderは同じ目盛りを重ねず説明をまとめる', () => {
  const state = sliderState('zoom', {
    validationMin: 0, validationMax: 0, description: '補足', error: '保存に失敗しました', unit: '%',
  }, 50, 'external external');
  expect(state.labels.map(mark => mark.text)).toEqual(['100%', '0%']);
  expect(state.view.message).toBe('保存に失敗しました');
  expect(state.view.ariaValueText).toBe('50パーセント');
  expect(state.describedBy).toBe('external zoom-description zoom-lower zoom-upper zoom-error');
});
