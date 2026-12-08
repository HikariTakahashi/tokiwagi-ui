import { buttonSizes } from './button-size';
import { buttonTones } from './button';
import { cardSizes, cardVariants } from './card';
import { checkboxTones } from './checkbox';
import type { ComponentDocName } from './component-docs';
import { docExampleStyleImports } from './component-doc-code';
import { headerSectionPositions, headerTones } from './header';
import type { HeaderRowLabels, HeaderSectionRow, ResponsiveHeaderRow } from './header-rows';
import { linkTones } from './link';
import { linkSizes } from './link-size';
import { radioTones, radioOrientations } from './radio';
import { selectSizes, selectTones } from './select';
import { sliderTones } from './slider';
import { switchTones } from './switch';
import { textSizes, textTones } from './text';

type CardPart = 'TCardHeader' | 'TCardTitle' | 'TCardDescription' | 'TCardBody' | 'TCardFooter' | 'TCardMedia' | 'TCardActionArea';
export type DocPreviewTag = ComponentDocName | CardPart;
type Option = { value: string; label: string };
type Attribute = string | number | boolean | readonly Option[] | ResponsiveHeaderRow | HeaderRowLabels;

export interface DocNode {
  tag: DocPreviewTag;
  props: Record<string, Attribute>;
  children?: string | readonly DocNode[];
}

interface Sample {
  label?: string;
  node: DocNode;
  state?: 'hover' | 'active' | 'focus';
}

interface SampleGroup {
  title?: string;
  samples: Sample[];
}

interface Example {
  title: string;
  groups: SampleGroup[];
  code?: DocNode[];
}

interface ComponentExamples {
  css?: string;
  basic: Example;
  examples: Example[];
}

const part = (tag: DocPreviewTag, props: DocNode['props'] = {}, children?: DocNode['children']): DocNode =>
  ({ tag, props, children });
const sample = (label: string, node: DocNode) => ({ label, node });
const example = (title: string, samples: Sample[]): Example => ({ title, groups: [{ samples }] });
const basicExample = (...samples: Sample[]) => example('基本', samples);

function choices<Value extends string | number>(
  title: string, values: readonly Value[], draw: (value: Value) => DocNode,
): Example {
  return example(title, values.map(value => sample(String(value), draw(value))));
}

const save = (props: DocNode['props'] = {}, label = '保存') => part('TButton', { size: 'sm', tone: 'neutral-900', ...props }, label);
const navigate = (props: DocNode['props'] = {}) => part('TLinkButton', { href: '/colors/', size: 'sm', ...props }, 'カラーを見る');
const tones = buttonTones.map(tone => sample(tone, save({ tone })));

const options = [{ value: 'design', label: 'デザイン' }, { value: 'development', label: '開発' }] as const;
const select = (props: DocNode['props'] = {}) => part('TSelect', { label: 'プロジェクト', options, ...props });
const check = (props: DocNode['props'] = {}) => part('TCheckbox', { label: 'カレンダーを表示', ...props });
const radio = (props: DocNode['props'] = {}) =>
  part('TRadio', { name: 'project-example', label: 'デザイン', value: 'design', ...props });
const radioGroup = (props: DocNode['props'] = {}) =>
  part('TRadioGroup', { name: 'project-group', label: 'プロジェクト', options, defaultValue: 'design', ...props });
const toggle = (props: DocNode['props'] = {}) => part('TSwitch', { label: '通知を受け取る', ...props });
const slider = (props: DocNode['props'] = {}) =>
  part('TSlider', { label: '表示倍率', min: 50, max: 200, step: 10, unit: '%', defaultValue: 120, ...props });
const card = (props: DocNode['props'] = {}) => part('TCard', props, [
  part('TCardHeader', {}, [
    part('TCardTitle', { as: 'h4' }, '新しいプロジェクト'),
    part('TCardDescription', {}, 'チームの作業をまとめます。'),
  ]),
]);
const cardStyles = cardVariants.map(variant => sample(variant, card({ variant })));
const headerSection = (position: 'left' | 'center' | 'right', children: DocNode['children'], row?: HeaderSectionRow) =>
  part('THeaderSection', row === undefined ? { position } : { position, row }, children);
