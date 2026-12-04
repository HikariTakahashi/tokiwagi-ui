import { Children, Fragment, isValidElement, useEffect, useRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { headerBackgroundState, type HeaderBackgroundColor } from '../lib/header-background';
import {
  fallbackHeaderRows, firstHeaderRow, groupHeaderSections, headerRowLabel, isResponsiveHeaderRow, resolveHeaderRow,
  type HeaderRowLabels,
} from '../lib/header-rows';
import { projectHeaderSections } from '../lib/header-projection';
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

function ResponsiveHeaderSections({ sections, scrollLabel, rowLabels }: {
  sections: ReturnType<typeof headerSections>;
  scrollLabel?: string;
  rowLabels?: HeaderRowLabels;
}) {
  const host = useRef<HTMLDivElement>(null);
  const projection = useRef<ReturnType<typeof projectHeaderSections>>(undefined);
  useEffect(() => {
    projection.current = projectHeaderSections(host.current!);
    return () => projection.current?.disconnect();
  }, []);
  useEffect(() => projection.current?.update(scrollLabel, rowLabels));

  const rows = fallbackHeaderRows(sections);
  return <div className="tkw-header__fallback">
    <div ref={host} className="tkw-header__sections">
      {rows.flatMap(({ row, contents }, index) => [
        ...(index > 0 ? [<span key={'row-' + row} className="tkw-header__row-break" aria-hidden="true" />] : []),
        ...contents.map(({ content, order, position, row: { base, sm, lg } }) =>
          <div key={isValidElement(content) ? content.key : `text-${order}`} className="tkw-header__section-slot"
            data-tkw-header-rows={`${base},${sm},${lg}`} data-tkw-header-order={order} data-position={position}>{content}</div>),
      ])}
    </div>
  </div>;
}

export function THeader({ children, scrollLabel, rowLabels, className, backgroundColor, style, ...attributes }: THeaderProps) {
  const background = headerBackgroundState(backgroundColor);
  const sections = headerSections(children);
  const responsive = sections.some(section => isResponsiveHeaderRow(section.row));
  return <header {...attributes} data-background={background.backgroundColor} style={{ ...background.style, ...style }}
    className={['tkw-header', className].filter(Boolean).join(' ')}>
    {responsive ? <ResponsiveHeaderSections sections={sections} scrollLabel={scrollLabel} rowLabels={rowLabels} />
      : groupHeaderSections(sections, 'base').map(({ row, contents }) => <div key={row} className="tkw-header__scroll" data-tkw-header-row={row}
      role="region" aria-label={headerRowLabel(row, scrollLabel, rowLabels)} tabIndex={0}>
      <div className="tkw-header__content">{contents}</div>
    </div>)}
  </header>;
}
