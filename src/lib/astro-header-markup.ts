import { COMMENT_NODE, ELEMENT_NODE, TEXT_NODE, parse, renderSync, type DocumentNode, type Node as HtmlNode } from 'ultrahtml';
import { firstHeaderRow, groupHeaderSections, isResponsiveHeaderRow } from './header-rows';
import { astroHeaderPlacement } from './astro-header-rows';

/** Astroのslotを一度だけ描画し、直接のセクションを並べる。子のHTMLは元の文字列を使う。 */
export function astroHeaderMarkup(html: string) {
  if (!html.includes('data-tkw-header-rows=')) return { rows: [{ row: 1, contents: [html] }], resources: '', responsive: false };
  const children: HtmlNode[] = (parse(html) as DocumentNode).children;
  const resources: string[] = [];
  const entries = children.flatMap((node, order) => {
    const start = node.loc?.[0];
    const end = node.loc?.at(-1)?.end;
    const markup: string = start && end !== undefined ? html.slice(start.start, end) : renderSync(node);
    if (node.type === COMMENT_NODE || (node.type === TEXT_NODE && !node.value.trim())
      || (node.type === ELEMENT_NODE && ['script', 'style', 'link'].includes(node.name))) {
      resources.push(markup);
      return [];
    }
    if (node.type !== ELEMENT_NODE || !node.attributes.class?.split(/\s+/).includes('tkw-header-section')) {
      return [{ content: markup, row: firstHeaderRow }];
    }
    const placement = astroHeaderPlacement(node.attributes['data-tkw-header-rows'], node.attributes['data-position']);
    // 段が変わっても、同じ位置のセクションは元の記述順で並べる。
    const content = start
      ? html.slice(start.start, start.end - 1) + ` data-tkw-header-order="${order}"` + html.slice(start.end - 1, end)
      : markup;
    return [{ content, ...placement, order }];
  });
  return {
    rows: groupHeaderSections(entries, 'base'),
    resources: resources.join(''),
    responsive: entries.some(entry => isResponsiveHeaderRow(entry.row)),
  };
}
