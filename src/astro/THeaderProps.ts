import type { HTMLAttributes } from 'astro/types';
import type { HeaderRowLabels } from '../lib/header-rows';
import type { HeaderBackgroundColor } from '../lib/header-background';
export type THeaderProps = HTMLAttributes<'header'> & {
  backgroundColor?: HeaderBackgroundColor;
  rowLabels?: HeaderRowLabels;
  scrollLabel?: string;
};
