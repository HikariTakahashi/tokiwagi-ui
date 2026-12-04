import { expect, test } from 'bun:test';
import { componentDocExamples, docExampleCode, docFrameworks } from './component-doc-examples';
import { LiveCodeError } from './component-doc-code';
import { parseComponentDocCode } from './component-doc-live-code';

// 全作例を3方式で編集開始し、元の部品・属性・子要素を実行せずに読み取れる。
test('掲載中の作例を3方式とも編集用データへ変換する', () => {
  function values(node: ReturnType<typeof parseComponentDocCode>[number]): unknown {
    return {
      tag: node.tag,
      props: node.props,
      children: node.children.map(child => typeof child === 'string' ? child : values(child)),
    };
  }

  for (const { css, basic, examples } of Object.values(componentDocExamples)) {
    for (const example of [basic, ...examples]) {
      const [astro, react, vue] = docFrameworks.map(kind =>
        parseComponentDocCode(docExampleCode(example, kind, css), kind, css).map(values));
      expect(react).toEqual(astro);
      expect(vue).toEqual(astro);
    }
  }
});

// 許可された日本語の文言、数値、真偽値、複数の部品をプレビューへ渡す。
test('サイズと文言を編集した部品を複数読み取る', () => {
  const code = '<TButton size="lg" disabled>変更を保存</TButton>\n<TIcon name="plus" size={16} />';
  const nodes = parseComponentDocCode(code, 'astro');
  expect(nodes[0]).toMatchObject({ tag: 'TButton', props: { size: 'lg', disabled: true }, children: ['変更を保存'] });
  expect(nodes[1]).toMatchObject({ tag: 'TIcon', props: { name: 'plus', size: 16 } });
});

// 不正な属性や式、別のimport先には位置付きのエラーを出し、入力は実行しない。
test('構文エラーと対応範囲外の設定を位置付きで拒否する', () => {
  const invalid = [
    ['astro', '<TButton size="xl">保存</TButton>', 'size'],
    ['astro', '<TButton>保存', '構文'],
    ['astro', '<TButton {...settings}>保存</TButton>', '属性名'],
    ['astro', '<TButton>{getLabel()}</TButton>', 'テキスト'],
    ['astro', '---\nimport anything from "elsewhere";\n---\n<TButton />', 'import'],
    ['astro', "---\nimport { TLogo } from 'tokiwagi-ui/astro';\nimport 'tokiwagi-ui/tokens/typography.css';\n---\n<TLogo />", 'import'],
    ['react', '<TButton onClick={() => save()}>保存</TButton>', 'onClick'],
    ['vue', '<TButton :disabled="isSaving()" />', '値を直接'],
    ['vue', '<TButton @click="save()">保存</TButton>', 'v-bind'],
    ['astro', '<TLink href="javascript:example">リンク</TLink>', 'サイト内'],
    ['astro', '<TLink href="//example.invalid">リンク</TLink>', 'サイト内'],
    ['astro', '<THeaderSection position="left" row={{ lg: 2 }} />', 'rowにはbase'],
    ['react', '<THeaderSection position="left" row={{ base: getRow() }} />', '直接指定'],
    ['vue', '<THeader :row-labels="{ 0: \'操作\' }" />', 'rowLabels'],
  ] as const;
  for (const [kind, source, message] of invalid) {
    try {
      parseComponentDocCode(source, kind);
      throw new Error('受け付けてはいけない編集です');
    } catch (error) {
      expect(error).toBeInstanceOf(LiveCodeError);
      const located = error as LiveCodeError;
      expect(located.message).toContain(message);
      expect(located.offset).toBeGreaterThanOrEqual(0);
      expect(located.offset).toBeLessThanOrEqual(source.length);
    }
  }
});
