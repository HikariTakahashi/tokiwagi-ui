import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from '@astrojs/compiler-rs';

const root = fileURLToPath(new URL('../', import.meta.url)).replaceAll('\\', '/');
const preview = root + 'src/components/ComponentDocPreview.astro';
const components = root + 'src/astro/';
const runtime = root + 'src/scripts/component-doc-astro-runtime.ts';
const clientModule = '\0tokiwagi:astro-doc-preview:';

function sourceFilename(id) {
  if (!id?.startsWith(clientModule)) return;
  return resolve(root, id.slice(clientModule.length) + '.astro').replaceAll('\\', '/');
}

function isPreviewComponent(filename) {
  return filename === preview || (filename.startsWith(components) && filename.endsWith('.astro'));
}

export function astroDocPreview() {
  return {
    name: 'tokiwagi:astro-doc-preview',
    enforce: 'pre',
    applyToEnvironment(environment) {
      return environment.config.consumer === 'client';
    },
    async resolveId(source, importer, options) {
      const filename = sourceFilename(importer);
      if (filename && !isPreviewComponent(filename)) return;
      if (!filename && !source.endsWith('.astro')) return;
      const resolved = await this.resolve(source, filename ?? importer, { ...options, skipSelf: true });
      if (resolved && isPreviewComponent(resolved.id)) {
        // 仮想モジュールにして、Astroの通常ビルドとViteの依存事前バンドルから分離する。
        return clientModule + resolved.id.slice(root.length, -'.astro'.length);
      }
      if (filename) return resolved;
    },
    async load(id) {
      const filename = sourceFilename(id);
      if (!filename || !isPreviewComponent(filename)) return;
      this.addWatchFile(filename);
      const { code, map, diagnostics } = transform(await readFile(filename, 'utf8'), {
        filename: filename.slice(root.length),
        internalURL: runtime,
        resolvePath: specifier => specifier,
        sourcemap: 'external',
      });
      for (const diagnostic of diagnostics) {
        if (diagnostic.severity === 'error') this.error({ message: diagnostic.text, id: filename });
      }
      return { code, map };
    },
  };
}
