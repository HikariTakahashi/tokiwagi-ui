import { expect, test } from 'bun:test';
import { radioGroupState, radioSelection, radioState } from './radio';

const options = [{ value: 'a', label: '候補A' }, { value: 'b', label: '候補B', disabled: true }];

// 未指定・無効・候補にない値を未選択に揃え、有効な文字列だけを選択する。
test('ラジオグループは有効な候補と初期値を解決する', () => {
  expect(radioSelection(options, 'a')).toBe('a');
  for (const value of [null, undefined, 'b', 'c']) expect(radioSelection(options, value)).toBeNull();
  const props = { name: 'choice', label: '選択', options };
  expect(radioGroupState('group', props)).toMatchObject({ tone: 'blue', orientation: 'vertical' });
  expect(radioState('radio', { ...options[0]!, name: props.name, error: '確認' }, false, 'external radio-error external')
    .describedBy).toBe('external radio-error');
});

// 型がない利用側にも、重複候補と不正な色・配置・選択値を明確なエラーとして返す。
test('ラジオグループは選択を曖昧にする指定を拒否する', () => {
  const props = { name: 'choice', label: '選択', options };
  expect(() => radioGroupState('group', { ...props, name: ' ' })).toThrow('name');
  expect(() => radioGroupState('group', { ...props, options: [options[0]!, options[0]!] })).toThrow('重複');
  expect(() => radioGroupState('group', { ...props, tone: 'neutral' as never })).toThrow('tone');
  expect(() => radioGroupState('group', { ...props, orientation: 'diagonal' as never })).toThrow('orientation');
  expect(() => radioSelection(options, ['a'] as never)).toThrow('選択値');
});
