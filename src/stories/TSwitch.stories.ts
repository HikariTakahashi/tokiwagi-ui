import type { Meta, StoryObj } from '@storybook/html-vite';
import { useArgs } from 'storybook/preview-api';
import { switchTones } from '../lib/switch';
import type { SwitchPreviewOptions } from './components/SwitchPreview';
import type { Framework } from './components/astro-component-preview';
import { componentStoryParameters, frameworkControl, renderComponentStory } from './components/component-story';
import { useStoryTextArgs } from './story-text-args';

type Args = Omit<SwitchPreviewOptions, 'component' | 'onCheckedChange'> & {
  framework: Framework;
  labelcode?: string;
  descriptioncode?: string;
  errorcode?: string;
};

const defaultLabel = '通知を受け取る';
const meta = {
  title: 'コンポーネント/TSwitch',
  id: 'components-tswitch',
  tags: ['!autodocs'],
  parameters: componentStoryParameters(['framework', 'checked', 'label', 'description', 'error', 'tone', 'disabled', 'required']),
  args: {
    framework: 'react', checked: false, label: defaultLabel,
    description: '', error: '', tone: 'blue', disabled: false, required: false,
  },
  argTypes: {
    framework: frameworkControl,
    checked: { control: 'boolean' },
    label: { control: 'text' },
    description: { control: 'text' },
    error: { control: 'text' },
    tone: { control: 'select', options: switchTones },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
  },
  render: (args: Args) => {
    const [, updateArgs] = useArgs();
    useStoryTextArgs(args.label, args.labelcode, defaultLabel, 'label');
    useStoryTextArgs(args.description, args.descriptioncode, '', 'description');
    useStoryTextArgs(args.error, args.errorcode, '', 'error');
    return renderComponentStory({
      component: 'TSwitch', framework: args.framework, checked: args.checked, label: args.label,
      description: args.description, error: args.error, tone: args.tone, disabled: args.disabled,
      required: args.required, onCheckedChange: checked => updateArgs({ checked }),
    });
  },
} satisfies Meta<Args>;

export default meta;
export const Default: StoryObj<Args> = { name: 'TSwitch' };
