import { parse, parseExpression } from '@babel/parser';
import { parse as parseVue, NodeTypes, type ElementNode, type TemplateChildNode } from '@vue/compiler-dom';
import { buttonSizes } from './button-size';
import { buttonTones } from './button';
import { docExampleStyleImports, LiveCodeError, maxLiveCodeLength } from './component-doc-code';
import type { DocFramework, DocPreviewTag } from './component-doc-examples';
import { resolveHeaderRow, type HeaderRowLabels, type HeaderSectionRow } from './header-rows';

type Statement = ReturnType<typeof parse>['program']['body'][number];
type Expression = Extract<Statement, { type: 'ExpressionStatement' }>['expression'];
type JSXElement = Extract<Expression, { type: 'JSXElement' }>;
type JSXFragment = Extract<Expression, { type: 'JSXFragment' }>;
type Literal = string | number | boolean;
type Option = { value: string; label: string; disabled?: boolean; description?: string };
type Property = Literal | Option[] | HeaderSectionRow | HeaderRowLabels;

export interface LiveDocNode {
  tag: DocPreviewTag;
  props: Record<string, Property>;
  children: (string | LiveDocNode)[];
  offset: number;
}

type Rule = 'string' | 'number' | 'boolean' | 'href' | 'options' | 'header-row' | 'header-row-labels' | readonly string[];

const name: Record<string, Rule> = { label: 'string', 'aria-label': 'string' };
const leadingTrailing: Record<string, Rule> = { leadingIcon: 'string', trailingIcon: 'string' };
const button = { ...leadingTrailing, size: buttonSizes, tone: buttonTones, weight: 'string', disabled: 'boolean' } as const;
const input = { ...name, description: 'string', error: 'string', tone: 'string', disabled: 'boolean', required: 'boolean' } as const;
const checkable = { ...input, name: 'string', value: 'string', checked: 'boolean', defaultChecked: 'boolean' } as const;
const link = { ...leadingTrailing, href: 'href', size: 'string', tone: 'string', 'aria-current': 'string' } as const;
const headerItem = { tone: 'string', iconOnly: 'boolean', active: 'boolean', 'aria-label': 'string' } as const;

// 編集欄から描画へ渡せる値を、部品の設定・テキスト・サイト内リンクに限定する。
const rules = {
  TButton: { ...button, type: ['button', 'submit', 'reset'], 'aria-label': 'string' },
  TLink: link,
  TLinkButton: { ...link, ...button },
  TSelect: { ...input, size: 'string', options: 'options', placeholder: 'string', defaultValue: 'string', value: 'string', name: 'string' },
  TCheckbox: { ...checkable, indeterminate: 'boolean' },
  TRadio: checkable,
  TRadioGroup: { ...input, name: 'string', options: 'options', orientation: 'string', defaultValue: 'string' },
  TSwitch: checkable,
  TSlider: { ...input, name: 'string', min: 'number', max: 'number', step: 'number', unit: 'string',
    defaultValue: 'number', value: 'number', validationMin: 'number', validationMax: 'number' },
  TText: { size: 'string', tone: 'string', weight: 'string', as: 'string', align: 'string',
    whiteSpace: 'string', decoration: 'string', inherit: 'boolean', truncate: 'boolean', lineClamp: 'number' },
  TIcon: { name: 'string', size: 'number', color: 'string' },
  TBrand: { size: 'number', text: 'string' },
  TLogo: { size: 'number', decorative: 'boolean' },
  TCard: { size: 'string', variant: 'string', as: 'string' },
  TCardHeader: {}, TCardTitle: { as: 'string' }, TCardDescription: {}, TCardBody: {}, TCardFooter: {}, TCardMedia: {},
  TCardActionArea: { href: 'href', 'aria-label': 'string' },
  THeader: { backgroundColor: 'string', scrollLabel: 'string', rowLabels: 'header-row-labels' },
  THeaderSection: { position: 'string', row: 'header-row' },
  THeaderButton: { ...headerItem, selected: 'boolean', disabled: 'boolean' },
  THeaderLink: { ...headerItem, href: 'href', 'aria-current': 'string' },
  THeaderButtonGroup: { 'aria-label': 'string' },
  TSidebarLayout: { gap: 'number', animationDuration: 'number' },
  TSidebar: { side: 'string', open: 'boolean', width: 'number', as: 'string', 'aria-label': 'string' },
  TSidebarMain: { as: 'string' }, TSidebarHeader: {}, TSidebarBody: {}, TSidebarFooter: {},
} satisfies Record<DocPreviewTag, Record<string, Rule>>;

function stop(message: string, offset: number): never {
  throw new LiveCodeError(message, Math.max(0, offset));
}

