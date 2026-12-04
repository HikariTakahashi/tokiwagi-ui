import type { ComponentPropsWithoutRef } from 'react';
import { resolveHeaderSectionPosition, type HeaderSectionPosition } from '../lib/header';
import { resolveHeaderRow, type HeaderSectionRow } from '../lib/header-rows';

export type THeaderSectionProps = ComponentPropsWithoutRef<'div'> & { position: HeaderSectionPosition; row?: HeaderSectionRow };

export function THeaderSection({ position, row, className, children, ...attributes }: THeaderSectionProps) {
  resolveHeaderRow(row);
  return <div {...attributes} className={['tkw-header-section', className].filter(Boolean).join(' ')}
    data-position={resolveHeaderSectionPosition(position)}>{children}</div>;
}
