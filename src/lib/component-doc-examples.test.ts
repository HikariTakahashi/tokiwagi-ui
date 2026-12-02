import { expect, test } from 'bun:test';
import { componentDocExamples, docExampleCode, docFrameworks } from './component-doc-examples';

const cases = [
  ['TLogo', ['tokiwagi-ui/tokens/neutrals.css']],
  ['TBrand', ['tokiwagi-ui/tokens/neutrals.css', 'tokiwagi-ui/tokens/typography.css']],
  ['TButton', ['tokiwagi-ui/button.css']],
  ['TIcon', []],
] as const;

// 3方式の基本とバリエーションのコードに、使う部品が必要とするCSSを一度ずつ含める。
test('公開部品のコード例に必要なCSSを含める', () => {
  for (const [name, expected] of cases) {
    const { css, basic, examples } = componentDocExamples[name];
    for (const example of [basic, ...examples]) {
      for (const framework of docFrameworks) {
        const code = docExampleCode(example, framework, css);
        const styles = [...code.matchAll(/^import '([^']+\.css)';$/gm)].map(([, path]) => path);
        expect(styles).toEqual([...expected]);
      }
    }
  }
});
