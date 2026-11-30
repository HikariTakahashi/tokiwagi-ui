import type { Meta, StoryObj } from '@storybook/html-vite';
import { useArgs } from 'storybook/preview-api';
import { radioOrientations, radioTones } from '../lib/radio';
import { radioPreviewValues, type RadioGroupPreviewOptions } from './radio-preview';
import type { Framework } from './components/astro-component-preview';
import { componentStoryParameters, frameworkControl, renderComponentStory } from './components/component-story';
import { useStoryTextArgs } from './story-text-args';

type Args = Omit<RadioGroupPreviewOptions, 'component' | 'onValueChange'> & {
  framework: Framework;
  labelcode?: string;
  descriptioncode?: string;
  errorcode?: string;
};
const fields = ['framework', 'value', 'label', 'description', 'error', 'orientation', 'tone', 'disabled', 'required', 'disableSaturday'];
const meta = {
  title: 'コンポーネント/TRadioGroup',
  id: 'components-tradiogroup',
  tags: ['!autodocs'],
  parameters: componentStoryParameters(fields),
  args: { framework: 'react', value: 'unset', label: '週の開始曜日', description: '', error: '',
    orientation: 'vertical', tone: 'blue', disabled: false, required: false, disableSaturday: false },
  argTypes: {
    framework: frameworkControl,
    value: { control: 'select', options: radioPreviewValues },
    label: { control: 'text' },
    description: { control: 'text' },
    error: { control: 'text' },
    orientation: { control: 'select', options: radioOrientations },
    tone: { control: 'select', options: radioTones },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    disableSaturday: { control: 'boolean' },
  },
  render: (args: Args) => {
    const [, updateArgs] = useArgs();
    useStoryTextArgs(args.label, args.labelcode, '週の開始曜日', 'label');
    useStoryTextArgs(args.description, args.descriptioncode, '', 'description');
    useStoryTextArgs(args.error, args.errorcode, '', 'error');
    return renderComponentStory({ ...args, component: 'TRadioGroup', onValueChange: value => updateArgs({ value }) });
  },
} satisfies Meta<Args>;

export default meta;
export const Default: StoryObj<Args> = { name: 'TRadioGroup' };
