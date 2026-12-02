import { expect, test } from 'bun:test';
import { componentReadmeSection } from './component-doc-readme';

// READMEの節境界と本文内のリンクを保ち、前後の節を表示しない。
test('表示とアクセシビリティの節だけを抽出する', () => {
  const readme = '<h2>概要</h2><p>概要の本文</p>'
    + '<h2 id="表示とアクセシビリティ">表示とアクセシビリティ</h2>'
    + '<p><code>label</code>を使います。</p>'
    + '<ul><li><a href="../../src/stories/colors.mdx#palette">色の利用ルール</a></li></ul>'
    + '<h2>関連部品</h2><p>関連部品の本文</p>';

  const section = componentReadmeSection(readme, 'TIcon', '表示とアクセシビリティ');
  expect(section).toContain('<p><code>label</code>を使います。</p>');
  expect(section).toContain('<li><a href="https://github.com/HikariTakahashi/tokiwagi-ui/blob/main/src/stories/colors.mdx#palette">色の利用ルール</a></li>');
  expect(section).not.toContain('概要の本文');
  expect(section).not.toContain('関連部品の本文');
});

// 寸法表の列名と値を維持しながら、読み上げ順に沿った箇条書きへ変換する。
test('アクセシビリティの寸法表をテキストの箇条書きにする', () => {
  const readme = '<h2>表示とアクセシビリティ</h2>'
    + '<table><thead><tr><th>size</th><th>文字</th><th>最小高さ</th></tr></thead>'
    + '<tbody><tr><td>sm</td><td>1.25rem</td><td>40px</td></tr></tbody></table>';

  const section = componentReadmeSection(readme, 'TButton', '表示とアクセシビリティ');
  expect(section).toContain('<ul><li><strong>sm</strong>　文字 1.25rem・最小高さ 40px</li></ul>');
  expect(section).not.toContain('table');
});