function readLiteral(expression: Expression, offset: number): Literal {
  if (expression.type === 'StringLiteral' || expression.type === 'NumericLiteral' || expression.type === 'BooleanLiteral') {
    return expression.value;
  }
  if (expression.type === 'UnaryExpression' && expression.operator === '-' && expression.argument.type === 'NumericLiteral') {
    return -expression.argument.value;
  }
  return stop('文字列・数値・真偽値を直接指定してください。', offset);
}

function readOptions(expression: Expression, offset: number): Option[] {
  if (expression.type !== 'ArrayExpression') return stop('options には選択肢の配列を指定してください。', offset);
  return expression.elements.map(item => {
    if (item?.type !== 'ObjectExpression') return stop('選択肢には value と label を指定してください。', offset);
    const values: Partial<Option> = {};
    for (const property of item.properties) {
      if (property.type !== 'ObjectProperty' || property.computed || property.value.type === 'AssignmentPattern') {
        return stop('選択肢の値を直接指定してください。', offset);
      }
      const key = property.key.type === 'Identifier' ? property.key.name : property.key.type === 'StringLiteral' ? property.key.value : '';
      const value = readLiteral(property.value as Expression, offset);
      if ((key === 'value' || key === 'label' || key === 'description') && typeof value === 'string') values[key] = value;
      else if (key === 'disabled' && typeof value === 'boolean') values.disabled = value;
      else return stop('選択肢の設定には value、label、description、disabled が使えます。', offset);
    }
    if (values.value === undefined || values.label === undefined) return stop('選択肢には value と label が必要です。', offset);
    return { ...values, value: values.value, label: values.label };
  });
}

function readHeaderRowProperty(rule: 'header-row' | 'header-row-labels', input: Literal | Expression, offset: number) {
  if (rule === 'header-row' && (typeof input !== 'object' || input.type !== 'ObjectExpression')) {
    const value = typeof input === 'object' ? readLiteral(input, offset) : input;
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
      return stop('rowには正の整数を指定してください。', offset);
    }
    return value;
  }
  if (typeof input !== 'object' || input.type !== 'ObjectExpression') {
    return stop('段の設定をオブジェクトで指定してください。', offset);
  }
  const values: Record<string, Literal> = Object.create(null);
  for (const property of input.properties) {
    if (property.type !== 'ObjectProperty' || property.computed || property.value.type === 'AssignmentPattern') {
      return stop('段の設定値を直接指定してください。', offset);
    }
    const key = property.key.type === 'Identifier' ? property.key.name
      : property.key.type === 'StringLiteral' || property.key.type === 'NumericLiteral' ? String(property.key.value) : '';
    if (!key || Object.hasOwn(values, key)) return stop('段の設定名を確認してください。', offset);
    values[key] = readLiteral(property.value as Expression, offset);
  }
  if (rule === 'header-row-labels') {
    if (Object.entries(values).some(([key, value]) => !/^[1-9]\d*$/.test(key) || !Number.isSafeInteger(Number(key))
      || typeof value !== 'string' || !value.trim())) {
      return stop('rowLabelsには段番号と名前を指定してください。', offset);
    }
    return values as HeaderRowLabels;
  }
  try {
    resolveHeaderRow(values);
  } catch {
    return stop('rowにはbase・sm・lgの段番号を正の整数で指定してください。', offset);
  }
  return values as HeaderSectionRow;
}

function assign(node: LiveDocNode, name: string, input: Literal | Expression, offset: number) {
  const allowed: Record<string, Rule> = rules[node.tag];
  if (!Object.hasOwn(allowed, name)) return stop(node.tag + ' の ' + name + ' は編集欄で使えません。', offset);
  if (Object.hasOwn(node.props, name)) return stop(name + ' が重複しています。', offset);
  const rule = allowed[name]!;
  if (rule === 'header-row' || rule === 'header-row-labels') {
    node.props[name] = readHeaderRowProperty(rule, input, offset);
    return;
  }
  if (rule === 'options') {
    if (typeof input !== 'object') return stop('options には選択肢の配列を指定してください。', offset);
    node.props[name] = readOptions(input, offset);
    return;
  }

  const value = typeof input === 'object' ? readLiteral(input, offset) : input;
  if (rule === 'href') {
    if (typeof value !== 'string' || !/^\/(?![/\\])[^\\\u0000-\u0020]*$/.test(value)) {
      return stop('href には / で始まるサイト内のパスを指定してください。', offset);
    }
  } else if (typeof rule !== 'string') {
    if (typeof value !== 'string' || !rule.includes(value)) return stop(name + ' は ' + rule.join('、') + ' から選んでください。', offset);
  } else if (typeof value !== rule || (rule === 'number' && !Number.isFinite(value))) {
    return stop(name + ' の値を確認してください。', offset);
  }
  node.props[name] = value;
}

