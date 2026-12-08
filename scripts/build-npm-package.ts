import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const repository = fileURLToPath(new URL('../', import.meta.url));
const output = join(repository, '.npm-package');
const project = await Bun.file(join(repository, 'package.json')).json();
const frameworks = ['react', 'vue'] as const;
const componentEntries = frameworks.map(framework => join(repository, `src/${framework}/components.ts`));

function assertDistributable(path: string) {
  const brandFile = /(^|\/)(?:TLogo(?:Props)?|TBrand(?:Props)?|brand|logo)(?:[./-]|$)/;
  const developmentFile = /\.(?:test|typecheck)\.|^src\/(?:components|pages|scripts|stories|icons)\//;
  if (brandFile.test(path) || developmentFile.test(path)) {
    throw new Error(`npm 配布対象外のファイルを参照しています: ${path}`);
  }
}

function copy(path: string) {
  assertDistributable(path);
  const destination = join(output, path);
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(join(repository, path), destination);
}

// Astro は利用側で .astro とそのクライアントスクリプトをコンパイルする。
// 公開入口から到達できるコードとアセットだけを元の配置で収録する。
function copyAstroSources(path: string, copied: Set<string>) {
  const packagePath = relative(repository, path);
  if (copied.has(packagePath)) return;
  if (!/^(src\/(astro|lib)\/|icons\/|tokens\/)/.test(packagePath)) {
    throw new Error(`Astro の npm 配布元が対象範囲外です: ${packagePath}`);
  }
  copy(packagePath);
  copied.add(packagePath);

  const extension = extname(path);
  if (extension !== '.astro' && extension !== '.ts') return;
  const source = readFileSync(path, 'utf8');
  const script = extension === '.astro'
    ? [source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1], ...Array.from(source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g), match => match[1])].join('\n')
    : source;
  for (const { fileName } of ts.preProcessFile(script, true, true).importedFiles) {
    if (!fileName.startsWith('.')) continue;
    const dependency = resolve(dirname(path), fileName.replace(/\?raw$/, ''));
    copyAstroSources(extname(dependency) ? dependency : `${dependency}.ts`, copied);
  }
}

function emitDeclarations() {
  const program = ts.createProgram(componentEntries, {
    rootDir: join(repository, 'src'),
    outDir: join(output, 'types'),
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    types: ['vite/client'],
    strict: true,
    declaration: true,
    emitDeclarationOnly: true,
    noEmitOnError: true,
  });
  const result = program.emit(undefined, (path, contents) => {
    assertDistributable(relative(output, path));
    ts.sys.writeFile(path, contents);
  });
  if (result.emitSkipped) throw new Error(ts.formatDiagnosticsWithColorAndContext(result.diagnostics, {
    getCurrentDirectory: () => repository,
    getCanonicalFileName: path => path,
    getNewLine: () => '\n',
  }));
}

rmSync(output, { recursive: true, force: true });
try {
  copyAstroSources(join(repository, 'src/astro/components.ts'), new Set());
  const styles = Object.fromEntries(Object.entries(project.exports as Record<string, string>)
    .filter(([name]) => name.endsWith('.css')));
  for (const path of Object.values(styles).filter(path => !path.includes('*'))) copy(path.slice(2));
  for (const path of new Bun.Glob('tokens/*.css').scanSync(repository)) copy(path);
  for (const path of ['src/styles/header-scroll.css', 'src/styles/assets/tcheckbox-check.svg', 'src/styles/assets/tcheckbox-check.LICENSE', 'LICENSE']) copy(path);

  emitDeclarations();
  for (const [index, framework] of frameworks.entries()) {
    await Bun.build({
      entrypoints: [componentEntries[index]!],
      outdir: output,
      naming: `${framework}.js`,
      target: 'browser',
      jsx: { development: false },
      packages: 'external',
      plugins: [{ name: 'npm-assets', setup(build) {
        build.onResolve({ filter: /\.(svg|css)\?raw$/ }, args => ({
          path: relative(repository, resolve(args.resolveDir, args.path.slice(0, -4))), namespace: 'raw-asset',
        }));
        build.onLoad({ filter: /.*/, namespace: 'raw-asset' }, args => {
          assertDistributable(args.path);
          return { contents: readFileSync(join(repository, args.path), 'utf8'), loader: 'text' };
        });
        build.onLoad({ filter: /.*/ }, args => {
          assertDistributable(relative(repository, args.path));
          return undefined;
        });
      } }],
    });
  }

  copyFileSync(join(repository, 'packaging/README.md'), join(output, 'README.md'));
  // 開発用の private パッケージと公開するパッケージのマニフェストを分ける。
  await Bun.write(join(output, 'package.json'), `${JSON.stringify({
    name: project.name,
    version: '0.1.0-beta.1',
    description: 'Tokiwagi UI components for React, Vue, and Astro',
    type: 'module',
    license: 'MIT',
    repository: { type: 'git', url: 'git+https://github.com/HikariTakahashi/tokiwagi-ui.git' },
    files: ['react.js', 'vue.js', 'types/', 'src/', 'icons/', 'tokens/'],
    exports: {
      './react': { types: './types/react/components.d.ts', import: './react.js' },
      './vue': { types: './types/vue/components.d.ts', import: './vue.js' },
      './astro': './src/astro/components.ts',
      ...styles,
    },
    dependencies: { ultrahtml: project.dependencies.ultrahtml },
    peerDependencies: { ...project.peerDependencies, astro: '^7.4.13' },
    peerDependenciesMeta: { ...project.peerDependenciesMeta, astro: { optional: true } },
    publishConfig: { registry: 'https://registry.npmjs.org/', access: 'public', tag: 'beta' },
  }, null, 2)}\n`);
} catch (error) {
  rmSync(output, { recursive: true, force: true });
  throw error;
}
console.log(`npm 配布用のファイルを生成しました: ${output}`);
