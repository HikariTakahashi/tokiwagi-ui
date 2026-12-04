import type { HTMLAttributes } from 'astro/types';
import type { HeaderSectionPosition } from '../lib/header';
import type { HeaderSectionRow } from '../lib/header-rows';
export type THeaderSectionProps = HTMLAttributes<'div'> & { position: HeaderSectionPosition; row?: HeaderSectionRow };
