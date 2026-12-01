import type { Meta, StoryObj } from '@storybook/html-vite';
import { useArgs } from 'storybook/preview-api';
import { sliderTones } from '../lib/slider';
import type { SliderPreviewOptions } from './components/SliderPreview';
import type { Framework } from './components/astro-component-preview';
import { componentStoryParameters, frameworkControl, renderComponentStory } from './components/component-story';
import { useStoryTextArgs } from './story-text-args';

type Args = Omit<SliderPreviewOptions, 'component' | 'onValueChange'> & {
  framework: Framework;
  labelcode?: string;
  descriptioncode?: string;
  errorcode?: string;
  unitcode?: string;
};

const defaultLabel = '表示倍率';
const controls = [
  'framework', 'value', 'min', 'max', 'step', 'validationMin', 'validationMax',
  'unit', 'label', 'description', 'error', 'tone', 'disabled',
];

const meta = {
  title: 'コンポーネント/TSlider',
  id: 'components-tslider',
  tags: ['!autodocs'],
  parameters: componentStoryParameters(controls),
  args: {
    framework: 'react', min: 0, max: 100, step: 1, value: 50,
    validationMin: undefined, validationMax: undefined,
    label: defaultLabel, unit: '', description: '', error: '', tone: 'blue', disabled: false,
  },
  argTypes: {
    framework: frameworkControl,
    value: { control: 'number' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    validationMin: { control: 'number' },
    validationMax: { control: 'number' },
    unit: { control: 'text' },
    label: { control: 'text' },
    description: { control: 'text' },
    error: { control: 'text' },
    tone: { control: 'select', options: sliderTones },
    disabled: { control: 'boolean' },
  },
  render: (args: Args) => {
    const [, updateArgs] = useArgs();
    useStoryTextArgs(args.label, args.labelcode, defaultLabel, 'label');
    useStoryTextArgs(args.description, args.descriptioncode, '', 'description');
    useStoryTextArgs(args.error, args.errorcode, '', 'error');
    useStoryTextArgs(args.unit, args.unitcode, '', 'unit');
    const min = Number.isFinite(args.min) ? args.min : 0;
    const max = Number.isFinite(args.max) ? Math.max(min, args.max) : Math.max(min, 100);
    const step = Number.isFinite(args.step) && args.step > 0 ? args.step : 1;
    const value = Number.isFinite(args.value) ? args.value : min / 2 + max / 2;
    // 番号欄の編集途中も見本を表示できるようにする。
    const validationMin = args.validationMin !== undefined && args.validationMin >= min && args.validationMin <= max
      ? args.validationMin : undefined;
    const validationMax = args.validationMax !== undefined && args.validationMax >= (validationMin ?? min) && args.validationMax <= max
      ? args.validationMax : undefined;
    return renderComponentStory({
      component: 'TSlider', framework: args.framework, min, max, step, value, validationMin, validationMax,
      unit: args.unit, label: args.label, description: args.description, error: args.error,
      tone: args.tone, disabled: args.disabled, onValueChange: value => updateArgs({ value }),
    });
  },
} satisfies Meta<Args>;

export default meta;
export const Default: StoryObj<Args> = { name: 'TSlider' };