const header = (children: DocNode[], props: DocNode['props'] = {}) => part('THeader', props, children);
const headerControl = (name: string, props: DocNode['props'] = {}) => part('THeaderButton', props, name);
const headerLink = (props: DocNode['props'] = {}) => part('THeaderLink', { href: '/colors/', ...props }, 'カラー');
const headerPreview = (item: DocNode) => header([headerSection('left', [item])]);
const calendarHeader = (row: HeaderSectionRow) => header([
  headerSection('left', 'プロジェクト'),
  headerSection('center', '2026年12月', row),
  headerSection('right', [part('THeaderButtonGroup', { 'aria-label': '表示形式' }, [
    headerControl('年'), headerControl('月', { selected: true }), headerControl('週'),
  ])], row),
], { rowLabels: { 1: 'アプリの操作', 2: 'カレンダーの操作' } });
const sidebar = (side: 'left' | 'right', children: DocNode['children'], props: DocNode['props'] = {}) =>
  part('TSidebar', { side, width: 128, ...props }, children);
const main = (label = '作業エリア') => part('TSidebarMain', {}, label);
const layout = (items: DocNode[]) => part('TSidebarLayout', { gap: 12 }, items);
const sidebarPart = (tag: 'TSidebarHeader' | 'TSidebarBody' | 'TSidebarFooter', text: string) =>
  layout([sidebar('left', [part(tag, {}, text)]), main()]);
const sidebarPlacements = [
  sample('左に目次', layout([sidebar('left', [part('TSidebarBody', {}, '目次')]), main()])),
  sample('右に補足', layout([main(), sidebar('right', [part('TSidebarBody', {}, '補足')])])),
];

