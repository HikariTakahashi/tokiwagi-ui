import { headerSectionPositions, type HeaderSectionPosition } from './header';

export type ResponsiveHeaderRow = { base: number; sm?: number; lg?: number };
export type HeaderSectionRow = number | ResponsiveHeaderRow;
export type HeaderRowLabels = Readonly<Partial<Record<number, string>>>;
export type HeaderBreakpoint = keyof ResponsiveHeaderRow;
export type ResolvedHeaderRow = Required<ResponsiveHeaderRow>;

export const firstHeaderRow: ResolvedHeaderRow = { base: 1, sm: 1, lg: 1 };

function rowNumber(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new Error('THeaderSectionのrowには正の整数を指定してください');
  }
  return value;
}

export function resolveHeaderRow(value: unknown = 1): ResolvedHeaderRow {
  if (typeof value === 'number') {
    const row = rowNumber(value);
    return { base: row, sm: row, lg: row };
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.keys(value).some(key => key !== 'base' && key !== 'sm' && key !== 'lg')) {
    throw new Error('THeaderSectionのrowには正の整数またはbase・sm・lgを指定してください');
  }
  const row = value as Partial<ResponsiveHeaderRow>;
  const base = rowNumber(row.base);
  const sm = row.sm === undefined ? base : rowNumber(row.sm);
  const lg = row.lg === undefined ? sm : rowNumber(row.lg);
  return { base, sm, lg };
}

export function isResponsiveHeaderRow({ base, sm, lg }: ResolvedHeaderRow) {
  return base !== sm || sm !== lg;
}

export function headerRowLabel(row: number, scrollLabel = 'ヘッダー操作', rowLabels?: HeaderRowLabels) {
  const label = rowLabels?.[row];
  if (typeof label === 'string' && label.trim()) return label.trim();
  return row === 1 ? scrollLabel : `${scrollLabel} ${row}段目`;
}

interface HeaderPlacement<T> {
  content: T;
  row: ResolvedHeaderRow;
  position?: HeaderSectionPosition;
  order?: number;
}

export function fallbackHeaderRows<T>(sections: HeaderPlacement<T>[]) {
  return groupHeaderSections(sections.map((section, order) => ({
    ...section, content: { ...section, order },
  })), 'base');
}

export function groupHeaderSections<T>(sections: HeaderPlacement<T>[], breakpoint: HeaderBreakpoint) {
  const groups = new Map<number, HeaderPlacement<T>[]>();
  for (const section of sections) {
    const row = section.row[breakpoint];
    const group = groups.get(row);
    if (group) group.push(section);
    else groups.set(row, [section]);
  }
  if (!groups.size) groups.set(1, []);
  return Array.from(groups).sort(([left], [right]) => left - right).map(([row, items]) => ({
    row,
    contents: items.sort((left, right) => (
      headerSectionPositions.indexOf(left.position ?? 'left') - headerSectionPositions.indexOf(right.position ?? 'left')
      || (left.order ?? 0) - (right.order ?? 0)
    )).map(item => item.content),
  }));
}

export function observeHeaderBreakpoint(view: Window, update: (breakpoint: HeaderBreakpoint) => void) {
  const sm = view.matchMedia('(min-width: 640px)');
  const lg = view.matchMedia('(min-width: 1024px)');
  let previous: HeaderBreakpoint | undefined;
  const notify = () => {
    const next: HeaderBreakpoint = lg.matches ? 'lg' : sm.matches ? 'sm' : 'base';
    if (previous === next) return;
    previous = next;
    update(next);
  };
  sm.addEventListener('change', notify);
  lg.addEventListener('change', notify);
  notify();
  return () => {
    sm.removeEventListener('change', notify);
    lg.removeEventListener('change', notify);
  };
}
