import { ELEMENT_NODE, TEXT_NODE, h, parse, renderSync, walkSync, type ElementNode, type Node } from 'ultrahtml';
import type { ComponentDocName } from './component-docs';

const repository = 'https://github.com/HikariTakahashi/tokiwagi-ui/blob/main/';
const textTags = new Set(['p', 'ul', 'ol', 'li', 'code', 'strong', 'em', 'a', 'br', 'blockquote', 'h3', 'h4', 'h5', 'h6']);

function textContent(node: Node): string {
  if (node.type === TEXT_NODE) return node.value;
  if (node.type === ELEMENT_NODE) return node.children.map(textContent).join('');
  return '';
}

function elements(node: ElementNode, tag: string) {
  return node.children.filter((child): child is ElementNode => child.type === ELEMENT_NODE && child.name === tag);
}

function tableAsList(table: ElementNode) {
  const headings = elements(table, 'thead').flatMap(head => elements(head, 'tr'))
    .flatMap(row => elements(row, 'th')).map(textContent);
  const rows = elements(table, 'tbody').flatMap(body => elements(body, 'tr'));
  return h('ul', {}, ...rows.map(row => {
    const [name, ...values] = elements(row, 'td');
    return h('li', {}, h('strong', {}, textContent(name!)), '　',
      values.map((value, index) => headings[index + 1] + ' ' + textContent(value)).join('・'));
  }));
}

export function componentReadmeSection(html: string, name: ComponentDocName, title: string) {
  const { children } = parse(html) as { children: Node[] };
  const isHeading = (node: Node) => node.type === ELEMENT_NODE && node.name === 'h2';
  const start = children.findIndex(node => isHeading(node) && textContent(node).trim() === title);
  if (start < 0) throw new Error(name + 'のREADMEに「' + title + '」がありません');

  const following = children.slice(start + 1);
  const next = following.findIndex(isHeading);
  const section = next < 0 ? following : following.slice(0, next);
  const readme = new URL('components/' + name + '/README.md', repository);
  return section.map(node => {
    if (node.type !== ELEMENT_NODE) return '';
    const block = node.name === 'table' ? tableAsList(node) : node;
    let supported = true;
    walkSync(block, child => {
      if (child.type !== ELEMENT_NODE) return;
      supported &&= textTags.has(child.name);
      if (child.name === 'a' && child.attributes.href) {
        const destination = new URL(child.attributes.href, readme);
        if (destination.protocol === 'https:' || destination.protocol === 'http:') {
          child.attributes.href = destination.href;
        } else {
          delete child.attributes.href;
        }
      }
    });
    if (!supported) throw new Error(name + 'の「' + title + '」にはテキスト・リスト・表を使ってください');
    return renderSync(block);
  }).join('\n');
}