export const componentDocExamples: Record<ComponentDocName, ComponentExamples> = {
  TButton: { css: 'button', basic: basicExample(
    sample('テキストのみ', part('TButton', {}, '保存')),
    sample('アイコン付き', part('TButton', { leadingIcon: 'plus' }, '追加')),
  ), examples: [
    choices('サイズ', buttonSizes, size => save({ size })),
    { title: 'カラー', groups: [
      { title: 'ニュートラル', samples: tones.filter(({ label }) => label.startsWith('neutral')) },
      { title: 'プライマリー', samples: tones.filter(({ label }) => !label.startsWith('neutral')) },
    ] },
    example('有効・無効', [sample('有効', save()), sample('無効', save({ disabled: true }))]),
    { title: '操作状態', groups: [{ samples: [
      { label: 'ホバー', node: save(), state: 'hover' },
      { label: '押下', node: save(), state: 'active' },
      { label: 'フォーカス', node: save(), state: 'focus' },
    ] }], code: [save()] },
    example('アイコンの配置', [
      sample('テキストのみ', save({}, '追加')),
      sample('先頭', save({ leadingIcon: 'plus' }, '追加')),
      sample('末尾', save({ trailingIcon: 'plus' }, '追加')),
    ]),
  ] },
  TLink: { css: 'link', basic: basicExample(
    sample('テキストのみ', part('TLink', { href: '/colors/' }, 'カラーを見る')),
    sample('アイコン付き', part('TLink', { href: '/colors/', trailingIcon: 'chevron-right' }, 'カラーを見る')),
  ), examples: [
    example('リンクの使用例', [
      sample('カラー', part('TLink', { href: '/colors/' }, 'カラーの使い方を見る')),
      sample('アイコン', part('TLink', { href: '/icons/' }, 'アイコン一覧を見る')),
    ]),
    choices('サイズ', linkSizes, size => part('TLink', { href: '/colors/', size }, 'カラーを見る')),
    choices('カラー', linkTones, tone => part('TLink', { href: '/colors/', tone }, 'カラーを見る')),
  ] },
  TLinkButton: { css: 'link-button', basic: basicExample(
    sample('テキストのみ', part('TLinkButton', { href: '/colors/' }, 'カラーを見る')),
    sample('アイコン付き', part('TLinkButton', { href: '/colors/', trailingIcon: 'chevron-right' }, 'カラーを見る')),
  ), examples: [
    choices('サイズ', buttonSizes, size => navigate({ size })),
    choices('カラー', buttonTones, tone => navigate({ tone })),
    example('有効・無効', [sample('有効', navigate()), sample('無効', navigate({ disabled: true }))]),
  ] },
  TSelect: { css: 'select', basic: basicExample({ node: select({ placeholder: '選択してください' }) }), examples: [
    example('選択状態', [
      sample('未選択', select({ placeholder: '選択してください' })),
      sample('選択済み', select({ defaultValue: 'design' })),
      sample('エラー', select({ placeholder: '選択してください', error: 'プロジェクトを選択してください。' })),
      sample('無効', select({ defaultValue: 'design', disabled: true })),
    ]),
    choices('サイズ', selectSizes, size => select({ size })),
    choices('カラー', selectTones, tone => select({ tone })),
  ] },
  TCheckbox: { css: 'checkbox', basic: basicExample({ node: check() }), examples: [
    example('選択状態', [
      sample('未選択', check()), sample('選択済み', check({ defaultChecked: true })),
      sample('一部を選択', check({ indeterminate: true })), sample('無効', check({ disabled: true })),
    ]),
    choices('カラー', checkboxTones, tone => check({ tone, defaultChecked: true })),
  ] },
  TRadio: { css: 'radio', basic: basicExample({ node: radio() }), examples: [
    example('選択状態', [
      sample('未選択', radio({ name: 'project-unselected' })),
      sample('選択済み', radio({ name: 'project-selected', defaultChecked: true })),
      sample('無効', radio({ name: 'project-disabled', disabled: true })),
    ]),
    choices('カラー', radioTones, tone => radio({ name: 'project-' + tone, tone, defaultChecked: true })),
  ] },
  TRadioGroup: { css: 'radio', basic: basicExample(...radioOrientations.map(orientation =>
    sample(orientation === 'vertical' ? '縦並び' : '横並び', radioGroup({ orientation, name: 'basic-projects-' + orientation })),
  )), examples: [
    choices('並び順', radioOrientations, orientation => radioGroup({ orientation, name: 'projects-' + orientation })),
    example('入力状態', [
      sample('必須', radioGroup({ name: 'project-required', required: true })),
      sample('無効', radioGroup({ name: 'project-disabled', disabled: true })),
    ]),
  ] },
  TSwitch: { css: 'switch', basic: basicExample({ node: toggle() }), examples: [
    example('切り替え状態', [
      sample('オフ', toggle()), sample('オン', toggle({ defaultChecked: true })), sample('無効', toggle({ disabled: true })),
    ]),
    choices('カラー', switchTones, tone => toggle({ tone, defaultChecked: true })),
  ] },
  TSlider: { css: 'slider', basic: basicExample({ node: slider() }), examples: [
    choices('値の例', [80, 120], defaultValue => slider({ defaultValue })),
    example('入力状態', [
      sample('判定の範囲内', slider({ validationMin: 80, validationMax: 150 })),
      sample('判定の範囲外', slider({ validationMin: 80, validationMax: 150, defaultValue: 160 })),
      sample('無効', slider({ disabled: true })),
    ]),
    choices('カラー', sliderTones, tone => slider({ tone })),
  ] },
  TText: { css: 'text', basic: basicExample({ node: part('TText', {}, '今日の予定を確認できます。') }), examples: [
    choices('サイズ', textSizes, size => part('TText', { size }, 'サンプル')),
    choices('色と役割', textTones, tone => part('TText', { tone }, 'サンプル')),
  ] },
  TIcon: { basic: basicExample({ node: part('TIcon', { name: 'calendar' }) }), examples: [
    choices('サイズ', [16, 20, 24, 32], size => part('TIcon', { name: 'calendar', size })),
    choices('図柄', ['calendar', 'task', 'bell', 'check'], name => part('TIcon', { name, size: 24 })),
    choices('同じ図柄の複数表示', ['moon', 'moon', 'tool', 'tool'], name => part('TIcon', { name, size: 24 })),
    example('リンクとボタンの操作名', [
      sample('文字付きリンク', part('TLink', { href: '/icons/', leadingIcon: 'search' }, 'アイコン一覧')),
      sample('アイコンだけのボタン', part('TButton', { type: 'button', size: 'sm', 'aria-label': '検索をクリア' }, [
        part('TIcon', { name: 'close', size: 16 }),
      ])),
      sample('無効なボタン', part('TButton', { type: 'button', size: 'sm', 'aria-label': '検索をクリア', disabled: true }, [
        part('TIcon', { name: 'close', size: 16 }),
      ])),
    ]),
  ] },
  TLogo: { basic: basicExample({ node: part('TLogo') }), examples: [
    choices('サイズ', [32, 64, 128], size => part('TLogo', { size })),
  ] },
  TBrand: { basic: basicExample({ node: part('TBrand') }), examples: [
    choices('サイズ', [32, 64, 128], size => part('TBrand', { size })),
    example('表示名', [
      sample('既定', part('TBrand')), sample('指定', part('TBrand', { text: 'TokiWa Calendar' })),
    ]),
  ] },
  TCard: { css: 'card', basic: basicExample(...cardStyles), examples: [
    example('カードのスタイル', cardStyles),
    choices('サイズ', cardSizes, size => card({ size })),
    example('カード内の構成', [
      sample('本文とフッター', part('TCard', {}, [
        part('TCardBody', {}, 'プロジェクトの本文'),
        part('TCardFooter', {}, '更新情報'),
      ])),
      sample('メディア付き', part('TCard', {}, [
        part('TCardMedia', {}, [part('TIcon', { name: 'calendar', size: 32 })]),
        part('TCardBody', {}, 'チームの予定'),
      ])),
      sample('リンク付き', part('TCard', {}, [part('TCardActionArea', { href: '/colors/' }, 'カラーを見る')])),
    ]),
  ] },
  THeader: { css: 'header', basic: basicExample(
    sample('タイトルと操作', header([headerSection('left', 'プロジェクト'), headerSection('right', [headerControl('設定')])])),
    sample('中央にタイトル', header([headerSection('center', 'スケジュール')])),
  ), examples: [
    example('複数段の配置', [
      sample('固定の2段', calendarHeader(2)),
      sample('1024px以上で1段', calendarHeader({ base: 2, lg: 1 })),
    ]),
    example('領域の配置', [
      sample('左右', header([headerSection('left', 'プロジェクト'), headerSection('right', [headerControl('設定')])])),
      sample('中央', header([headerSection('center', 'スケジュール')])),
    ]),
    choices('背景色', ['--tkw-color-neutral-0', '--tkw-color-primary-teal-subtle'], backgroundColor =>
      header([headerSection('left', 'プロジェクト')], { backgroundColor })),
  ] },
  THeaderSection: { css: 'header', basic: basicExample(...headerSectionPositions.map(position =>
    sample({ left: '左', center: '中央', right: '右' }[position], header([headerSection(position, 'プロジェクト')])),
  )), examples: [
    choices('領域の配置', headerSectionPositions, position => header([headerSection(position, 'プロジェクト')])),
    example('段の切り替え', [sample('幅に応じて配置', calendarHeader({ base: 2, lg: 1 }))]),
  ] },
  THeaderButton: { css: 'header', basic: basicExample(
    sample('テキストのみ', headerPreview(headerControl('予定'))),
    sample('アイコンのみ', headerPreview(part('THeaderButton', { iconOnly: true, 'aria-label': '予定' }, [
      part('TIcon', { name: 'calendar', size: 16 }),
    ]))),
  ), examples: [
    example('操作状態', [
      sample('通常', headerPreview(headerControl('一覧'))),
      sample('選択中', headerPreview(headerControl('一覧', { selected: true }))),
      sample('無効', headerPreview(headerControl('一覧', { disabled: true }))),
    ]),
    choices('カラー', headerTones, tone => headerPreview(headerControl('一覧', { tone }))),
  ] },
  THeaderLink: { css: 'header', basic: basicExample(
    sample('テキストのみ', headerPreview(headerLink())),
    sample('アイコンのみ', headerPreview(part('THeaderLink', { href: '/icons/', iconOnly: true, 'aria-label': 'アイコン' }, [
      part('TIcon', { name: 'calendar', size: 16 }),
    ]))),
  ), examples: [
    example('リンクの状態', [
      sample('通常', headerPreview(headerLink())),
      sample('現在地', headerPreview(headerLink({ 'aria-current': 'page' }))),
    ]),
    choices('カラー', headerTones, tone => headerPreview(headerLink({ tone }))),
  ] },
  THeaderButtonGroup: { css: 'header', basic: basicExample({ node: headerPreview(
    part('THeaderButtonGroup', { 'aria-label': '表示の切り替え' }, [headerControl('一覧', { selected: true }), headerControl('週')]),
  ) }), examples: [
    example('操作の組み合わせ', [
      sample('ボタンの組', headerPreview(part('THeaderButtonGroup', { 'aria-label': '表示の切り替え' }, [
        headerControl('一覧', { selected: true }), headerControl('週'),
      ]))),
      sample('リンクとボタン', headerPreview(part('THeaderButtonGroup', { 'aria-label': '共通操作' }, [
        headerLink(), headerControl('設定'),
      ]))),
    ]),
  ] },
  TSidebarLayout: { css: 'sidebar', basic: basicExample(...sidebarPlacements), examples: [
    example('領域の配置', sidebarPlacements),
  ] },
  TSidebar: { css: 'sidebar', basic: basicExample(...sidebarPlacements), examples: [
    example('開閉状態', [
      sample('開いている', layout([sidebar('left', [part('TSidebarBody', {}, '目次')]), main()])),
      sample('閉じている', layout([sidebar('left', [part('TSidebarBody', {}, '目次')], { open: false }), main()])),
    ]),
  ] },
  TSidebarMain: { css: 'sidebar', basic: basicExample({ node: layout([main('プロジェクト')]) }), examples: [
    example('本文の置き方', [
      sample('本文のみ', layout([main('プロジェクト')])),
      sample('目次と併用', layout([sidebar('left', [part('TSidebarBody', {}, '目次')]), main('プロジェクト')])),
    ]),
  ] },
  TSidebarHeader: { css: 'sidebar', basic: basicExample({ node: sidebarPart('TSidebarHeader', '目次') }), examples: [
    example('見出しの内容', [
      sample('目次', sidebarPart('TSidebarHeader', '目次')),
      sample('プロジェクト名', sidebarPart('TSidebarHeader', 'プロジェクト')),
    ]),
  ] },
  TSidebarBody: { css: 'sidebar', basic: basicExample({ node: sidebarPart('TSidebarBody', '今日の予定') }), examples: [
    example('本文の内容', [
      sample('目次', sidebarPart('TSidebarBody', '今日の予定')),
      sample('補足', sidebarPart('TSidebarBody', 'チームの作業')),
    ]),
  ] },
  TSidebarFooter: { css: 'sidebar', basic: basicExample({ node: sidebarPart('TSidebarFooter', '次回の更新') }), examples: [
    example('フッターの内容', [
      sample('案内', sidebarPart('TSidebarFooter', '表示できる項目')),
      sample('補足', sidebarPart('TSidebarFooter', '次回の更新')),
    ]),
  ] },
};

