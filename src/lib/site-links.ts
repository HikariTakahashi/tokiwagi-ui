const basePath = (import.meta.env.BASE_URL ?? '/').replace(/\/$/, '');

export function sitePath(path: string) {
  return basePath + path;
}

const publishedSiteUrl = import.meta.env.PUBLIC_TOKIWAGI_SITE_URL;

export const isPublishedSite = Boolean(publishedSiteUrl);
export const astroHome = (publishedSiteUrl || 'http://localhost:4321').replace(/\/?$/, '/');
export const storybookHome = isPublishedSite ? sitePath('/storybook/') : 'http://localhost:6006/';

// 作例コードのhrefはそのまま表示し、プレビューのリンクにベースパスを補う。
export function docPreviewProps<Props extends Record<string, unknown>>(props: Props) {
  const { href } = props;
  return typeof href === 'string' && href.startsWith('/') && !href.startsWith('//')
    ? { ...props, href: sitePath(href) }
    : props;
}
