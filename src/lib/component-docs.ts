import { sitePath } from './site-links';

export const componentDocGroups = [
  {
    title: '操作・入力',
    names: ['TButton', 'TLink', 'TLinkButton', 'TSelect', 'TCheckbox', 'TRadio', 'TRadioGroup', 'TSwitch', 'TSlider'],
  },
  {
    title: '表示',
    names: ['TText', 'TIcon', 'TLogo', 'TBrand'],
  },
  {
    title: 'レイアウト',
    names: ['TCard', 'THeader', 'THeaderSection', 'THeaderButton', 'THeaderLink', 'THeaderButtonGroup',
      'TSidebarLayout', 'TSidebar', 'TSidebarMain', 'TSidebarHeader', 'TSidebarBody', 'TSidebarFooter'],
  },
] as const;

export type ComponentDocName = typeof componentDocGroups[number]['names'][number];
export const componentDocNames: readonly ComponentDocName[] = componentDocGroups.flatMap(({ names }) => [...names]);

export function componentDocUrl(name: ComponentDocName) {
  return sitePath('/components/' + name.toLowerCase() + '/');
}