function parseAt<T>(source: string, offset: number, read: (source: string) => T): T {
  try {
    return read(source);
  } catch (error) {
    if (error instanceof LiveCodeError) throw error;
    const position = (error as { pos?: number }).pos ?? 0;
    return stop('コードの構文を確認してください。', offset + position);
  }
}

function isPreviewTag(name: string): name is DocPreviewTag {
  return Object.hasOwn(rules, name);
}

function newNode(tag: string, offset: number): LiveDocNode {
  if (!isPreviewTag(tag)) return stop(tag + ' はこのプレビューで使えません。', offset);
  return { tag, offset, props: {}, children: [] };
}

function readMarkup(children: (string | LiveDocNode)[], sourceOffset: number): LiveDocNode[] {
  if (!children.length || children.some(child => typeof child === 'string')) {
    return stop('プレビューするコンポーネントを指定してください。', sourceOffset);
  }
  return children as LiveDocNode[];
}

function readJsx(node: JSXElement | JSXFragment, base: number, depth = 0): (string | LiveDocNode)[] {
  if (depth > 12) return stop('コンポーネントの入れ子が深すぎます。', base + (node.start ?? 0));
  const children: (string | LiveDocNode)[] = [];
  for (const child of node.children) {
    if (child.type === 'JSXElement' || child.type === 'JSXFragment') {
      children.push(...readJsx(child, base, depth + 1));
    } else if (child.type === 'JSXText') {
      const text = child.value.replace(/\s*\r?\n\s*/g, ' ');
      if (text.trim()) children.push(text);
    } else if (child.type !== 'JSXExpressionContainer' || child.expression.type !== 'JSXEmptyExpression') {
      return stop('プレビューの内容にはテキストと部品を指定してください。', base + (child.start ?? 0));
    }
  }
  if (node.type === 'JSXFragment') return children;

  const offset = base + (node.start ?? 0);
  const name = node.openingElement.name;
  if (name.type !== 'JSXIdentifier') return stop('部品名を直接指定してください。', offset);
  const result = newNode(name.name, offset);
  for (const attr of node.openingElement.attributes) {
    const attrOffset = base + (attr.start ?? 0);
    if (attr.type !== 'JSXAttribute' || attr.name.type !== 'JSXIdentifier') return stop('属性名と値を直接指定してください。', attrOffset);
    const { value } = attr;
    if (value === null || value === undefined) assign(result, attr.name.name, true, attrOffset);
    else if (value.type === 'StringLiteral') assign(result, attr.name.name, value.value, attrOffset);
    else if (value.type === 'JSXExpressionContainer' && value.expression.type !== 'JSXEmptyExpression') {
      assign(result, attr.name.name, value.expression, attrOffset);
    } else return stop('属性の値を確認してください。', attrOffset);
  }
  result.children = children;
  return [result];
}

function readVue(children: TemplateChildNode[], base: number, depth = 0): (string | LiveDocNode)[] {
  if (depth > 12) return stop('コンポーネントの入れ子が深すぎます。', base);
  const result: (string | LiveDocNode)[] = [];
  for (const child of children) {
    const offset = base + child.loc.start.offset;
    if (child.type === NodeTypes.TEXT) {
      if (child.content.trim()) result.push(child.content);
    } else if (child.type === NodeTypes.ELEMENT) {
      const node = newNode(child.tag, offset);
      for (const prop of child.props) {
        const location = base + prop.loc.start.offset;
        if (prop.type === NodeTypes.ATTRIBUTE) {
          assign(node, vueProperty(prop.name), prop.value?.content ?? true, location);
        } else if (prop.name === 'bind' && prop.arg?.type === NodeTypes.SIMPLE_EXPRESSION && prop.arg.isStatic
          && prop.exp?.type === NodeTypes.SIMPLE_EXPRESSION && !prop.modifiers.length) {
          const expression = parseAt(prop.exp.content, base + prop.exp.loc.start.offset, text => parseExpression(text));
          assign(node, vueProperty(prop.arg.content), expression, location);
        } else return stop('Vue の属性には値の指定と v-bind が使えます。', location);
      }
      node.children = readVue(child.children, base, depth + 1);
      result.push(node);
    } else if (child.type !== NodeTypes.COMMENT) {
      return stop('プレビューの内容にはテキストと部品を指定してください。', offset);
    }
  }
  return result;
}

