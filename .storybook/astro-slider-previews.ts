import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { astroPreviewDataPlugin } from './astro-preview-data';

const root = fileURLToPath(new URL('../', import.meta.url));
const execute = promisify(execFile);

export function astroSliderPreviewsPlugin(): Plugin {
  const dependencies = [
    'scripts/render-astro-slider-previews.ts', 'src/astro/TSlider.astro', 'src/astro/TSliderProps.ts',
    'src/astro/index.ts', 'src/lib/slider.ts', 'src/lib/slider-dom.ts',
  ].map(path => join(root, path));
  return astroPreviewDataPlugin('sliders', async (): Promise<string> => {
    const directory = await mkdtemp(join(tmpdir(), 'tkw-astro-sliders-'));
    try {
      const output = join(directory, 'previews.json');
      await execute('bun', ['scripts/render-astro-slider-previews.ts', output], { cwd: root });
      return JSON.parse(await readFile(output, 'utf8'));
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }, dependencies);
}
