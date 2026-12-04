import { Children, Fragment, isValidElement, useEffect, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { headerBackgroundState, type HeaderBackgroundColor } from '../lib/header-background';
import {
  firstHeaderRow, groupHeaderSections, headerRowLabel, isResponsiveHeaderRow, observeHeaderBreakpoint, resolveHeaderRow,
  type HeaderBreakpoint, type HeaderRowLabels,
} from '../lib/header-rows';
import { THeaderSection, type THeaderSectionProps } from './THeaderSection';

export type THeaderProps = ComponentPropsWithoutRef<'header'> & {
  backgroundColor?: HeaderBackgroundColor;
  rowLabels?: HeaderRowLabels;
  scrollLabel?: string;
};

function headerSections(children: ReactNode, prefix = ''): { content: ReactNode; position?: THeaderSectionProps['position']; row: typeof firstHeaderRow }[] {
  return Children.toArray(children).flatMap(child => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [{ content: child, row: firstHeaderRow }];
    const key = prefix + child.key;
    if (child.type === Fragment) return headerSections(child.props.children, key + '/');
    const content = prefix ? <Fragment key={key}>{child}</Fragment> : child;
    if (child.type !== THeaderSection) return [{ content, row: firstHeaderRow }];
    const { position, row } = child.props as THeaderSectionProps;
    return [{ content, position, row: resolveHeaderRow(row) }];
  });
}

export function THeader({ children, scrollLabel, rowLabels, className, backgroundColor, style, ...attributes }: THeaderProps) {
  const background = headerBackgroundState(backgroundColor);
  const sections = headerSections(children);
  const responsive = sections.some(section => isResponsiveHeaderRow(section.row));
  const [breakpoint, setBreakpoint] = useState<HeaderBreakpoint>('base');
  useEffect(() => {
    if (responsive && typeof window.matchMedia === 'function') return observeHeaderBreakpoint(window, setBreakpoint);
  }, [responsive]);
  const rows = groupHeaderSections(sections, breakpoint);
  return <header {...attributes} data-background={background.backgroundColor} style={{ ...background.style, ...style }}
    className={['tkw-header', className].filter(Boolean).join(' ')}>
    {rows.map(({ row, contents }) => <div key={row} className="tkw-header__scroll" data-tkw-header-row={row}
      role="region" aria-label={headerRowLabel(row, scrollLabel, rowLabels)} tabIndex={0}>
      <div className="tkw-header__content">{contents}</div>
    </div>)}
  </header>;
}
