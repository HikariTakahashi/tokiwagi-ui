import type { HeaderTone, HeaderSectionPosition } from '../lib/header';
import type { HeaderBackgroundColor } from '../lib/header-background';
import type { IconName } from '../lib/icon-sources';
import type { HeaderLinkCurrent } from '../lib/header-link';

export type HeaderButtonContent = 'text' | 'icon' | 'icon-text';

export type HeaderComponent = 'THeader' | 'THeaderButton' | 'THeaderLink' | 'THeaderButtonGroup' | 'THeaderSection';
export const headerPreviewRowCounts = [1, 2, 3] as const;
export type HeaderPreviewRowCount = typeof headerPreviewRowCounts[number];
export type HeaderPreviewOptions = {
  tone: HeaderTone; disabled: boolean; backgroundColor?: HeaderBackgroundColor;
  iconOnly?: boolean; active?: boolean; selected?: boolean; view?: 'year' | 'month' | 'week';
  position?: HeaderSectionPosition; content?: HeaderButtonContent; text?: string; icon?: IconName;
  href?: string; target?: string; current?: HeaderLinkCurrent; rowCount?: HeaderPreviewRowCount;
} & { [Component in HeaderComponent]: { component: Component } }[HeaderComponent];
type HeaderPreviewTag = HeaderComponent | 'TIcon' | 'a' | 'span';
export interface HeaderPreviewNode {
  tag: HeaderPreviewTag;
  props: Record<string, unknown>;
  children?: (HeaderPreviewNode | string)[];
}
export type AstroHeaderPreviews = Record<string, string>;
export function headerButtonContent(options: HeaderPreviewOptions): HeaderButtonContent {
  return options.content ?? (options.iconOnly ? 'icon' : 'icon-text');
}
export function headerButtonText(options: HeaderPreviewOptions): string {
  return options.text?.trim() ? options.text : options.component === 'THeaderLink' ? 'リンク' : '操作';
}
export function headerLinkHref(options: HeaderPreviewOptions): string {
  return options.href?.trim() ? options.href : '#header-link-target';
}
export function headerPreviewKey(options: HeaderPreviewOptions) {
  const activeSuffix = options.active ? ':active' : '';
  if (options.component === 'THeaderLink') return `THeaderLink:${options.tone}:${headerButtonContent(options) === 'icon'}:${options.current ?? 'unset'}${activeSuffix}`;
  if (options.component === 'THeaderSection') return `THeaderSection:${options.position ?? 'left'}`;
  const iconOnly = options.component === 'THeaderButton' ? headerButtonContent(options) === 'icon' : options.iconOnly ?? false;
  return [options.component, options.tone, options.disabled, iconOnly, options.selected ?? 'unset', options.view ?? 'month'].join(':')
    + (options.component === 'THeaderButton' ? activeSuffix : '')
    + (options.component === 'THeader' && options.rowCount && options.rowCount > 1 ? `:${options.rowCount}` : '');
}

/** 見本の構成だけを共有し、各方式の公開部品で描画する。 */
export function renderHeaderExample<Node>(options: HeaderPreviewOptions, create: (
  name: HeaderPreviewTag, props: Record<string, unknown>, children?: (Node | string)[],
) => Node): Node {
  const icon = (name: string, size = 24) => create('TIcon', { name, size });
  const button = (children: (Node | string)[], attributes: Record<string, unknown> = {}) =>
    create('THeaderButton', { tone: options.tone, disabled: options.disabled, ...attributes }, children);
  const group = (label: string, children: Node[]) => create('THeaderButtonGroup', { 'aria-label': label }, children);
  const views = () => group('カレンダーの表示形式', (['year', 'month', 'week'] as const).map((view, i) =>
    button([['年', '月', '週'][i]!], { selected: (options.view ?? 'month') === view })));
  if (options.component === 'THeaderButton' || options.component === 'THeaderLink') {
    const content = headerButtonContent(options);
    const text = headerButtonText(options);
    const children = [
      ...(content === 'text' ? [] : [icon(options.icon ?? 'share')]),
      ...(content === 'icon' ? [] : [text]),
    ];
    const attributes = { active: options.active, iconOnly: content === 'icon', ...(content === 'icon' ? { 'aria-label': text } : {}) };
    if (options.component === 'THeaderLink') return create('THeaderLink', {
      tone: options.tone, href: headerLinkHref(options), target: options.target, 'aria-current': options.current, ...attributes,
    }, children);
    return button(children, { ...attributes, selected: options.selected });
  }
  if (options.component === 'THeaderButtonGroup') return views();
  if (options.component === 'THeaderSection') return create('THeader', { className: 'tkw-header-sample' }, [
    create('THeaderSection', { position: options.position ?? 'left' }, ['セクション']),
  ]);
  const menuAndBrand = [
    button([icon('menu')], { iconOnly: true, 'aria-label': 'メニューを開く', 'aria-expanded': false }),
    create('a', { href: '#home', className: 'tkw-header-sample__brand', 'aria-label': 'TokiWa Calendar ホーム' }, [
      create('span', { className: 'tkw-header-sample__toki' }, ['Toki']),
      create('span', { className: 'tkw-header-sample__wa' }, ['Wa']), ' Calendar',
    ]),
  ];
  const mode = button([icon('dashboard'), '予定調整モード', icon('chevron-bottom', 16)], {
    'aria-expanded': false, 'aria-label': 'モードを選択、現在は予定調整モード',
  });
  const schedule = group('日程調整', [button(['候補を見る', icon('calendar-check')]), button(['共有設定', icon('share')])]);
  const date = button(['2026年1月1日', icon('chevron-bottom')], {
    'aria-expanded': false, 'aria-label': '表示日付を選択、2026年1月1日',
  });
  const period = group('表示期間の移動', [
    button([icon('chevron-left', 16)], { iconOnly: true, 'aria-label': '前の期間へ' }),
    button(['今日']),
    button([icon('chevron-right', 16)], { iconOnly: true, 'aria-label': '次の期間へ' }),
  ]);
  const headerProps = { className: 'tkw-header-sample', backgroundColor: options.backgroundColor };
  const rowCount = options.rowCount ?? 1;
  if (rowCount > 1) {
    const sections = [
      create('THeaderSection', { position: 'left' }, menuAndBrand),
      create('THeaderSection', { position: 'right', row: rowCount - 1 }, [schedule]),
      create('THeaderSection', { position: 'left', row: rowCount }, [period]),
      create('THeaderSection', { position: 'center', row: rowCount }, [date]),
      create('THeaderSection', { position: 'right', row: rowCount }, [views()]),
    ];
    if (rowCount === 3) sections.push(create('THeaderSection', { position: 'left', row: 2 }, [mode]));
    const rowLabels = rowCount === 3
      ? { 1: 'アプリの操作', 2: '予定調整の操作', 3: 'カレンダーの操作' }
      : { 1: 'アプリの操作', 2: 'カレンダーの操作' };
    return create('THeader', { ...headerProps, rowLabels }, sections);
  }
  const left = create('THeaderSection', { position: 'left' }, [...menuAndBrand, mode]);
  const right = create('THeaderSection', { position: 'right' }, [schedule, date, views(), period]);
  const center = create('THeaderSection', { position: 'center' }, [
    create('span', { className: 'tkw-header-sample__dot', 'aria-hidden': true }),
    create('span', { className: 'tkw-header-sample__title' }, ['カレンダー名']),
    button([icon('edit', 16)], { iconOnly: true, 'aria-label': 'カレンダー名を編集' }),
  ]);
  return create('THeader', headerProps, [left, center, right]);
}
