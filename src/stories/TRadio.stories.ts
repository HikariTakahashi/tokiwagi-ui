import type { Meta, StoryObj } from '@storybook/html-vite';
import { useArgs } from 'storybook/preview-api';
import { radioTones } from '../lib/radio';
import type { RadioPreviewOptions } from './radio-preview';
import type { Framework } from './components/astro-component-preview';
import { componentStoryParameters, frameworkControl, renderComponentStory } from './components/component-story';
import { useStoryTextArgs } from './story-text-args';

type Args = Omit<RadioPreviewOptions, 'component' | 'onCheckedChange'> & {
  framework: Framework;
  labelcode?: string;
  descriptioncode?: string;
  errorcode?: string;
};
const fields = ['framework', 'checked', 'label', 'description', 'error', 'tone', 'disabled', 'required'];
const meta = {
  title: 'コンポーネント/TRadio',
  id: 'components-tradio',
  tags: ['!autodocs'],
  parameters: componentStoryParameters(fields),
  args: { framework: 'react', checked: false, label: '月曜日', description: '', error: '', tone: 'blue', disabled: false, required: false },
  argTypes: {
    framework: frameworkControl,
    checked: { control: 'boolean' },
    label: { control: 'text' },
    description: { control: 'text' },
    error: { control: 'text' },
    tone: { control: 'select', options: radioTones },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
  },
  render: (args: Args) => {
    const [, updateArgs] = useArgs();
    useStoryTextArgs(args.label, args.labelcode, '月曜日', 'label');
    useStoryTextArgs(args.description, args.descriptioncode, '', 'description');
    useStoryTextArgs(args.error, args.errorcode, '', 'error');
    return renderComponentStory({ ...args, component: 'TRadio', onCheckedChange: checked => updateArgs({ checked }) });
  },
} satisfies Meta<Args>;

export default meta;
export const Default: StoryObj<Args> = { name: 'TRadio' };