function vueProperty(property: string) {
  return property.startsWith('aria-') ? property : property.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

function checkImports(statements: Statement[], kind: DocFramework, css: string | undefined, offset: number) {
  const componentSource = 'tokiwagi-ui/' + kind;
  const tags = new Set<string>();
  for (const statement of statements) {
    if (statement.type !== 'ImportDeclaration' || statement.source.value !== componentSource) continue;
    for (const specifier of statement.specifiers) {
      if (specifier.type === 'ImportSpecifier') tags.add(specifier.local.name);
    }
  }
  const styles = docExampleStyleImports(tags, css);
  for (const statement of statements) {
    if (statement.type === 'ImportDeclaration') {
      const source = statement.source.value;
      if (!statement.specifiers.length && styles.includes(source)) continue;
      if (source === componentSource && statement.specifiers.length && statement.specifiers.every(specifier =>
        specifier.type === 'ImportSpecifier' && specifier.imported.type === 'Identifier'
        && specifier.imported.name === specifier.local.name && isPreviewTag(specifier.local.name))) continue;
    }
    return stop('import にはこの作例の部品とスタイルを指定してください。', offset + (statement.start ?? 0));
  }
}

function getAstro(code: string, css?: string) {
  const open = /^\s*---[ \t]*\r?\n/.exec(code);
  let offset = 0;
  if (open) {
    const start = open[0].length;
    const close = /^---[ \t]*\r?$/m.exec(code.slice(start));
    if (!close) return stop('Astro のフロントマターを --- で閉じてください。', start);
    const imports = parseAt(code.slice(start, start + close.index), start, text => parse(text, { sourceType: 'module' }));
    checkImports(imports.program.body, 'astro', css, start);
    offset = start + close.index + close[0].length;
  }
  return readJsxBody(code.slice(offset), offset);
}

function readJsxBody(body: string, offset: number) {
  const expression = parseAt('<>' + body + '</>', offset - 2, text => parseExpression(text, { plugins: ['jsx'] }));
  if (expression.type !== 'JSXFragment') return stop('作例のタグを確認してください。', offset);
  return readMarkup(readJsx(expression, offset - 2), offset);
}

function getReact(code: string, css?: string) {
  if (code.trimStart().startsWith('<')) return readJsxBody(code, 0);
  const { program } = parseAt(code, 0, text => parse(text, { sourceType: 'module', plugins: ['jsx', 'typescript'] }));
  const imports = program.body.slice(0, -1);
  checkImports(imports, 'react', css, 0);
  const entry = program.body.at(-1);
  const func = entry?.type === 'ExportNamedDeclaration' ? entry.declaration : undefined;
  const statement = func?.type === 'FunctionDeclaration' && !func.params.length && !func.async && !func.generator
    && !func.body.directives.length && func.body.body.length === 1 ? func.body.body[0] : undefined;
  if (statement?.type !== 'ReturnStatement' || (statement.argument?.type !== 'JSXFragment' && statement.argument?.type !== 'JSXElement')) {
    return stop('React の作例は関数から部品の JSX を返す形で記述してください。', entry?.start ?? 0);
  }
  return readMarkup(readJsx(statement.argument, 0), statement.start ?? 0);
}

function getVue(code: string, css?: string) {
  const root = parseVue(code, { onError: error => stop('Vue のタグや属性を確認してください。', error.loc?.start.offset ?? 0) });
  const children = root.children.filter(node => node.type !== NodeTypes.COMMENT && (node.type !== NodeTypes.TEXT || node.content.trim()));
  const script = children[0]?.type === NodeTypes.ELEMENT && children[0].tag === 'script' ? children.shift() as ElementNode : undefined;
  if (script) {
    if (!script.props.some(prop => prop.type === NodeTypes.ATTRIBUTE && prop.name === 'setup')
      || script.props.some(prop => prop.type !== NodeTypes.ATTRIBUTE || !['setup', 'lang'].includes(prop.name))) {
      return stop('Vue の読み込みには script setup を使います。', script.loc.start.offset);
    }
    const first = script.children[0];
    if (first?.type === NodeTypes.TEXT) {
      const offset = first.loc.start.offset;
      const imported = parseAt(first.content, offset, text => parse(text, { sourceType: 'module', plugins: ['typescript'] }));
      checkImports(imported.program.body, 'vue', css, offset);
    }
  }
  const [template] = children;
  if (children.length === 1 && template?.type === NodeTypes.ELEMENT && template.tag === 'template' && !template.props.length) {
    return readMarkup(readVue(template.children, 0), template.loc.start.offset);
  }
  if (script) return stop('Vue の作例は template に記述してください。', script.loc.end.offset);
  return readMarkup(readVue(children, 0), 0);
}

export function parseComponentDocCode(code: string, kind: DocFramework, css?: string): LiveDocNode[] {
  if (code.length > maxLiveCodeLength) return stop('作例のコードが長すぎます。', maxLiveCodeLength);
  const nodes = kind === 'astro' ? getAstro(code, css) : kind === 'vue' ? getVue(code, css) : getReact(code, css);
  if (nodes.length > 32) return stop('プレビューは32件まで追加できます。', nodes[32]!.offset);
  return nodes;
}