export const docFrameworks = ['astro', 'react', 'vue'] as const;
export type DocFramework = typeof docFrameworks[number];

function propCode(name: string, value: Attribute, framework: DocFramework) {
  if (framework === 'vue') name = name.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
  if (typeof value === 'string') return name + '="' + value.replaceAll('&', '&amp;').replaceAll('"', '&quot;') + '"';
  if (value === true) return name;

  const expression = JSON.stringify(value);
  return framework === 'vue'
    ? ':' + name + "='" + expression.replaceAll('&', '&amp;').replaceAll("'", '&#39;') + "'"
    : name + '={' + expression + '}';
}

function nodeCode(node: DocNode, framework: DocFramework, depth: number): string {
  const indent = '  '.repeat(depth);
  const attrs = Object.entries(node.props).map(([name, value]) => propCode(name, value, framework));
  const tag = indent + '<' + node.tag + (attrs.length ? ' ' + attrs.join(' ') : '');
  if (node.children === undefined) return tag + ' />';
  if (typeof node.children === 'string') return tag + '>' + node.children + '</' + node.tag + '>';
  return [tag + '>', ...node.children.map(child => nodeCode(child, framework, depth + 1)), indent + '</' + node.tag + '>'].join('\n');
}

function collectTags(nodes: readonly DocNode[], tags: Set<DocPreviewTag>) {
  for (const node of nodes) {
    tags.add(node.tag);
    if (Array.isArray(node.children)) collectTags(node.children, tags);
  }
}

export function docExampleCode(example: Example, framework: DocFramework, css?: string) {
  const nodes = example.code ?? example.groups.flatMap(({ samples }) => samples.map(({ node }) => node));
  const tags = new Set<DocPreviewTag>();
  collectTags(nodes, tags);
  const imports = [
    "import { " + [...tags].join(', ') + " } from 'tokiwagi-ui/" + framework + "';",
    ...docExampleStyleImports(tags, css).map(style => "import '" + style + "';"),
  ].join('\n');
  const depth = framework === 'react' ? 3 : framework === 'vue' ? 1 : 0;
  const body = nodes.map(node => nodeCode(node, framework, depth)).join('\n');

  if (framework === 'astro') return '---\n' + imports + '\n---\n\n' + body;
  if (framework === 'vue') return '<script setup lang="ts">\n' + imports + '\n</script>\n\n<template>\n' + body + '\n</template>';
  return imports + '\n\nexport function Example() {\n  return (\n    <>\n' + body + '\n    </>\n  );\n}';
}
